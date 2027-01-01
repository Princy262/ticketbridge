import crypto from 'crypto';
import { redis } from '../config/redis.js';
import Event from '../models/Event.js';
import Seat from '../models/Seat.js';
import Order from '../models/Order.js';
import { expiryQueue } from '../queues/expiryQueue.js';
import { AppError } from '../utils/AppError.js';

export const HOLD_TTL_SECONDS = Number(process.env.HOLD_TTL_SECONDS) || 300; // 5 minutes
export const MAX_SEATS = 6;

// Redis keys
const heldKey = (eventId, seatId) => `held:${eventId}:${seatId}`; // value = holdId, expires by itself
const soldKey = (eventId) => `sold:${eventId}`; // set of sold seat ids (filled after payment)
const userHoldKey = (eventId, userId) => `userhold:${eventId}:${userId}`; // one active hold per user per event

/* ------------------------------------------------------------------
   Lua scripts. Redis runs a whole script as ONE uninterrupted step,
   so two people can never both pass the "is it free?" check.
------------------------------------------------------------------- */

// KEYS[1] = sold set, KEYS[2..] = held keys
// ARGV[1] = holdId, ARGV[2] = ttl seconds, ARGV[3..] = seat ids (same order as KEYS[2..])
// Holds ALL seats or NONE.
const HOLD_LUA = `
for i = 2, #KEYS do
  local seatId = ARGV[i + 1]
  if redis.call('SISMEMBER', KEYS[1], seatId) == 1 or redis.call('EXISTS', KEYS[i]) == 1 then
    return {0, seatId}
  end
end
for i = 2, #KEYS do
  redis.call('SET', KEYS[i], ARGV[1], 'EX', ARGV[2])
end
return {1}
`;

// Deletes a key only if it still belongs to this hold, so a late release can never free someone else's seat
const RELEASE_LUA = `
local n = 0
for i = 1, #KEYS do
  if redis.call('GET', KEYS[i]) == ARGV[1] then
    redis.call('DEL', KEYS[i])
    n = n + 1
  end
end
return n
`;

/* ------------------------------------------------------------------ */

// Tells every open browser that some seats changed (Socket.io will listen to this in the next step)
export const publishSeats = (eventId, seatIds, state) =>
  redis.publish(
    'seat-updates',
    JSON.stringify({ eventId: String(eventId), seatIds: seatIds.map(String), state })
  );

async function releaseKeys(eventId, seatIds, holdId, userId) {
  const keys = [...seatIds.map((s) => heldKey(eventId, s)), userHoldKey(eventId, userId)];
  await redis.eval(RELEASE_LUA, keys.length, ...keys, holdId);
  await publishSeats(eventId, seatIds, 'available');
}

