import { Show, ShowSeat } from '../models/index.js';
import { ApiError, asyncHandler } from '../utils/apiError.js';
import { ensureShowSeatInventory, releaseExpiredLocks } from '../services/seatLockService.js';

export const getShowSeatMap = asyncHandler(async (req, res) => {
  const { showId } = req.params;
  const show = await Show.findById(showId)
    .populate('movie', 'title posterUrl backdropUrl durationMinutes certificate rating genres formats')
    .populate('theatre', 'name city area address facilities cancellationAvailable distanceKm')
    .populate('screen', 'name screenNumber soundSystem projectionType totalSeats');

  if (!show) {
    throw new ApiError(404, 'Show not found.', 'SHOW_NOT_FOUND');
  }

  await ensureShowSeatInventory(show);
  await releaseExpiredLocks(show._id);

  const now = new Date();
  const rawSeats = await ShowSeat.find({ show: show._id }).sort({ rowIndex: 1, number: 1 }).lean();

  const currentUserId = req.user?._id?.toString() || null;

  const seats = rawSeats.map((s) => {
    const isExpiredLock = s.status === 'locked' && s.lockedUntil && new Date(s.lockedUntil) < now;
    let effectiveStatus = isExpiredLock ? 'available' : s.status;
    const lockedByCurrentUser = Boolean(
      effectiveStatus === 'locked' && currentUserId && s.lockedBy?.toString() === currentUserId
    );
    return {
      seatCode: s.seatCode,
      row: s.row,
      rowIndex: s.rowIndex,
      number: s.number,
      category: s.category,
      price: s.price,
      aisleAfter: s.aisleAfter,
      isAccessible: s.isAccessible,
      isRecliner: s.isRecliner,
      status: effectiveStatus,
      lockedByCurrentUser,
      lockedUntil: effectiveStatus === 'locked' ? s.lockedUntil : null,
    };
  });

  const stats = seats.reduce(
    (acc, seat) => {
      acc.total += 1;
      if (seat.status === 'available') acc.available += 1;
      else if (seat.status === 'booked') acc.booked += 1;
      else if (seat.status === 'locked') acc.locked += 1;
      return acc;
    },
    { total: 0, available: 0, booked: 0, locked: 0 }
  );

  res.json({
    success: true,
    show,
    stats,
    seats,
  });
});
