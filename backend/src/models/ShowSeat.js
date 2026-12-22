import mongoose from 'mongoose';

/**
 * Per-show atomic seat inventory.
 * Unique compound index { show: 1, seatCode: 1 } guarantees zero double-booking.
 */
const showSeatSchema = new mongoose.Schema(
  {
    show: { type: mongoose.Schema.Types.ObjectId, ref: 'Show', required: true, index: true },
    seat: { type: mongoose.Schema.Types.ObjectId, ref: 'Seat', required: true },
    seatCode: { type: String, required: true, trim: true },
    row: { type: String, required: true },
    rowIndex: { type: Number, required: true },
    number: { type: Number, required: true },
    category: { type: String, enum: ['Regular', 'Silver', 'Gold', 'Premium'], required: true },
    price: { type: Number, required: true },
    aisleAfter: { type: Boolean, default: false },
    isAccessible: { type: Boolean, default: false },
    isRecliner: { type: Boolean, default: false },
    status: {
      type: String,
      enum: ['available', 'locked', 'booked'],
      default: 'available',
      index: true,
    },
    lockedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User', default: null },
    lockId: { type: String, default: null, index: true },
    lockedUntil: { type: Date, default: null, index: true },
    booking: { type: mongoose.Schema.Types.ObjectId, ref: 'Booking', default: null },
  },
  { timestamps: true }
);

showSeatSchema.index({ show: 1, seatCode: 1 }, { unique: true });

export const ShowSeat = mongoose.model('ShowSeat', showSeatSchema);
