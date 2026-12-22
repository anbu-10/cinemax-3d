import mongoose from 'mongoose';

/**
 * Stores ONLY gateway references and non-sensitive status metadata.
 * NEVER stores card numbers, CVVs, expiries, bank credentials, or UPI PINs.
 */
const paymentSchema = new mongoose.Schema(
  {
    booking: { type: mongoose.Schema.Types.ObjectId, ref: 'Booking', required: true, index: true },
    user: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    gateway: { type: String, enum: ['razorpay'], default: 'razorpay' },
    razorpayOrderId: { type: String, required: true, unique: true, index: true },
    razorpayPaymentId: { type: String, default: null, index: true },
    razorpaySignatureVerified: { type: Boolean, default: false },
    amount: { type: Number, required: true }, // INR
    amountInPaise: { type: Number, required: true },
    currency: { type: String, default: 'INR' },
    method: { type: String, default: 'unknown' }, // upi | card | netbanking | wallet (returned by Razorpay)
    preferredMethod: { type: String, default: 'upi' },
    status: {
      type: String,
      enum: ['created', 'authorized', 'captured', 'failed', 'refunded'],
      default: 'created',
      index: true,
    },
    failureReason: { type: String, default: '' },
    refundId: { type: String, default: null },
    refundAmount: { type: Number, default: 0 },
    refundStatus: { type: String, enum: ['none', 'initiated', 'processed', 'failed'], default: 'none' },
    verifiedVia: { type: String, enum: ['client_signature', 'webhook', 'none'], default: 'none' },
    webhookEvents: [{ event: String, receivedAt: Date }],
  },
  { timestamps: true }
);

export const Payment = mongoose.model('Payment', paymentSchema);
