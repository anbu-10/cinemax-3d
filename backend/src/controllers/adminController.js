import {
  User,
  Movie,
  Theatre,
  Screen,
  Seat,
  Show,
  ShowSeat,
  Booking,
  Payment,
  Offer,
} from '../models/index.js';
import { ApiError, asyncHandler } from '../utils/apiError.js';
import { buildCategoryPrices, generateSeatTemplates, DEFAULT_ROWS } from '../utils/seatLayout.js';
import { ensureShowSeatInventory } from '../services/seatLockService.js';

export const getDashboardAnalytics = asyncHandler(async (_req, res) => {
  const [
    totalMovies,
    totalTheatres,
    totalUsers,
    totalShows,
    totalBookings,
    confirmedBookings,
    revenueAgg,
    recentBookings,
    recentPayments,
    revenueByMovie,
    dailyRevenue,
  ] = await Promise.all([
    Movie.countDocuments(),
    Theatre.countDocuments(),
    User.countDocuments({ role: 'user' }),
    Show.countDocuments(),
    Booking.countDocuments(),
    Booking.countDocuments({ status: 'confirmed' }),
    Booking.aggregate([
      { $match: { status: 'confirmed' } },
      { $group: { _id: null, revenue: { $sum: '$totalAmount' }, tickets: { $sum: { $size: '$seatCodes' } } } },
    ]),
    Booking.find()
      .populate('user', 'name email')
      .populate('movie', 'title')
      .populate('theatre', 'name city')
      .sort({ createdAt: -1 })
      .limit(10),
    Payment.find()
      .populate('user', 'name email')
      .populate('booking', 'bookingCode')
      .sort({ createdAt: -1 })
      .limit(10),
    Booking.aggregate([
      { $match: { status: 'confirmed' } },
      { $group: { _id: '$movie', revenue: { $sum: '$totalAmount' }, tickets: { $sum: { $size: '$seatCodes' } } } },
      { $sort: { revenue: -1 } },
      { $limit: 6 },
      { $lookup: { from: 'movies', localField: '_id', foreignField: '_id', as: 'movie' } },
      { $unwind: '$movie' },
      { $project: { _id: 0, title: '$movie.title', revenue: 1, tickets: 1 } },
    ]),
    Booking.aggregate([
      { $match: { status: 'confirmed' } },
      {
        $group: {
          _id: '$showDate',
          revenue: { $sum: '$totalAmount' },
          bookings: { $sum: 1 },
        },
      },
      { $sort: { _id: 1 } },
      { $limit: 14 },
      { $project: { _id: 0, date: '$_id', revenue: 1, bookings: 1 } },
    ]),
  ]);

  res.json({
    success: true,
    analytics: {
      totals: {
        movies: totalMovies,
        theatres: totalTheatres,
        users: totalUsers,
        shows: totalShows,
        bookings: totalBookings,
        confirmedBookings,
        revenue: Math.round((revenueAgg[0]?.revenue || 0) * 100) / 100,
        ticketsSold: revenueAgg[0]?.tickets || 0,
      },
      revenueByMovie,
      dailyRevenue,
      recentBookings,
      recentPayments,
    },
  });
});

// Movies CRUD
export const createMovie = asyncHandler(async (req, res) => {
  const movie = await Movie.create(req.body);
  res.status(201).json({ success: true, movie });
});

export const updateMovie = asyncHandler(async (req, res) => {
  const movie = await Movie.findByIdAndUpdate(req.params.id, req.body, { new: true, runValidators: true });
  if (!movie) throw new ApiError(404, 'Movie not found.', 'MOVIE_NOT_FOUND');
  res.json({ success: true, movie });
});

export const deleteMovie = asyncHandler(async (req, res) => {
  const movie = await Movie.findByIdAndDelete(req.params.id);
  if (!movie) throw new ApiError(404, 'Movie not found.', 'MOVIE_NOT_FOUND');
  await Show.deleteMany({ movie: movie._id });
  res.json({ success: true, message: 'Movie and associated shows deleted.' });
});

// Theatres CRUD
export const listAllTheatres = asyncHandler(async (_req, res) => {
  const theatres = await Theatre.find().sort({ city: 1, name: 1 });
  res.json({ success: true, theatres });
});

export const createTheatre = asyncHandler(async (req, res) => {
  const theatre = await Theatre.create(req.body);
  res.status(201).json({ success: true, theatre });
});

export const updateTheatre = asyncHandler(async (req, res) => {
  const theatre = await Theatre.findByIdAndUpdate(req.params.id, req.body, { new: true, runValidators: true });
  if (!theatre) throw new ApiError(404, 'Theatre not found.', 'THEATRE_NOT_FOUND');
  res.json({ success: true, theatre });
});

export const deleteTheatre = asyncHandler(async (req, res) => {
  const theatre = await Theatre.findByIdAndDelete(req.params.id);
  if (!theatre) throw new ApiError(404, 'Theatre not found.', 'THEATRE_NOT_FOUND');
  res.json({ success: true, message: 'Theatre deleted.' });
});

// Screens & Seat templates
export const listScreens = asyncHandler(async (req, res) => {
  const filter = req.query.theatreId ? { theatre: req.query.theatreId } : {};
  const screens = await Screen.find(filter).populate('theatre', 'name city').sort({ screenNumber: 1 });
  res.json({ success: true, screens });
});

