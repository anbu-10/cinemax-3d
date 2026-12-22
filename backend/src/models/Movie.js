import mongoose from 'mongoose';

const castMemberSchema = new mongoose.Schema(
  {
    name: { type: String, required: true, trim: true },
    role: { type: String, required: true, trim: true },
    character: { type: String, trim: true, default: '' },
    avatar: { type: String, default: '' },
  },
  { _id: false }
);

const movieSchema = new mongoose.Schema(
  {
    title: { type: String, required: true, trim: true, index: true },
    slug: { type: String, required: true, unique: true, lowercase: true, trim: true },
    tagline: { type: String, trim: true, default: '' },
    description: { type: String, required: true, trim: true },
    posterUrl: { type: String, required: true },
    backdropUrl: { type: String, required: true },
    trailerUrl: { type: String, default: '' },
    genres: [{ type: String, trim: true, index: true }],
    languages: [{ type: String, trim: true }],
    formats: [{ type: String, enum: ['2D', '3D', 'IMAX', '4DX'], default: ['2D'] }],
    durationMinutes: { type: Number, required: true, min: 30, max: 400 },
    releaseDate: { type: Date, required: true, index: true },
    certificate: { type: String, enum: ['U', 'UA', 'A', 'PG-13', 'R'], default: 'UA' },
    rating: { type: Number, min: 0, max: 10, default: 8.0 },
    votesCount: { type: Number, min: 0, default: 0 },
    director: { type: String, required: true, trim: true },
    cast: [castMemberSchema],
    crew: [castMemberSchema],
    status: { type: String, enum: ['now_showing', 'upcoming', 'archived'], default: 'now_showing', index: true },
    isTrending: { type: Boolean, default: false, index: true },
    isRecommended: { type: Boolean, default: false, index: true },
    accentColor: { type: String, default: '#a855f7' },
    cities: [{ type: String, trim: true }],
  },
  { timestamps: true }
);

movieSchema.index({ title: 'text', description: 'text', genres: 'text', director: 'text' });

export const Movie = mongoose.model('Movie', movieSchema);
