import { Booking, Show, Offer, Payment } from '../models/index.js';
import { ApiError, asyncHandler } from '../utils/apiError.js';
import { calculateBookingTotals } from '../utils/pricing.js';
import { generateBookingCode, generateQrDataUrl } from '../utils/qr.js';
import {
  acquireSeatsAtomically,
  ensureShowSeatInventory,
  releaseSeatsForBooking,
} from '../services/seatLockService.js';
import { initiateRazorpayRefund } from '../services/razorpayService.js';
import { buildTicketPdfBuffer } from '../services/pdfService.js';

export const createSeatHoldBooking = asyncHandler(async (req, res) => {
  const { showId, seatCodes, offerCode } = req.body;

  const show = await Show.findById(showId)
    .populate('movie', 'title posterUrl durationMinutes certificate formats')
    .populate('theatre', 'name city area address cancellationAvailable')
    .populate('screen', 'name screenNumber soundSystem');

  if (!show || show.status !== 'scheduled') {
    throw new ApiError(404, 'Selected show is not available for booking.', 'SHOW_UNAVAILABLE');
  }

  await ensureShowSeatInventory(show);

  // Atomically lock requested seats (rolls back immediately on conflict)
  const { lockedSeats, lockId, lockExpiresAt } = await acquireSeatsAtomically({
    showId: show._id,
    seatCodes,
    userId: req.user._id,
  });

  // Validate optional offer code
  let appliedOffer = null;
  if (offerCode && offerCode.trim()) {
    const now = new Date();
    appliedOffer = await Offer.findOne({
      code: offerCode.trim().toUpperCase(),
      isActive: true,
      validFrom: { $lte: now },
      validUntil: { $gte: now },
    });
    if (!appliedOffer) {
      await releaseSeatsForBooking({ showId: show._id, seatCodes, lockId });
      throw new ApiError(400, 'Promo code is invalid or expired.', 'INVALID_OFFER');
    }
    if (appliedOffer.applicableFormats?.length && !appliedOffer.applicableFormats.includes(show.format)) {
      await releaseSeatsForBooking({ showId: show._id, seatCodes, lockId });
      throw new ApiError(400, `Promo code ${appliedOffer.code} is not valid for ${show.format} shows.`, 'OFFER_FORMAT_MISMATCH');
    }
  }

  const pricing = calculateBookingTotals({
    seats: lockedSeats,
    format: show.format,
    offer: appliedOffer,
  });

  const booking = await Booking.create({
    bookingCode: generateBookingCode(),
    user: req.user._id,
    movie: show.movie._id,
    theatre: show.theatre._id,
    screen: show.screen._id,
    show: show._id,
    city: show.city,
    showDate: show.showDate,
    showTime: show.showTime,
    startsAt: show.startsAt,
    format: show.format,
    seats: pricing.pricedSeats,
    seatCodes: lockedSeats.map((s) => s.seatCode),
    lockId,
    lockExpiresAt,
    ticketSubtotal: pricing.ticketSubtotal,
    discountAmount: pricing.discountAmount,
    appliedOfferCode: pricing.appliedOfferCode,
    convenienceFee: pricing.convenienceFee,
    gstAmount: pricing.gstAmount,
    totalAmount: pricing.totalAmount,
    currency: pricing.currency,
    status: 'pending_payment',
  });

  await booking.populate([
    { path: 'movie', select: 'title posterUrl backdropUrl durationMinutes certificate rating' },
    { path: 'theatre', select: 'name city area address cancellationAvailable' },
    { path: 'screen', select: 'name screenNumber soundSystem' },
    { path: 'show', select: 'language format showDate showTime startsAt' },
  ]);

  res.status(201).json({
    success: true,
    booking,
  });
});

