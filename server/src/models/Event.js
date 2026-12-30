import mongoose from 'mongoose';

export const CATEGORIES = ['Music', 'College Fest', 'Workshop', 'Screening', 'Arts & Culture', 'Sports', 'Other'];

// One block of seats with the same price, e.g. "Gold: rows A-C, 10 seats each"
const sectionSchema = new mongoose.Schema(
  {
    name: { type: String, required: true, trim: true },
    rows: { type: Number, required: true },
    seatsPerRow: { type: Number, required: true },
    pricePaise: { type: Number, required: true },
    firstRow: String, // e.g. "A"
    lastRow: String, // e.g. "C"
  },
  { _id: false }
);

const eventSchema = new mongoose.Schema(
  {
    organizer: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    title: { type: String, required: true, trim: true, maxlength: 200 },
    description: { type: String, trim: true, maxlength: 2000, default: '' },
    venue: { type: String, required: true, trim: true, maxlength: 200 },
    city: { type: String, required: true, trim: true, maxlength: 100 },
    category: { type: String, enum: CATEGORIES, required: true },
    coverImage: { type: String, default: '' },
    startsAt: { type: Date, required: true },
    status: { type: String, enum: ['draft', 'published', 'cancelled'], default: 'draft' },
    sections: [sectionSchema],
    totalSeats: { type: Number, default: 0 },
    minPricePaise: { type: Number, default: 0 }, // cheapest seat, shown as "From ₹499"
  },
  { timestamps: true }
);

eventSchema.index({ status: 1, startsAt: 1 });

export default mongoose.model('Event', eventSchema);