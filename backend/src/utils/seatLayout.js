/**
 * Generates an authentic cinema seating layout with center & side aisles
 * and 4 categories: Premium, Gold, Silver, Regular.
 */
export const DEFAULT_ROWS = [
  { row: 'A', category: 'Regular', seatsPerRow: 14, priceMultiplier: 1.0 },
  { row: 'B', category: 'Regular', seatsPerRow: 14, priceMultiplier: 1.0 },
  { row: 'C', category: 'Silver', seatsPerRow: 14, priceMultiplier: 1.3 },
  { row: 'D', category: 'Silver', seatsPerRow: 14, priceMultiplier: 1.3 },
  { row: 'E', category: 'Gold', seatsPerRow: 14, priceMultiplier: 1.65 },
  { row: 'F', category: 'Gold', seatsPerRow: 14, priceMultiplier: 1.65 },
  { row: 'G', category: 'Gold', seatsPerRow: 14, priceMultiplier: 1.65 },
  { row: 'H', category: 'Premium', seatsPerRow: 12, priceMultiplier: 2.35 },
  { row: 'I', category: 'Premium', seatsPerRow: 12, priceMultiplier: 2.35 },
];

export const generateSeatTemplates = (screenId, customRows = DEFAULT_ROWS) => {
  const seats = [];
  customRows.forEach((cfg, rowIndex) => {
    for (let num = 1; num <= cfg.seatsPerRow; num += 1) {
      const isAisleAfter =
        cfg.seatsPerRow >= 12 ? num === 3 || num === cfg.seatsPerRow - 3 : num === Math.floor(cfg.seatsPerRow / 2);
      seats.push({
        screen: screenId,
        seatCode: `${cfg.row}${num}`,
        row: cfg.row,
        rowIndex,
        number: num,
        category: cfg.category,
        priceMultiplier: cfg.priceMultiplier,
        aisleAfter: isAisleAfter,
        isAccessible: cfg.row === 'A' && (num === 1 || num === cfg.seatsPerRow),
        isRecliner: cfg.category === 'Premium',
        isActive: true,
      });
    }
  });
  return seats;
};

export const buildCategoryPrices = (basePrice) => ({
  Regular: Math.round(basePrice * 1.0),
  Silver: Math.round(basePrice * 1.3),
  Gold: Math.round(basePrice * 1.65),
  Premium: Math.round(basePrice * 2.35),
});
