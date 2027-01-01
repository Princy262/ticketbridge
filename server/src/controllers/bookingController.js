import { z } from 'zod';
import Event from '../models/Event.js';
import Order from '../models/Order.js';
import { holdSeats, cancelHold, getSeatStates, MAX_SEATS } from '../services/holdService.js';

const objectId = z.string().regex(/^[a-f0-9]{24}$/i, 'Invalid id');
const isObjectId = (v) => /^[a-f0-9]{24}$/i.test(String(v));

export const holdSchema = z.object({
  eventId: objectId,
  seatIds: z.array(objectId).min(1).max(MAX_SEATS),
});

// POST /api/orders/hold
export async function hold(req, res, next) {
  try {
    const result = await holdSeats(req.user._id, req.body.eventId, req.body.seatIds);
    res.status(201).json(result);
  } catch (err) {
    next(err);
  }
}

// POST /api/orders/:id/cancel
export async function cancel(req, res, next) {
  try {
    if (!isObjectId(req.params.id)) return res.status(404).json({ message: 'Order not found' });
    res.json(await cancelHold(req.user._id, req.params.id));
  } catch (err) {
    next(err);
  }
}

// GET /api/orders/:id  (the checkout page reads this, including the expiry time for the countdown)
export async function getOrder(req, res, next) {
  try {
    if (!isObjectId(req.params.id)) return res.status(404).json({ message: 'Order not found' });
    const order = await Order.findOne({ _id: req.params.id, user: req.user._id })
      .populate('seats', 'section rowLabel seatNumber pricePaise')
      .populate('event', 'title venue city startsAt coverImage')
      .lean();
    if (!order) return res.status(404).json({ message: 'Order not found' });
    res.json({ order, serverNow: new Date().toISOString() });
  } catch (err) {
    next(err);
  }
}

// GET /api/events/:id/seats  (public seat map; seats you hold show as "mine")
export async function seatMap(req, res, next) {
  try {
    const { id } = req.params;
    if (!isObjectId(id)) return res.status(404).json({ message: 'Event not found' });

    const event = await Event.findById(id).select('title venue city startsAt status sections organizer').lean();
    const isOwner = !!event && !!req.user && String(event.organizer) === String(req.user._id);
    if (!event || (event.status !== 'published' && !isOwner)) {
      return res.status(404).json({ message: 'Event not found' });
    }

    const seats = await getSeatStates(id, req.user?._id);
    const myOrder = req.user
      ? await Order.findOne({ user: req.user._id, event: id, status: 'PENDING_PAYMENT' })
          .select('seats totalPaise holdExpiresAt')
          .lean()
      : null;

    const { organizer, ...publicEvent } = event;
    res.json({ event: publicEvent, seats, myOrder, serverNow: new Date().toISOString() });
  } catch (err) {
    next(err);
  }
}