import mongoose from 'mongoose';

const showSchema = new mongoose.Schema(
  {
    movie: { type: mongoose.Schema.Types.ObjectId, ref: 'Movie', required: true, index: true },
    theatre: { type: mongoose.Schema.Types.ObjectId, ref: 'Theatre', required: true, index: true },
    screen: { type: mongoose.Schema.Types.ObjectId, ref: 'Screen', required: true, index: true },
    city: { type: String, required: true, trim: true, index: true },
    showDate: { type: String, required: true, index: true }, // YYYY-MM-DD
    showTime: { type: String, required: true }, // HH:mm (24h)
    startsAt: { type: Date, required: true, index: true },
    endsAt: { type: Date, required: true },
    format: { type: String, enum: ['2D', '3D', 'IMAX', '4DX'], required: true },
    language: { type: String, required: true, trim: true },
    basePrice: { type: Number, required: true, min: 50 },
    categoryPrices: {
      Regular: { type: Number, required: true },
      Silver: { type: Number, required: true },
      Gold: { type: Number, required: true },
      Premium: { type: Number, required: true },
    },
    totalSeats: { type: Number, required: true },
    availableSeatsCount: { type: Number, required: true },
    status: { type: String, enum: ['scheduled', 'cancelled', 'completed'], default: 'scheduled', index: true },
  },
  { timestamps: true }
);

showSchema.index({ movie: 1, city: 1, showDate: 1, startsAt: 1 });
showSchema.index({ theatre: 1, screen: 1, startsAt: 1 }, { unique: true });

export const Show = mongoose.model('Show', showSchema);
