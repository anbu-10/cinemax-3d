import mongoose from 'mongoose';

const screenSchema = new mongoose.Schema(
  {
    theatre: { type: mongoose.Schema.Types.ObjectId, ref: 'Theatre', required: true, index: true },
    name: { type: String, required: true, trim: true },
    screenNumber: { type: Number, required: true, min: 1 },
    soundSystem: { type: String, default: 'Dolby Atmos 64-Channel' },
    projectionType: { type: String, default: 'Laser 4K HDR' },
    formats: [{ type: String, enum: ['2D', '3D', 'IMAX', '4DX'], default: ['2D', '3D'] }],
    totalSeats: { type: Number, required: true, min: 1 },
    rowsConfig: [
      {
        row: { type: String, required: true },
        category: { type: String, enum: ['Regular', 'Silver', 'Gold', 'Premium'], required: true },
        seatsPerRow: { type: Number, required: true },
        priceMultiplier: { type: Number, default: 1.0 },
      },
    ],
    isActive: { type: Boolean, default: true },
  },
  { timestamps: true }
);

screenSchema.index({ theatre: 1, screenNumber: 1 }, { unique: true });

export const Screen = mongoose.model('Screen', screenSchema);
