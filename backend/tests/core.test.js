import test from 'node:test';
import assert from 'node:assert/strict';
import crypto from 'node:crypto';
import { calculateBookingTotals, calculateFormatSurcharge } from '../src/utils/pricing.js';
import { generateSeatTemplates, buildCategoryPrices } from '../src/utils/seatLayout.js';
import { verifyPaymentSignature, verifyWebhookSignature } from '../src/services/razorpayService.js';

test('format surcharges match specification', () => {
  assert.equal(calculateFormatSurcharge('2D'), 0);
  assert.equal(calculateFormatSurcharge('3D'), 60);
  assert.equal(calculateFormatSurcharge('IMAX'), 120);
});

test('pricing engine computes subtotal, discount, convenience fee, and GST accurately', () => {
  const result = calculateBookingTotals({
    seats: [
      { seatCode: 'E5', row: 'E', number: 5, category: 'Gold', price: 300 },
      { seatCode: 'E6', row: 'E', number: 6, category: 'Gold', price: 300 },
    ],
    format: 'IMAX',
    offer: { code: 'IMAX20', discountType: 'percentage', discountValue: 20, maxDiscount: 250, minAmount: 500 },
    convenienceFeePercent: 12,
    gstPercent: 18,
  });

  // (300 + 120) * 2 = 840
  assert.equal(result.ticketSubtotal, 840);
  // 20% of 840 = 168
  assert.equal(result.discountAmount, 168);
  assert.equal(result.netTicketAmount, 672);
  // 12% of 672 = 80.64
  assert.equal(result.convenienceFee, 80.64);
  // 18% of 80.64 = 14.52
  assert.equal(result.gstAmount, 14.52);
  assert.equal(result.totalAmount, 767.16);
});

test('seat layout generator produces 4 categories with aisle markers', () => {
  const seats = generateSeatTemplates('screen-1');
  const categories = new Set(seats.map((s) => s.category));
  assert.deepEqual(categories, new Set(['Regular', 'Silver', 'Gold', 'Premium']));
  assert.ok(seats.some((s) => s.aisleAfter));
  assert.ok(seats.some((s) => s.isRecliner));

  const prices = buildCategoryPrices(200);
  assert.ok(prices.Premium > prices.Gold && prices.Gold > prices.Silver && prices.Silver > prices.Regular);
});

test('Razorpay HMAC payment signature verification accepts valid and rejects tampered', () => {
  const secret = 'test_secret_123';
  const orderId = 'order_TEST001';
  const paymentId = 'pay_TEST001';
  const validSig = crypto.createHmac('sha256', secret).update(`${orderId}|${paymentId}`).digest('hex');

  assert.equal(verifyPaymentSignature({ orderId, paymentId, signature: validSig, secret }), true);
  assert.equal(verifyPaymentSignature({ orderId, paymentId, signature: 'tampered_sig', secret }), false);
  assert.equal(verifyPaymentSignature({ orderId, paymentId: 'pay_OTHER', signature: validSig, secret }), false);
});

test('Razorpay webhook signature verification validates raw buffer body', () => {
  const secret = 'webhook_secret_456';
  const rawBody = Buffer.from(JSON.stringify({ event: 'payment.captured', id: 'evt_1' }));
  const validSig = crypto.createHmac('sha256', secret).update(rawBody).digest('hex');

  assert.equal(verifyWebhookSignature({ rawBody, signature: validSig, secret }), true);
  assert.equal(
    verifyWebhookSignature({ rawBody: Buffer.from('{"event":"tampered"}'), signature: validSig, secret }),
    false
  );
});
