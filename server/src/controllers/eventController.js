import mongoose from 'mongoose';
import { z } from 'zod';
import Event, { CATEGORIES } from '../models/Event.js';
import Seat from '../models/Seat.js';
import Order from '../models/Order.js';
import { buildLayout } from '../services/seatGenerator.js';

/* ---------- Validation ---------- */
const sectionSchema = z.object({
  name: z.string().trim().min(1).max(30),
  rows: z.coerce.number().int().min(1).max(30),
  seatsPerRow: z.coerce.number().int().min(1).max(50),
  price: z.coerce.number().int().min(0).max(100000), // whole rupees
});

export const eventSchema = z
  .object({
    title: z.string().trim().min(3).max(200),
    description: z.string().trim().max(2000).default(''),
    venue: z.string().trim().min(2).max(200),
    city: z.string().trim().min(2).max(100),
    category: z.enum(CATEGORIES),
    coverImage: z.union([z.string().trim().url(), z.literal('')]).default(''),
    startsAt: z.coerce.date(),
    sections: z.array(sectionSchema).min(1).max(6),
  })
  .refine((d) => d.startsAt > new Date(), { message: 'Event date must be in the future', path: ['startsAt'] })
  .refine((d) => new Set(d.sections.map((s) => s.name.toLowerCase())).size === d.sections.length, {
    message: 'Section names must be different',
    path: ['sections'],
  })
  .refine((d) => d.sections.reduce((n, s) => n + s.rows * s.seatsPerRow, 0) <= 2000, {
    message: 'Maximum 2000 seats per event',
    path: ['sections'],
  });

/* ---------- Helpers ---------- */
const escapeRegex = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
const notFound = (res) => res.status(404).json({ message: 'Event not found' });

// Finds an event only if it belongs to the logged-in organizer
async function findOwnEvent(req) {
  if (!mongoose.isValidObjectId(req.params.id)) return null;
  return Event.findOne({ _id: req.params.id, organizer: req.user._id });
}

// Used to detect whether the seating layout was changed
const layoutSignature = (sections) =>
  sections.map((s) => [s.name, s.rows, s.seatsPerRow, s.pricePaise].join('|')).join(';');

/* ---------- Public ---------- */
// GET /api/events?q=&city=&category=&from=&to=&page=&limit=
export async function listEvents(req, res, next) {
  try {
    const { q, city, category, from, to } = req.query;
    const page = Math.max(parseInt(req.query.page) || 1, 1);
    const limit = Math.min(Math.max(parseInt(req.query.limit) || 12, 1), 50);

    const range = { $gte: new Date() }; // upcoming events only
    const fromDate = from ? new Date(from) : null;
    const toDate = to ? new Date(to) : null;
    if (fromDate && !isNaN(fromDate) && fromDate > range.$gte) range.$gte = fromDate;
    if (toDate && !isNaN(toDate)) range.$lte = toDate;

    const filter = { status: 'published', startsAt: range };
    if (q) {
      const rx = new RegExp(escapeRegex(String(q).slice(0, 50)), 'i');
      filter.$or = [{ title: rx }, { venue: rx }];
    }
    if (city) filter.city = new RegExp(`^${escapeRegex(String(city))}$`, 'i');
    if (category && CATEGORIES.includes(category)) filter.category = category;

    const [events, total] = await Promise.all([
      Event.find(filter)
        .sort({ startsAt: 1 })
        .skip((page - 1) * limit)
        .limit(limit)
        .select('title venue city category coverImage startsAt minPricePaise totalSeats')
        .lean(),
      Event.countDocuments(filter),
    ]);

    res.json({ events, total, page, pages: Math.ceil(total / limit) });
  } catch (err) {
    next(err);
  }
}

// GET /api/events/meta/filters  (cities and categories for the filter bar)
export async function filterOptions(req, res, next) {
  try {
    const cities = await Event.distinct('city', { status: 'published', startsAt: { $gte: new Date() } });
    res.json({ cities: cities.sort(), categories: CATEGORIES });
  } catch (err) {
    next(err);
  }
}

