import crypto from 'crypto';
import { env, isRazorpayConfigured } from '../config/env.js';
import { getRazorpayClient } from '../config/razorpay.js';
import { ApiError } from '../utils/apiError.js';

export const assertRazorpayReady = () => {
  const client = getRazorpayClient();
  if (!client) {
    throw new ApiError(
      503,
      'Razorpay test payment gateway is not configured on the server yet. Add RAZORPAY_KEY_ID and RAZORPAY_KEY_SECRET to backend/.env to enable real test-mode payments.',
      'PAYMENT_GATEWAY_NOT_CONFIGURED'
    );
  }
  return client;
};

export const createRazorpayOrder = async ({ amountInInr, receipt, notes = {} }) => {
  const client = assertRazorpayReady();
  const amountInPaise = Math.round(Number(amountInInr) * 100);
  if (!Number.isFinite(amountInPaise) || amountInPaise < 100) {
    throw new ApiError(400, 'Invalid payment amount (minimum ₹1.00).', 'INVALID_AMOUNT');
  }

  const order = await client.orders.create({
    amount: amountInPaise,
    currency: 'INR',
    receipt: String(receipt).slice(0, 40),
    notes,
  });

  return order;
};

/**
 * Verifies Razorpay checkout HMAC SHA-256 signature using timing-safe comparison.
 */
export const verifyPaymentSignature = ({ orderId, paymentId, signature, secret = env.razorpayKeySecret }) => {
  if (!orderId || !paymentId || !signature || !secret) return false;
  const payload = `${orderId}|${paymentId}`;
  const expected = crypto.createHmac('sha256', secret).update(payload).digest('hex');

  const expectedBuf = Buffer.from(expected, 'utf8');
  const receivedBuf = Buffer.from(String(signature), 'utf8');
  if (expectedBuf.length !== receivedBuf.length) return false;
  return crypto.timingSafeEqual(expectedBuf, receivedBuf);
};

/**
 * Verifies Razorpay webhook HMAC SHA-256 signature against the exact raw request body.
 */
export const verifyWebhookSignature = ({ rawBody, signature, secret = env.razorpayWebhookSecret }) => {
  if (!rawBody || !signature || !secret) return false;
  const expected = crypto.createHmac('sha256', secret).update(rawBody).digest('hex');

  const expectedBuf = Buffer.from(expected, 'utf8');
  const receivedBuf = Buffer.from(String(signature), 'utf8');
  if (expectedBuf.length !== receivedBuf.length) return false;
  return crypto.timingSafeEqual(expectedBuf, receivedBuf);
};

export const fetchRazorpayPayment = async (paymentId) => {
  const client = assertRazorpayReady();
  return client.payments.fetch(paymentId);
};

export const initiateRazorpayRefund = async ({ paymentId, amountInInr, notes = {} }) => {
  if (!isRazorpayConfigured()) {
    return { skipped: true, status: 'initiated', refundId: null };
  }
  const client = getRazorpayClient();
  const refund = await client.payments.refund(paymentId, {
    amount: Math.round(Number(amountInInr) * 100),
    notes,
  });
  return { skipped: false, status: 'processed', refundId: refund.id };
};
