import mongoose from 'mongoose';
import { Movie, Review, Booking } from '../models/index.js';
import { ApiError, asyncHandler } from '../utils/apiError.js';

export const listMovies = asyncHandler(async (req, res) => {
  const { q, status, genre, language, format, city, trending, recommended, sort } = req.query;

  const filter = {};
  if (status) filter.status = status;
  if (genre && genre !== 'All') filter.genres = genre;
  if (language && language !== 'All') filter.languages = language;
  if (format && format !== 'All') filter.formats = format;
  if (city) filter.cities = { $in: [new RegExp(`^${city}$`, 'i')] };
  if (trending === 'true') filter.isTrending = true;
  if (recommended === 'true') filter.isRecommended = true;
  if (q && q.trim()) {
    const regex = new RegExp(q.trim().replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'i');
    filter.$or = [{ title: regex }, { description: regex }, { genres: regex }, { director: regex }];
  }

  let sortSpec = { rating: -1, releaseDate: -1 };
  if (sort === 'newest') sortSpec = { releaseDate: -1 };
  if (sort === 'rating') sortSpec = { rating: -1 };
  if (sort === 'title') sortSpec = { title: 1 };

  const movies = await Movie.find(filter).sort(sortSpec);

  res.json({
    success: true,
    count: movies.length,
    movies,
  });
});

export const getMovieDetails = asyncHandler(async (req, res) => {
  const { idOrSlug } = req.params;
  const query = mongoose.isValidObjectId(idOrSlug) ? { _id: idOrSlug } : { slug: idOrSlug.toLowerCase() };

  const movie = await Movie.findOne(query);
  if (!movie) {
    throw new ApiError(404, 'Movie not found.', 'MOVIE_NOT_FOUND');
  }

  const reviews = await Review.find({ movie: movie._id })
    .populate('user', 'name city')
    .sort({ createdAt: -1 })
    .limit(20);

  res.json({
    success: true,
    movie,
    reviews,
  });
});

export const addOrUpdateReview = asyncHandler(async (req, res) => {
  const { id } = req.params;
  const { rating, title, comment } = req.body;

  const movie = await Movie.findById(id);
  if (!movie) throw new ApiError(404, 'Movie not found.', 'MOVIE_NOT_FOUND');

  const verifiedBooking = await Booking.exists({
    user: req.user._id,
    movie: movie._id,
    status: 'confirmed',
  });

  const review = await Review.findOneAndUpdate(
    { movie: movie._id, user: req.user._id },
    {
      $set: {
        rating,
        title: title || '',
        comment,
        isVerifiedBooking: Boolean(verifiedBooking),
      },
    },
    { upsert: true, new: true, setDefaultsOnInsert: true }
  ).populate('user', 'name city');

  const stats = await Review.aggregate([
    { $match: { movie: movie._id } },
    { $group: { _id: null, avg: { $avg: '$rating' }, count: { $sum: 1 } } },
  ]);

  if (stats[0]) {
    movie.rating = Math.round(stats[0].avg * 10) / 10;
    movie.votesCount = stats[0].count;
    await movie.save();
  }

  res.status(201).json({ success: true, review, movieRating: movie.rating });
});