export const getBookingById = asyncHandler(async (req, res) => {
  const { id } = req.params;
  const booking = await Booking.findById(id)
    .populate('movie', 'title posterUrl backdropUrl durationMinutes certificate rating genres')
    .populate('theatre', 'name city area address facilities cancellationAvailable')
    .populate('screen', 'name screenNumber soundSystem projectionType')
    .populate('show', 'language format showDate showTime startsAt')
    .populate('payment', 'gateway razorpayOrderId razorpayPaymentId status method amount verifiedVia refundStatus refundAmount createdAt');

  if (!booking) {
    throw new ApiError(404, 'Booking not found.', 'BOOKING_NOT_FOUND');
  }

  if (booking.user.toString() !== req.user._id.toString() && req.user.role !== 'admin') {
    throw new ApiError(403, 'You do not have access to this booking.', 'FORBIDDEN');
  }

  res.json({ success: true, booking });
});

export const getMyBookings = asyncHandler(async (req, res) => {
  const { scope } = req.query; // upcoming | past | all
  const now = new Date();
  const filter = { user: req.user._id };

  if (scope === 'upcoming') {
    filter.startsAt = { $gte: now };
    filter.status = { $in: ['confirmed', 'pending_payment'] };
  } else if (scope === 'past') {
    filter.$or = [{ startsAt: { $lt: now } }, { status: { $in: ['cancelled', 'expired', 'failed'] } }];
  }

  const bookings = await Booking.find(filter)
    .populate('movie', 'title posterUrl durationMinutes certificate')
    .populate('theatre', 'name city area address cancellationAvailable')
    .populate('screen', 'name screenNumber')
    .populate('payment', 'razorpayPaymentId status method refundStatus refundAmount')
    .sort({ createdAt: -1 });

  res.json({ success: true, count: bookings.length, bookings });
});

export const cancelBooking = asyncHandler(async (req, res) => {
  const { id } = req.params;
  const { reason = 'Cancelled by user' } = req.body || {};

  const booking = await Booking.findById(id).populate('theatre', 'cancellationAvailable');
  if (!booking) throw new ApiError(404, 'Booking not found.', 'BOOKING_NOT_FOUND');

  if (booking.user.toString() !== req.user._id.toString() && req.user.role !== 'admin') {
    throw new ApiError(403, 'You do not have permission to cancel this booking.', 'FORBIDDEN');
  }

  if (booking.status === 'cancelled') {
    throw new ApiError(400, 'This booking is already cancelled.', 'ALREADY_CANCELLED');
  }

  if (booking.status === 'pending_payment') {
    await releaseSeatsForBooking({
      showId: booking.show,
      seatCodes: booking.seatCodes,
      lockId: booking.lockId,
    });
    booking.status = 'cancelled';
    booking.cancelledAt = new Date();
    booking.cancellationReason = reason;
    booking.refundStatus = 'not_applicable';
    await booking.save();
    return res.json({ success: true, booking, message: 'Pending reservation released.' });
  }

  if (booking.status !== 'confirmed') {
    throw new ApiError(400, `Cannot cancel a booking with status "${booking.status}".`, 'INVALID_STATUS');
  }

  if (new Date(booking.startsAt).getTime() - Date.now() < 2 * 60 * 60 * 1000) {
    throw new ApiError(400, 'Cancellations are only permitted at least 2 hours before showtime.', 'CANCELLATION_WINDOW_CLOSED');
  }

  // Release seats immediately
  await releaseSeatsForBooking({
    showId: booking.show,
    seatCodes: booking.seatCodes,
    bookingId: booking._id,
  });

  // 85% ticket refund policy
  const refundAmount = Math.round(booking.ticketSubtotal * 0.85 * 100) / 100;
  booking.status = 'cancelled';
  booking.cancelledAt = new Date();
  booking.cancellationReason = reason;
  booking.refundAmount = refundAmount;
  booking.refundStatus = 'initiated';

  if (booking.payment) {
    const payment = await Payment.findById(booking.payment);
    if (payment && payment.razorpayPaymentId) {
      try {
        const refundResult = await initiateRazorpayRefund({
          paymentId: payment.razorpayPaymentId,
          amountInInr: refundAmount,
          notes: { bookingCode: booking.bookingCode, reason },
        });
        payment.refundId = refundResult.refundId;
        payment.refundAmount = refundAmount;
        payment.refundStatus = refundResult.status;
        if (!refundResult.skipped) {
          payment.status = 'refunded';
          booking.refundStatus = 'processed';
        }
        await payment.save();
      } catch (err) {
        console.error('[REFUND] Razorpay refund error:', err.message);
        booking.refundStatus = 'initiated';
      }
    }
  }

  await booking.save();
  res.json({
    success: true,
    message: 'Booking cancelled and refund initiated.',
    booking,
  });
});