// GET /api/events/:id  (drafts are visible only to their organizer)
export async function getEvent(req, res, next) {
  try {
    if (!mongoose.isValidObjectId(req.params.id)) return notFound(res);
    const event = await Event.findById(req.params.id).populate('organizer', 'name').lean();
    if (!event) return notFound(res);

    const isOwner = !!req.user && String(event.organizer._id) === String(req.user._id);
    if (event.status !== 'published' && !isOwner) return notFound(res);

    res.json({ event: { ...event, isOwner } });
  } catch (err) {
    next(err);
  }
}

/* ---------- Organizer ---------- */
// GET /api/events/mine
export async function myEvents(req, res, next) {
  try {
    const events = await Event.find({ organizer: req.user._id })
      .sort({ createdAt: -1 })
      .select('title venue city category coverImage startsAt status minPricePaise totalSeats')
      .lean();
    res.json({ events });
  } catch (err) {
    next(err);
  }
}

// POST /api/events  -> creates the event as a draft AND generates all its seats
export async function createEvent(req, res, next) {
  const session = await mongoose.startSession();
  try {
    const { sections, ...details } = req.body;
    const _id = new mongoose.Types.ObjectId();
    const { seats, layout, totalSeats, minPricePaise } = buildLayout(_id, sections);

    let event;
    // Transaction: either the event and all seats are saved, or nothing is
    await session.withTransaction(async () => {
      [event] = await Event.create(
        [{ _id, ...details, organizer: req.user._id, status: 'draft', sections: layout, totalSeats, minPricePaise }],
        { session }
      );
      await Seat.insertMany(seats, { session });
    });

    res.status(201).json({ event });
  } catch (err) {
    next(err);
  } finally {
    session.endSession();
  }
}

// PUT /api/events/:id  -> edit details; the seating can only change while still a draft
export async function updateEvent(req, res, next) {
  const session = await mongoose.startSession();
  try {
    const event = await findOwnEvent(req);
    if (!event) return notFound(res);

    const { sections, ...details } = req.body;
    const { seats, layout, totalSeats, minPricePaise } = buildLayout(event._id, sections);

    const layoutChanged = layoutSignature(layout) !== layoutSignature(event.sections);
    if (layoutChanged && event.status !== 'draft') {
      return res.status(409).json({ message: 'Seating and prices can only be changed while the event is a draft' });
    }

    await session.withTransaction(async () => {
      Object.assign(event, details);
      if (layoutChanged) {
        await Seat.deleteMany({ event: event._id }, { session });
        await Seat.insertMany(seats, { session });
        event.sections = layout;
        event.totalSeats = totalSeats;
        event.minPricePaise = minPricePaise;
      }
      await event.save({ session });
    });

    res.json({ event });
  } catch (err) {
    next(err);
  } finally {
    session.endSession();
  }
}

// POST /api/events/:id/publish
export async function publishEvent(req, res, next) {
  try {
    const event = await findOwnEvent(req);
    if (!event) return notFound(res);
    if (event.status !== 'draft') return res.status(409).json({ message: 'Only draft events can be published' });
    if (event.startsAt <= new Date()) return res.status(400).json({ message: 'Event date is in the past. Edit the date first' });

    event.status = 'published';
    await event.save();
    res.json({ event });
  } catch (err) {
    next(err);
  }
}

// POST /api/events/:id/unpublish  (blocked while seats are held or sold)
export async function unpublishEvent(req, res, next) {
  try {
    const event = await findOwnEvent(req);
    if (!event) return notFound(res);
    if (event.status !== 'published') return res.status(409).json({ message: 'Event is not published' });

    const inUse = await Order.exists({ event: event._id, status: { $in: ['PENDING_PAYMENT', 'PAID'] } });
    if (inUse) {
      return res.status(409).json({ message: 'Some seats are held or sold for this event, so it cannot be unpublished' });
    }

    event.status = 'draft';
    await event.save();
    res.json({ event });
  } catch (err) {
    next(err);
  }
}

// DELETE /api/events/:id  (drafts only)
export async function deleteEvent(req, res, next) {
  try {
    const event = await findOwnEvent(req);
    if (!event) return notFound(res);
    if (event.status !== 'draft') return res.status(409).json({ message: 'Only draft events can be deleted. Unpublish it first' });

    await Seat.deleteMany({ event: event._id });
    await event.deleteOne();
    res.json({ message: 'Event deleted' });
  } catch (err) {
    next(err);
  }
}