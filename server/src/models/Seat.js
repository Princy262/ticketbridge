import mongoose from 'mongoose';

// One document per physical seat of an event
const seatSchema = new mongoose.Schema({
  event: { type: mongoose.Schema.Types.ObjectId, ref: 'Event', required: true },
  section: { type: String, required: true },
  rowLabel: { type: String, required: true },
  seatNumber: { type: Number, required: true },
  pricePaise: { type: Number, required: true },
});

// The same seat can never exist twice for one event
seatSchema.index({ event: 1, section: 1, rowLabel: 1, seatNumber: 1 }, { unique: true });

export default mongoose.model('Seat', seatSchema);