import { Theatre, Show, Movie } from '../models/index.js';
import { ApiError, asyncHandler } from '../utils/apiError.js';
import { releaseExpiredLocks } from '../services/seatLockService.js';

export const listCities = asyncHandler(async (_req, res) => {
  const cities = await Theatre.distinct('city', { isActive: true });
  res.json({
    success: true,
    cities: cities.sort(),
  });
});

export const listTheatres = asyncHandler(async (req, res) => {
  const { city, q } = req.query;
  const filter = { isActive: true };
  if (city) filter.city = new RegExp(`^${city}$`, 'i');
  if (q && q.trim()) {
    const regex = new RegExp(q.trim().replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'i');
    filter.$or = [{ name: regex }, { area: regex }, { address: regex }];
  }

  const theatres = await Theatre.find(filter).sort({ distanceKm: 1 });
  res.json({ success: true, count: theatres.length, theatres });
});

/**
 * Returns available theatres & grouped showtimes for a given movie, city, date, and format.
 * Supports sorting by price, distance, or showtime.
 */
export const getTheatresForMovie = asyncHandler(async (req, res) => {
  const { movieId } = req.params;
  const { city, date, format, sort = 'distance' } = req.query;

  const movie = await Movie.findById(movieId);
  if (!movie) {
    throw new ApiError(404, 'Movie not found.', 'MOVIE_NOT_FOUND');
  }

  await releaseExpiredLocks();

  const filter = {
    movie: movie._id,
    status: 'scheduled',
  };
  if (city) filter.city = new RegExp(`^${city}$`, 'i');
  if (date) filter.showDate = date;
  if (format && format !== 'All') filter.format = format;

  const shows = await Show.find(filter)
    .populate('theatre')
    .populate('screen', 'name screenNumber soundSystem projectionType totalSeats')
    .sort({ startsAt: 1 });

  // Group shows by theatre
  const map = new Map();
  for (const show of shows) {
    if (!show.theatre || !show.theatre.isActive) continue;
    const key = show.theatre._id.toString();
    if (!map.has(key)) {
      map.set(key, {
        theatre: show.theatre,
        minPrice: show.basePrice,
        maxPrice: show.categoryPrices?.Premium || show.basePrice,
        earliestTime: show.showTime,
        formats: new Set(),
        shows: [],
      });
    }
    const entry = map.get(key);
    entry.minPrice = Math.min(entry.minPrice, show.basePrice);
    entry.maxPrice = Math.max(entry.maxPrice, show.categoryPrices?.Premium || show.basePrice);
    if (show.showTime < entry.earliestTime) entry.earliestTime = show.showTime;
    entry.formats.add(show.format);
    entry.shows.push({
      id: show._id,
      showDate: show.showDate,
      showTime: show.showTime,
      startsAt: show.startsAt,
      endsAt: show.endsAt,
      format: show.format,
      language: show.language,
      basePrice: show.basePrice,
      categoryPrices: show.categoryPrices,
      totalSeats: show.totalSeats,
      availableSeatsCount: show.availableSeatsCount,
      screen: show.screen,
    });
  }

  const results = Array.from(map.values()).map((entry) => ({
    ...entry,
    formats: Array.from(entry.formats),
  }));

  if (sort === 'price') {
    results.sort((a, b) => a.minPrice - b.minPrice);
  } else if (sort === 'showtime') {
    results.sort((a, b) => a.earliestTime.localeCompare(b.earliestTime));
  } else {
    results.sort((a, b) => (a.theatre.distanceKm || 0) - (b.theatre.distanceKm || 0));
  }

  // Also list all available dates for this movie+city
  const dateFilter = { movie: movie._id, status: 'scheduled' };
  if (city) dateFilter.city = new RegExp(`^${city}$`, 'i');
  const availableDates = (await Show.distinct('showDate', dateFilter)).sort();

  res.json({
    success: true,
    movie,
    availableDates,
    count: results.length,
    theatres: results,
  });
});