/* ---------- 1. Hold seats ---------- */
export async function holdSeats(userId, eventId, seatIds) {
  seatIds = [...new Set(seatIds.map(String))];
  if (seatIds.length < 1 || seatIds.length > MAX_SEATS) {
    throw new AppError(400, `Select between 1 and ${MAX_SEATS} seats`);
  }

  const event = await Event.findById(eventId).select('status startsAt').lean();
  if (!event || event.status !== 'published') throw new AppError(404, 'Event not available');
  if (event.startsAt <= new Date()) throw new AppError(400, 'This event has already started');

  // The seats must really belong to this event. The price comes from the database, never from the browser.
  const seats = await Seat.find({ _id: { $in: seatIds }, event: eventId }).select('pricePaise').lean();
  if (seats.length !== seatIds.length) throw new AppError(400, 'Some of those seats do not belong to this event');
  const totalPaise = seats.reduce((sum, s) => sum + s.pricePaise, 0);

  // One active hold per user per event
  const holdId = crypto.randomBytes(16).toString('hex');
  const uKey = userHoldKey(eventId, userId);
  const reserved = await redis.set(uKey, holdId, 'EX', HOLD_TTL_SECONDS, 'NX');
  if (!reserved) {
    throw new AppError(409, 'You already have seats on hold for this event. Finish or cancel that booking first');
  }

  // The atomic step: hold every seat or none
  let result;
  try {
    result = await redis.eval(
      HOLD_LUA,
      seatIds.length + 1,
      soldKey(eventId),
      ...seatIds.map((s) => heldKey(eventId, s)),
      holdId,
      HOLD_TTL_SECONDS,
      ...seatIds
    );
  } catch (err) {
    await redis.del(uKey);
    throw err;
  }
  if (result[0] !== 1) {
    await redis.del(uKey);
    throw new AppError(409, 'Sorry, one of those seats was just taken', { seatId: result[1] });
  }

  // Seats are held. Now record the order and schedule its expiry.
  const expiresAt = new Date(Date.now() + HOLD_TTL_SECONDS * 1000);
  try {
    const order = await Order.create({
      user: userId,
      event: eventId,
      seats: seatIds,
      totalPaise,
      holdId,
      holdExpiresAt: expiresAt,
    });
    await expiryQueue.add(
      'expire',
      { orderId: String(order._id) },
      { delay: HOLD_TTL_SECONDS * 1000, jobId: `expire-${order._id}`, removeOnComplete: true, removeOnFail: 100 }
    );
    await publishSeats(eventId, seatIds, 'held');
    return { orderId: order._id, totalPaise, expiresAt: expiresAt.toISOString(), seatIds };
  } catch (err) {
    // Something failed after the seats were held: give them back
    await Order.updateOne({ holdId, status: 'PENDING_PAYMENT' }, { status: 'CANCELLED' });
    await releaseKeys(eventId, seatIds, holdId, userId);
    throw err;
  }
}

/* ---------- 2. Cancel a hold (user clicked "cancel") ---------- */
export async function cancelHold(userId, orderId) {
  const order = await Order.findOne({ _id: orderId, user: userId });
  if (!order) throw new AppError(404, 'Order not found');

  // Only one of "cancel" and "expire" can win this update
  const updated = await Order.findOneAndUpdate(
    { _id: orderId, status: 'PENDING_PAYMENT' },
    { status: 'CANCELLED' }
  );
  if (!updated) return { status: order.status }; // already paid, expired or cancelled

  await releaseKeys(order.event, order.seats.map(String), order.holdId, userId);
  await expiryQueue.remove(`expire-${orderId}`).catch(() => {}); // the job is no longer needed
  return { status: 'CANCELLED' };
}

/* ---------- 3. Expire a hold (called by the worker when the time is up) ---------- */
export async function expireOrder(orderId) {
  const order = await Order.findOneAndUpdate(
    { _id: orderId, status: 'PENDING_PAYMENT' },
    { status: 'EXPIRED' }
  );
  if (!order) return; // paid or cancelled in the meantime
  await releaseKeys(order.event, order.seats.map(String), order.holdId, order.user);
}

/* ---------- 4. Seat map: every seat with its live state ---------- */
export async function getSeatStates(eventId, userId) {
  const seats = await Seat.find({ event: eventId }).select('section rowLabel seatNumber pricePaise').lean();
  // Rows in order: A, B ... Z, AA, AB
  seats.sort(
    (a, b) =>
      a.rowLabel.length - b.rowLabel.length ||
      a.rowLabel.localeCompare(b.rowLabel) ||
      a.seatNumber - b.seatNumber
  );

  const ids = seats.map((s) => String(s._id));
  const [sold, heldBy, myHoldId] = await Promise.all([
    redis.smembers(soldKey(eventId)),
    ids.length ? redis.mget(ids.map((id) => heldKey(eventId, id))) : [],
    userId ? redis.get(userHoldKey(eventId, userId)) : null,
  ]);
  const soldSet = new Set(sold);

  return seats.map((s, i) => {
    let state = 'available';
    if (soldSet.has(ids[i])) state = 'sold';
    else if (heldBy[i]) state = myHoldId && heldBy[i] === myHoldId ? 'mine' : 'held';
    return { ...s, state };
  });
}