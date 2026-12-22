import mongoose from 'mongoose';

const bookedSeatSchema = new mongoose.Schema(
  {
    seatCode: { type: String, required: true },
    row: { type: String, required: true },
    number: { type: Number, required: true },
    category: { type: String, enum: ['Regular', 'Silver', 'Gold', 'Premium'], required: true },
    basePrice: { type: Number, required: true },
    formatSurcharge: { type: Number, default: 0 },
    price: { type: Number, required: true },
  },
  { _id: false }
);

const bookingSchema = new mongoose.Schema(
  {
    bookingCode: { type: String, required: true, unique: true, index: true },
    user: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    movie: { type: mongoose.Schema.Types.ObjectId, ref: 'Movie', required: true, index: true },
    theatre: { type: mongoose.Schema.Types.ObjectId, ref: 'Theatre', required: true, index: true },
    screen: { type: mongoose.Schema.Types.ObjectId, ref: 'Screen', required: true },
    show: { type: mongoose.Schema.Types.ObjectId, ref: 'Show', required: true, index: true },
    city: { type: String, required: true },
    showDate: { type: String, required: true },
    showTime: { type: String, required: true },
    startsAt: { type: Date, required: true },
    format: { type: String, enum: ['2D', '3D', 'IMAX', '4DX'], required: true },
    seats: { type: [bookedSeatSchema], required: true },
    seatCodes: [{ type: String, required: true }],
    lockId: { type: String, required: true, index: true },
    lockExpiresAt: { type: Date, required: true },
    ticketSubtotal: { type: Number, required: true },
    discountAmount: { type: Number, default: 0 },
    appliedOfferCode: { type: String, default: null },
    convenienceFee: { type: Number, required: true },
    gstAmount: { type: Number, required: true },
    totalAmount: { type: Number, required: true },
    currency: { type: String, default: 'INR' },
    status: {
      type: String,
      enum: ['pending_payment', 'confirmed', 'cancelled', 'expired', 'failed'],
      default: 'pending_payment',
      index: true,
    },
    payment: { type: mongoose.Schema.Types.ObjectId, ref: 'Payment', default: null },
    qrCodeDataUrl: { type: String, default: '' },
    cancelledAt: { type: Date, default: null },
    cancellationReason: { type: String, default: '' },
    refundStatus: {
      type: String,
      enum: ['none', 'initiated', 'processed', 'failed', 'not_applicable'],
      default: 'none',
    },
    refundAmount: { type: Number, default: 0 },
    confirmedAt: { type: Date, default: null },
  },
  { timestamps: true }
);

export const Booking = mongoose.model('Booking', bookingSchema);
