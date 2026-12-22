import { z } from 'zod';

export const registerSchema = z.object({
  name: z.string().trim().min(2, 'Name must be at least 2 characters').max(80),
  email: z.string().trim().email('Enter a valid email address'),
  password: z.string().min(8, 'Password must be at least 8 characters').max(128),
  phone: z.string().trim().max(20).optional(),
  city: z.string().trim().max(60).optional(),
});

export const loginSchema = z.object({
  email: z.string().trim().email('Enter a valid email address'),
  password: z.string().min(1, 'Password is required'),
});

export const forgotPasswordSchema = z.object({
  email: z.string().trim().email('Enter a valid email address'),
});

export const resetPasswordSchema = z.object({
  token: z.string().min(10, 'Invalid reset token'),
  password: z.string().min(8, 'Password must be at least 8 characters').max(128),
});

export const profileUpdateSchema = z.object({
  name: z.string().trim().min(2).max(80).optional(),
  phone: z.string().trim().max(20).optional(),
  city: z.string().trim().max(60).optional(),
});

export const holdSeatsSchema = z.object({
  showId: z.string().min(1, 'Show ID is required'),
  seatCodes: z.array(z.string().min(2).max(5)).min(1, 'Select at least one seat').max(10),
  offerCode: z.string().trim().max(32).optional().nullable(),
});

export const applyOfferSchema = z.object({
  offerCode: z.string().trim().max(32).optional().nullable(),
});

export const createPaymentOrderSchema = z.object({
  bookingId: z.string().min(1, 'Booking ID is required'),
  preferredMethod: z.enum(['upi', 'gpay', 'phonepe', 'card', 'netbanking', 'wallet']).optional(),
});

export const verifyPaymentSchema = z.object({
  bookingId: z.string().min(1),
  razorpay_order_id: z.string().min(1),
  razorpay_payment_id: z.string().min(1),
  razorpay_signature: z.string().min(1),
});

export const reviewSchema = z.object({
  rating: z.number().min(1).max(10),
  title: z.string().trim().max(120).optional(),
  comment: z.string().trim().min(5, 'Review must be at least 5 characters').max(1000),
});
