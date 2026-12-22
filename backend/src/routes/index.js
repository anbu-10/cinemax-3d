import { Router } from 'express';
import {
  register,
  login,
  getMe,
  updateProfile,
  forgotPassword,
  resetPassword,
} from '../controllers/authController.js';
import { listMovies, getMovieDetails, addOrUpdateReview } from '../controllers/movieController.js';
import { listCities, listTheatres, getTheatresForMovie } from '../controllers/theatreController.js';
import { getShowSeatMap } from '../controllers/showController.js';
import {
  createSeatHoldBooking,
  getBookingById,
  getMyBookings,
  cancelBooking,
  applyOfferToBooking,
  downloadTicketPdf,
} from '../controllers/bookingController.js';
import {
  getPaymentConfig,
  createPaymentOrder,
  verifyPayment,
  reportPaymentFailure,
} from '../controllers/paymentController.js';
import { listOffers, validateOffer } from '../controllers/offerController.js';
import * as admin from '../controllers/adminController.js';
import { authenticate, optionalAuth, authorize } from '../middleware/auth.js';
import { validate } from '../middleware/validate.js';
import {
  registerSchema,
  loginSchema,
  forgotPasswordSchema,
  resetPasswordSchema,
  profileUpdateSchema,
  holdSeatsSchema,
  applyOfferSchema,
  createPaymentOrderSchema,
  verifyPaymentSchema,
  reviewSchema,
} from '../middleware/schemas.js';

const router = Router();

// Auth routes
router.post('/auth/register', validate(registerSchema), register);
router.post('/auth/login', validate(loginSchema), login);
router.post('/auth/forgot-password', validate(forgotPasswordSchema), forgotPassword);
router.post('/auth/reset-password', validate(resetPasswordSchema), resetPassword);
router.get('/auth/me', authenticate, getMe);
router.patch('/auth/me', authenticate, validate(profileUpdateSchema), updateProfile);

// Public catalog routes
router.get('/cities', listCities);
router.get('/movies', listMovies);
router.get('/movies/:idOrSlug', getMovieDetails);
router.post('/movies/:id/reviews', authenticate, validate(reviewSchema), addOrUpdateReview);

router.get('/theatres', listTheatres);
router.get('/theatres/movie/:movieId', getTheatresForMovie);

router.get('/shows/:showId/seats', optionalAuth, getShowSeatMap);

router.get('/offers', listOffers);
router.post('/offers/validate', validateOffer);

// Booking routes (protected)
router.post('/bookings/hold', authenticate, validate(holdSeatsSchema), createSeatHoldBooking);
router.get('/bookings/my', authenticate, getMyBookings);
router.get('/bookings/:id', authenticate, getBookingById);
router.post('/bookings/:id/offer', authenticate, validate(applyOfferSchema), applyOfferToBooking);
router.post('/bookings/:id/cancel', authenticate, cancelBooking);
router.get('/bookings/:id/ticket-pdf', authenticate, downloadTicketPdf);

// Payment routes
router.get('/payments/config', getPaymentConfig);
router.post('/payments/create-order', authenticate, validate(createPaymentOrderSchema), createPaymentOrder);
router.post('/payments/verify', authenticate, validate(verifyPaymentSchema), verifyPayment);
router.post('/payments/failure', authenticate, reportPaymentFailure);

// Admin routes
const adminRouter = Router();
adminRouter.use(authenticate, authorize('admin'));
adminRouter.get('/analytics', admin.getDashboardAnalytics);

adminRouter.post('/movies', admin.createMovie);
adminRouter.put('/movies/:id', admin.updateMovie);
adminRouter.delete('/movies/:id', admin.deleteMovie);

adminRouter.get('/theatres', admin.listAllTheatres);
adminRouter.post('/theatres', admin.createTheatre);
adminRouter.put('/theatres/:id', admin.updateTheatre);
adminRouter.delete('/theatres/:id', admin.deleteTheatre);

adminRouter.get('/screens', admin.listScreens);
adminRouter.post('/screens', admin.createScreen);

adminRouter.get('/shows', admin.listAllShows);
adminRouter.post('/shows', admin.createShow);
adminRouter.put('/shows/:id', admin.updateShow);
adminRouter.delete('/shows/:id', admin.deleteShow);

adminRouter.get('/users', admin.listUsers);
adminRouter.patch('/users/:id/toggle-status', admin.toggleUserStatus);

adminRouter.get('/bookings', admin.listAllBookings);
adminRouter.get('/payments', admin.listAllPayments);

adminRouter.get('/offers', admin.listAllOffers);
adminRouter.post('/offers', admin.createOffer);
adminRouter.delete('/offers/:id', admin.deleteOffer);

router.use('/admin', adminRouter);

export default router;