export const createScreen = asyncHandler(async (req, res) => {
  const { theatre, name, screenNumber, soundSystem, projectionType, formats, rowsConfig } = req.body;
  const rows = rowsConfig?.length ? rowsConfig : DEFAULT_ROWS;
  const totalSeats = rows.reduce((sum, r) => sum + Number(r.seatsPerRow), 0);

  const screen = await Screen.create({
    theatre,
    name,
    screenNumber,
    soundSystem,
    projectionType,
    formats,
    totalSeats,
    rowsConfig: rows,
  });

  const seats = generateSeatTemplates(screen._id, rows);
  await Seat.insertMany(seats);

  res.status(201).json({ success: true, screen, seatsCreated: seats.length });
});

// Shows & pricing
export const listAllShows = asyncHandler(async (_req, res) => {
  const shows = await Show.find()
    .populate('movie', 'title')
    .populate('theatre', 'name city')
    .populate('screen', 'name screenNumber')
    .sort({ startsAt: 1 })
    .limit(200);
  res.json({ success: true, shows });
});

export const createShow = asyncHandler(async (req, res) => {
  const { movie, theatre, screen, city, showDate, showTime, format, language, basePrice, categoryPrices } = req.body;
  const screenDoc = await Screen.findById(screen);
  if (!screenDoc) throw new ApiError(404, 'Screen not found.', 'SCREEN_NOT_FOUND');
  const movieDoc = await Movie.findById(movie);
  if (!movieDoc) throw new ApiError(404, 'Movie not found.', 'MOVIE_NOT_FOUND');

  const startsAt = new Date(`${showDate}T${showTime}:00`);
  const endsAt = new Date(startsAt.getTime() + movieDoc.durationMinutes * 60 * 1000);
  const prices = categoryPrices || buildCategoryPrices(Number(basePrice));

  const show = await Show.create({
    movie,
    theatre,
    screen,
    city,
    showDate,
    showTime,
    startsAt,
    endsAt,
    format,
    language,
    basePrice: Number(basePrice),
    categoryPrices: prices,
    totalSeats: screenDoc.totalSeats,
    availableSeatsCount: screenDoc.totalSeats,
  });

  await ensureShowSeatInventory(show);
  res.status(201).json({ success: true, show });
});

export const updateShow = asyncHandler(async (req, res) => {
  const { basePrice, categoryPrices, status, showTime, showDate } = req.body;
  const show = await Show.findById(req.params.id);
  if (!show) throw new ApiError(404, 'Show not found.', 'SHOW_NOT_FOUND');

  if (status) show.status = status;
  if (showDate) show.showDate = showDate;
  if (showTime) show.showTime = showTime;
  if (basePrice !== undefined) {
    show.basePrice = Number(basePrice);
    show.categoryPrices = categoryPrices || buildCategoryPrices(Number(basePrice));
    // Update available seat prices in inventory
    for (const [category, price] of Object.entries(show.categoryPrices)) {
      await ShowSeat.updateMany({ show: show._id, category, status: 'available' }, { $set: { price } });
    }
  }
  await show.save();
  res.json({ success: true, show });
});

export const deleteShow = asyncHandler(async (req, res) => {
  const show = await Show.findByIdAndDelete(req.params.id);
  if (!show) throw new ApiError(404, 'Show not found.', 'SHOW_NOT_FOUND');
  await ShowSeat.deleteMany({ show: show._id });
  res.json({ success: true, message: 'Show removed.' });
});

// Users, Bookings, Payments, Offers
export const listUsers = asyncHandler(async (_req, res) => {
  const users = await User.find().sort({ createdAt: -1 });
  res.json({ success: true, users: users.map((u) => u.toSafeObject()) });
});

export const toggleUserStatus = asyncHandler(async (req, res) => {
  const user = await User.findById(req.params.id);
  if (!user) throw new ApiError(404, 'User not found.', 'USER_NOT_FOUND');
  user.isActive = !user.isActive;
  await user.save({ validateBeforeSave: false });
  res.json({ success: true, user: user.toSafeObject() });
});

export const listAllBookings = asyncHandler(async (_req, res) => {
  const bookings = await Booking.find()
    .populate('user', 'name email')
    .populate('movie', 'title')
    .populate('theatre', 'name city')
    .populate('payment', 'razorpayPaymentId status method refundStatus')
    .sort({ createdAt: -1 })
    .limit(200);
  res.json({ success: true, bookings });
});

export const listAllPayments = asyncHandler(async (_req, res) => {
  const payments = await Payment.find()
    .populate('user', 'name email')
    .populate('booking', 'bookingCode totalAmount status')
    .sort({ createdAt: -1 })
    .limit(200);
  res.json({ success: true, payments });
});

export const listAllOffers = asyncHandler(async (_req, res) => {
  const offers = await Offer.find().sort({ createdAt: -1 });
  res.json({ success: true, offers });
});

export const createOffer = asyncHandler(async (req, res) => {
  const offer = await Offer.create(req.body);
  res.status(201).json({ success: true, offer });
});

export const deleteOffer = asyncHandler(async (req, res) => {
  const offer = await Offer.findByIdAndDelete(req.params.id);
  if (!offer) throw new ApiError(404, 'Offer not found.', 'OFFER_NOT_FOUND');
  res.json({ success: true, message: 'Offer deleted.' });
});
