import { Booking, Payment, Offer } from '../models/index.js';
import { env, isRazorpayConfigured } from '../config/env.js';
import { ApiError, asyncHandler } from '../utils/apiError.js';
import { generateQrDataUrl } from '../utils/qr.js';
import {
  createRazorpayOrder,
  fetchRazorpayPayment,
  verifyPaymentSignature,
  verifyWebhookSignature,
} from '../services/razorpayService.js';
import { finalizeSeatsBooked, releaseSeatsForBooking } from '../services/seatLockService.js';

export const getPaymentConfig = asyncHandler(async (_req, res) => {
  res.json({
    success: true,
    gateway: 'razorpay',
    mode: env.razorpayKeyId.startsWith('rzp_live_') ? 'live' : 'test',
    configured: isRazorpayConfigured(),
    keyId: isRazorpayConfigured() ? env.razorpayKeyId : null,
    supportedMethods: ['upi', 'gpay', 'phonepe', 'card', 'netbanking', 'wallet'],
  });
});

/**
 * Helper: idempotently confirms a booking ONLY after verified Razorpay payment.
 */
const confirmBookingAfterVerification = async ({ booking, payment, method, verifiedVia }) => {
  if (booking.status === 'confirmed') {
    return booking;
  }

  await finalizeSeatsBooked({
    showId: booking.show,
    seatCodes: booking.seatCodes,
    lockId: booking.lockId,
    bookingId: booking._id,
  });

  const fullBooking = await Booking.findById(booking._id)
    .populate('movie', 'title')
    .populate('theatre', 'name address');

  const qrCodeDataUrl = await generateQrDataUrl({
    bookingCode: fullBooking.bookingCode,
    movie: fullBooking.movie?.title,
    theatre: fullBooking.theatre?.name,
    date: fullBooking.showDate,
    time: fullBooking.showTime,
    seats: fullBooking.seatCodes,
  });

  booking.status = 'confirmed';
  booking.payment = payment._id;
  booking.confirmedAt = new Date();
  booking.qrCodeDataUrl = qrCodeDataUrl;
  await booking.save();

  if (booking.appliedOfferCode) {
    await Offer.findOneAndUpdate(
      { code: booking.appliedOfferCode },
      { $inc: { usedCount: 1 } }
    );
  }

  payment.razorpaySignatureVerified = true;
  payment.status = 'captured';
  payment.method = method || payment.method || 'razorpay';
  payment.verifiedVia = verifiedVia;
  await payment.save();

  return booking;
};

export const createPaymentOrder = asyncHandler(async (req, res) => {
  const { bookingId, preferredMethod = 'upi' } = req.body;

  const booking = await Booking.findById(bookingId)
    .populate('movie', 'title')
    .populate('theatre', 'name');

  if (!booking) throw new ApiError(404, 'Booking not found.', 'BOOKING_NOT_FOUND');
  if (booking.user.toString() !== req.user._id.toString()) {
    throw new ApiError(403, 'You do not have access to this booking.', 'FORBIDDEN');
  }
  if (booking.status === 'confirmed') {
    throw new ApiError(400, 'This booking is already confirmed and paid.', 'ALREADY_PAID');
  }
  if (booking.status !== 'pending_payment') {
    throw new ApiError(400, 'Booking is no longer eligible for payment.', 'BOOKING_INVALID');
  }
  if (new Date(booking.lockExpiresAt) < new Date()) {
    await releaseSeatsForBooking({ showId: booking.show, seatCodes: booking.seatCodes, lockId: booking.lockId });
    booking.status = 'expired';
    await booking.save();
    throw new ApiError(410, 'Your seat reservation expired. Please select seats again.', 'RESERVATION_EXPIRED');
  }

  // Creates a real Razorpay order (throws 503 if keys are not configured — never fakes payment)
  const razorpayOrder = await createRazorpayOrder({
    amountInInr: booking.totalAmount,
    receipt: booking.bookingCode,
    notes: {
      bookingId: booking._id.toString(),
      bookingCode: booking.bookingCode,
      movie: booking.movie?.title || '',
      theatre: booking.theatre?.name || '',
      seats: booking.seatCodes.join(','),
    },
  });

  const payment = await Payment.create({
    booking: booking._id,
    user: req.user._id,
    gateway: 'razorpay',
    razorpayOrderId: razorpayOrder.id,
    amount: booking.totalAmount,
    amountInPaise: razorpayOrder.amount,
    currency: razorpayOrder.currency,
    preferredMethod,
    status: 'created',
  });

  res.status(201).json({
    success: true,
    keyId: env.razorpayKeyId,
    order: {
      id: razorpayOrder.id,
      amount: razorpayOrder.amount,
      currency: razorpayOrder.currency,
      receipt: razorpayOrder.receipt,
    },
    paymentId: payment._id,
    prefill: {
      name: req.user.name,
      email: req.user.email,
      contact: req.user.phone || '',
    },
  });
});

