import { env } from '../config/env.js';

export const roundCurrency = (value) => Math.round((Number(value) + Number.EPSILON) * 100) / 100;

export const calculateFormatSurcharge = (format) => {
  switch (format) {
    case 'IMAX':
      return 120;
    case '3D':
      return 60;
    default:
      return 0;
  }
};

/**
 * Pure pricing engine shared by API endpoints and unit tests.
 */
export const calculateBookingTotals = ({
  seats,
  format = '2D',
  offer = null,
  convenienceFeePercent = env.convenienceFeePercent,
  gstPercent = env.gstPercent,
}) => {
  const surcharge = calculateFormatSurcharge(format);
  const pricedSeats = seats.map((seat) => ({
    seatCode: seat.seatCode,
    row: seat.row,
    number: seat.number,
    category: seat.category,
    basePrice: roundCurrency(seat.price),
    formatSurcharge: surcharge,
    price: roundCurrency(seat.price + surcharge),
  }));

  const ticketSubtotal = roundCurrency(pricedSeats.reduce((sum, s) => sum + s.price, 0));

  let discountAmount = 0;
  let appliedOfferCode = null;
  if (offer && ticketSubtotal >= (offer.minAmount || 0)) {
    if (offer.discountType === 'percentage') {
      const rawDiscount = (ticketSubtotal * offer.discountValue) / 100;
      discountAmount = offer.maxDiscount ? Math.min(rawDiscount, offer.maxDiscount) : rawDiscount;
    } else if (offer.discountType === 'flat') {
      discountAmount = offer.discountValue;
    }
    discountAmount = roundCurrency(Math.min(discountAmount, ticketSubtotal));
    appliedOfferCode = offer.code;
  }

  const netTicketAmount = roundCurrency(Math.max(0, ticketSubtotal - discountAmount));
  const convenienceFee = roundCurrency((netTicketAmount * convenienceFeePercent) / 100);
  const gstOnConvenience = roundCurrency((convenienceFee * gstPercent) / 100);
  const totalAmount = roundCurrency(netTicketAmount + convenienceFee + gstOnConvenience);

  return {
    pricedSeats,
    ticketSubtotal,
    discountAmount,
    appliedOfferCode,
    netTicketAmount,
    convenienceFee,
    gstAmount: gstOnConvenience,
    totalAmount,
    currency: 'INR',
  };
};