export const applyOfferToBooking = asyncHandler(async (req, res) => {
  const { id } = req.params;
  const { offerCode } = req.body;

  const booking = await Booking.findById(id).populate('show', 'format');
  if (!booking) throw new ApiError(404, 'Booking not found.', 'BOOKING_NOT_FOUND');
  if (booking.user.toString() !== req.user._id.toString()) {
    throw new ApiError(403, 'Forbidden', 'FORBIDDEN');
  }
  if (booking.status !== 'pending_payment') {
    throw new ApiError(400, 'Promo codes can only be applied before payment.', 'BOOKING_LOCKED');
  }

  let offer = null;
  if (offerCode && offerCode.trim()) {
    const now = new Date();
    offer = await Offer.findOne({
      code: offerCode.trim().toUpperCase(),
      isActive: true,
      validFrom: { $lte: now },
      validUntil: { $gte: now },
    });
    if (!offer) {
      throw new ApiError(400, 'Invalid or expired promo code.', 'INVALID_OFFER');
    }
    if (booking.ticketSubtotal < (offer.minAmount || 0)) {
      throw new ApiError(
        400,
        `Minimum ticket subtotal of ₹${offer.minAmount} required for code ${offer.code}.`,
        'OFFER_MIN_AMOUNT'
      );
    }
  }

  const baseSeats = booking.seats.map((s) => ({
    seatCode: s.seatCode,
    row: s.row,
    number: s.number,
    category: s.category,
    price: s.basePrice,
  }));

  const totals = calculateBookingTotals({
    seats: baseSeats,
    format: booking.format,
    offer,
  });

  booking.discountAmount = totals.discountAmount;
  booking.appliedOfferCode = totals.appliedOfferCode;
  booking.convenienceFee = totals.convenienceFee;
  booking.gstAmount = totals.gstAmount;
  booking.totalAmount = totals.totalAmount;
  await booking.save();

  res.json({ success: true, booking });
});

export const downloadTicketPdf = asyncHandler(async (req, res) => {
  const { id } = req.params;
  const booking = await Booking.findById(id)
    .populate('movie', 'title certificate')
    .populate('theatre', 'name city address')
    .populate('screen', 'name screenNumber')
    .populate('show', 'language showDate showTime');

  if (!booking) throw new ApiError(404, 'Booking not found.', 'BOOKING_NOT_FOUND');
  if (booking.user.toString() !== req.user._id.toString() && req.user.role !== 'admin') {
    throw new ApiError(403, 'Forbidden', 'FORBIDDEN');
  }
  if (booking.status !== 'confirmed') {
    throw new ApiError(400, 'E-ticket PDF is only available for confirmed bookings.', 'BOOKING_NOT_CONFIRMED');
  }

  if (!booking.qrCodeDataUrl) {
    booking.qrCodeDataUrl = await generateQrDataUrl({
      bookingCode: booking.bookingCode,
      movie: booking.movie?.title,
      theatre: booking.theatre?.name,
      date: booking.showDate,
      time: booking.showTime,
      seats: booking.seatCodes,
    });
    await booking.save();
  }

  const pdfBuffer = await buildTicketPdfBuffer(booking);
  res.setHeader('Content-Type', 'application/pdf');
  res.setHeader('Content-Disposition', `attachment; filename="CINEMAX3D-${booking.bookingCode}.pdf"`);
  res.send(pdfBuffer);
});