export const verifyPayment = asyncHandler(async (req, res) => {
  const { bookingId, razorpay_order_id, razorpay_payment_id, razorpay_signature } = req.body;

  const booking = await Booking.findById(bookingId);
  if (!booking) throw new ApiError(404, 'Booking not found.', 'BOOKING_NOT_FOUND');
  if (booking.user.toString() !== req.user._id.toString()) {
    throw new ApiError(403, 'Forbidden', 'FORBIDDEN');
  }

  const payment = await Payment.findOne({
    booking: booking._id,
    razorpayOrderId: razorpay_order_id,
  });
  if (!payment) {
    throw new ApiError(404, 'Matching payment order not found.', 'PAYMENT_ORDER_NOT_FOUND');
  }

  const valid = verifyPaymentSignature({
    orderId: razorpay_order_id,
    paymentId: razorpay_payment_id,
    signature: razorpay_signature,
  });

  if (!valid) {
    payment.status = 'failed';
    payment.failureReason = 'Invalid Razorpay signature';
    await payment.save();
    throw new ApiError(400, 'Payment signature verification failed. Booking was not confirmed.', 'INVALID_SIGNATURE');
  }

  payment.razorpayPaymentId = razorpay_payment_id;

  let detectedMethod = payment.preferredMethod || 'razorpay';
  try {
    const gatewayPayment = await fetchRazorpayPayment(razorpay_payment_id);
    if (gatewayPayment?.method) detectedMethod = gatewayPayment.method;
  } catch {
    // Non-fatal; signature is already verified with secret key
  }

  await confirmBookingAfterVerification({
    booking,
    payment,
    method: detectedMethod,
    verifiedVia: 'client_signature',
  });

  const populated = await Booking.findById(booking._id)
    .populate('movie', 'title posterUrl durationMinutes certificate')
    .populate('theatre', 'name city area address')
    .populate('screen', 'name screenNumber soundSystem')
    .populate('payment', 'razorpayOrderId razorpayPaymentId status method verifiedVia amount');

  res.json({
    success: true,
    message: 'Payment verified and booking confirmed!',
    booking: populated,
  });
});

export const reportPaymentFailure = asyncHandler(async (req, res) => {
  const { bookingId, razorpay_order_id, reason = 'Payment cancelled or failed at gateway' } = req.body;
  const booking = await Booking.findById(bookingId);
  if (!booking) throw new ApiError(404, 'Booking not found.', 'BOOKING_NOT_FOUND');
  if (booking.user.toString() !== req.user._id.toString()) {
    throw new ApiError(403, 'Forbidden', 'FORBIDDEN');
  }

  if (razorpay_order_id) {
    await Payment.findOneAndUpdate(
      { booking: booking._id, razorpayOrderId: razorpay_order_id },
      { $set: { status: 'failed', failureReason: reason } }
    );
  }

  res.json({
    success: true,
    message: 'Payment failure recorded. Your seats remain held until the lock timer expires.',
  });
});

/**
 * Razorpay Webhook endpoint (expects raw Buffer body!).
 */
export const handleRazorpayWebhook = asyncHandler(async (req, res) => {
  const signature = req.headers['x-razorpay-signature'];
  const rawBody = req.body;

  if (!verifyWebhookSignature({ rawBody, signature })) {
    throw new ApiError(400, 'Invalid webhook signature.', 'INVALID_WEBHOOK_SIGNATURE');
  }

  const event = JSON.parse(rawBody.toString('utf8'));
  const eventType = event.event;
  const entity = event.payload?.payment?.entity;

  if (!entity?.order_id) {
    return res.json({ received: true });
  }

  const payment = await Payment.findOne({ razorpayOrderId: entity.order_id });
  if (!payment) {
    return res.json({ received: true, unmatched: true });
  }

  payment.webhookEvents.push({ event: eventType, receivedAt: new Date() });

  if (eventType === 'payment.captured' || eventType === 'payment.authorized') {
    payment.razorpayPaymentId = entity.id;
    const booking = await Booking.findById(payment.booking);
    if (booking) {
      await confirmBookingAfterVerification({
        booking,
        payment,
        method: entity.method || payment.method,
        verifiedVia: 'webhook',
      });
    }
  } else if (eventType === 'payment.failed') {
    payment.status = 'failed';
    payment.failureReason = entity.error_description || 'Payment failed';
    await payment.save();
  } else {
    await payment.save();
  }

  res.json({ received: true });
});
