// Proves that two people can never hold the same seat.
// Usage (from the server folder):  node scripts/raceTest.js <publishedEventId> [numberOfRequests]
import 'dotenv/config';
import mongoose from 'mongoose';
import Seat from '../src/models/Seat.js';
import Order from '../src/models/Order.js';
import { holdSeats, cancelHold } from '../src/services/holdService.js';

const eventId = process.argv[2];
const N = Number(process.argv[3]) || 100;

if (!eventId) {
  console.error('Usage: node scripts/raceTest.js <publishedEventId> [numberOfRequests]');
  process.exit(1);
}

await mongoose.connect(process.env.MONGO_URI);

const seat = await Seat.findOne({ event: eventId });
if (!seat) {
  console.error('No seats found for that event id.');
  process.exit(1);
}

// N different (pretend) users
const users = Array.from({ length: N }, () => new mongoose.Types.ObjectId());
console.log(`Firing ${N} simultaneous requests for ONE seat (${seat.section} ${seat.rowLabel}${seat.seatNumber})...`);

const started = Date.now();
const results = await Promise.allSettled(users.map((u) => holdSeats(u, eventId, [String(seat._id)])));
const ms = Date.now() - started;

const won = results.filter((r) => r.status === 'fulfilled');
const refused = results.filter((r) => r.status === 'rejected' && r.reason?.status === 409);
const failed = results.filter((r) => r.status === 'rejected' && r.reason?.status !== 409);
const pendingOrders = await Order.countDocuments({ user: { $in: users }, status: 'PENDING_PAYMENT' });

console.log(`Finished in ${ms} ms`);
console.log(`  Got the seat:            ${won.length}`);
console.log(`  Refused (seat taken):    ${refused.length}`);
console.log(`  Other errors:            ${failed.length}`);
console.log(`  Orders saved in MongoDB: ${pendingOrders}`);
failed.slice(0, 3).forEach((r) => console.log('   error:', r.reason?.message));

const pass = won.length === 1 && refused.length === N - 1 && pendingOrders === 1;
console.log(pass ? '\nPASS: exactly one request got the seat.' : '\nFAIL: something is wrong.');

// Clean up: free the seat and remove the test orders
for (let i = 0; i < results.length; i++) {
  if (results[i].status === 'fulfilled') await cancelHold(users[i], results[i].value.orderId);
}
await Order.deleteMany({ user: { $in: users } });

process.exit(pass ? 0 : 1);