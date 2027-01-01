import mongoose from 'mongoose';

// One booking attempt: the seats a user holds, and later pays for
const orderSchema = new mongoose.Schema(
  {
    user: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    event: { type: mongoose.Schema.Types.ObjectId, ref: 'Event', required: true, index: true },
    seats: [{ type: mongoose.Schema.Types.ObjectId, ref: 'Seat' }],
    status: {
      type: String,
      enum: ['PENDING_PAYMENT', 'PAID', 'EXPIRED', 'CANCELLED', 'REFUNDED'],
      default: 'PENDING_PAYMENT',
      index: true,
    },
    totalPaise: { type: Number, required: true },
    holdId: { type: String, required: true }, // the secret that proves these seats are held by this order
    holdExpiresAt: { type: Date, required: true },
    // Filled in the payment step. "sparse" lets many orders have no value yet.
    razorpayOrderId: { type: String, unique: true, sparse: true },
    razorpayPaymentId: { type: String, unique: true, sparse: true },
  },
  { timestamps: true }
);

export default mongoose.model('Order', orderSchema);