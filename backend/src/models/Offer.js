import mongoose from 'mongoose';

const offerSchema = new mongoose.Schema(
  {
    code: { type: String, required: true, unique: true, uppercase: true, trim: true, index: true },
    title: { type: String, required: true, trim: true },
    description: { type: String, required: true, trim: true },
    discountType: { type: String, enum: ['percentage', 'flat'], required: true },
    discountValue: { type: Number, required: true, min: 1 },
    maxDiscount: { type: Number, min: 0, default: 0 },
    minAmount: { type: Number, min: 0, default: 0 },
    applicableFormats: [{ type: String, enum: ['2D', '3D', 'IMAX', '4DX'] }],
    badge: { type: String, default: 'LIMITED OFFER' },
    gradient: { type: String, default: 'from-purple-600 via-fuchsia-500 to-orange-500' },
    validFrom: { type: Date, default: Date.now },
    validUntil: { type: Date, required: true },
    usageLimit: { type: Number, default: 1000 },
    usedCount: { type: Number, default: 0 },
    isActive: { type: Boolean, default: true, index: true },
  },
  { timestamps: true }
);

export const Offer = mongoose.model('Offer', offerSchema);
