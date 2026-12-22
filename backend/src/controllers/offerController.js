import { Offer } from '../models/index.js';
import { ApiError, asyncHandler } from '../utils/apiError.js';

export const listOffers = asyncHandler(async (_req, res) => {
  const now = new Date();
  const offers = await Offer.find({
    isActive: true,
    validUntil: { $gte: now },
  }).sort({ createdAt: -1 });

  res.json({ success: true, count: offers.length, offers });
});

export const validateOffer = asyncHandler(async (req, res) => {
  const { code, subtotal = 0, format } = req.body;
  const now = new Date();

  const offer = await Offer.findOne({
    code: String(code || '').trim().toUpperCase(),
    isActive: true,
    validFrom: { $lte: now },
    validUntil: { $gte: now },
  });

  if (!offer) {
    throw new ApiError(404, 'Promo code is invalid or expired.', 'INVALID_OFFER');
  }
  if (offer.usageLimit && offer.usedCount >= offer.usageLimit) {
    throw new ApiError(400, 'Promo code usage limit reached.', 'OFFER_EXHAUSTED');
  }
  if (subtotal < (offer.minAmount || 0)) {
    throw new ApiError(400, `Add ₹${offer.minAmount - subtotal} more in tickets to use ${offer.code}.`, 'OFFER_MIN_AMOUNT');
  }
  if (format && offer.applicableFormats?.length && !offer.applicableFormats.includes(format)) {
    throw new ApiError(400, `Code ${offer.code} applies only to ${offer.applicableFormats.join(', ')}.`, 'OFFER_FORMAT_MISMATCH');
  }

  res.json({ success: true, offer });
});
