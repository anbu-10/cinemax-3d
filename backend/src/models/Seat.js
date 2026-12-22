import mongoose from 'mongoose';

const seatSchema = new mongoose.Schema(
  {
    screen: { type: mongoose.Schema.Types.ObjectId, ref: 'Screen', required: true, index: true },
    seatCode: { type: String, required: true, trim: true },
    row: { type: String, required: true, trim: true },
    rowIndex: { type: Number, required: true },
    number: { type: Number, required: true },
    category: { type: String, enum: ['Regular', 'Silver', 'Gold', 'Premium'], required: true },
    priceMultiplier: { type: Number, default: 1.0 },
    aisleAfter: { type: Boolean, default: false },
    isAccessible: { type: Boolean, default: false },
    isRecliner: { type: Boolean, default: false },
    isActive: { type: Boolean, default: true },
  },
  { timestamps: true }
);

seatSchema.index({ screen: 1, seatCode: 1 }, { unique: true });

export const Seat = mongoose.model('Seat', seatSchema);
