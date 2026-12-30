import mongoose from 'mongoose';

const userSchema = new mongoose.Schema(
  {
    name: { type: String, required: true, trim: true, maxlength: 100 },
    email: { type: String, required: true, unique: true, lowercase: true, trim: true },
    // select: false means the hash is never returned unless we ask for it
    passwordHash: { type: String, required: true, select: false },
    role: { type: String, enum: ['attendee', 'organizer', 'gate_staff'], default: 'attendee' },
  },
  { timestamps: true }
);

export default mongoose.model('User', userSchema);