import mongoose from 'mongoose';

const theatreSchema = new mongoose.Schema(
  {
    name: { type: String, required: true, trim: true },
    city: { type: String, required: true, trim: true, index: true },
    area: { type: String, trim: true, default: '' },
    address: { type: String, required: true, trim: true },
    distanceKm: { type: Number, min: 0, default: 3.5 },
    coordinates: {
      lat: { type: Number, default: 19.076 },
      lng: { type: Number, default: 72.8777 },
    },
    facilities: [{ type: String, trim: true }],
    formatsSupported: [{ type: String, enum: ['2D', '3D', 'IMAX', '4DX'] }],
    cancellationAvailable: { type: Boolean, default: true },
    rating: { type: Number, min: 0, max: 5, default: 4.5 },
    isActive: { type: Boolean, default: true, index: true },
  },
  { timestamps: true }
);

theatreSchema.index({ name: 'text', address: 'text', city: 'text', area: 'text' });

export const Theatre = mongoose.model('Theatre', theatreSchema);
