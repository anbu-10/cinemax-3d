import crypto from 'crypto';
import { Seat, Show, ShowSeat } from '../models/index.js';
import { env } from '../config/env.js';
import { ApiError } from '../utils/apiError.js';

/**
 * Ensures per-show seat inventory documents exist for a given show.
 */
export const ensureShowSeatInventory = async (show) => {
  const existingCount = await ShowSeat.countDocuments({ show: show._id });
  if (existingCount > 0) return existingCount;

  const templates = await Seat.find({ screen: show.screen, isActive: true }).sort({ rowIndex: 1, number: 1 });
  if (!templates.length) {
    throw new ApiError(400, 'No seats configured for this screen.', 'SCREEN_EMPTY');
  }

  const docs = templates.map((seat) => ({
    show: show._id,
    seat: seat._id,
    seatCode: seat.seatCode,
    row: seat.row,
    rowIndex: seat.rowIndex,
    number: seat.number,
    category: seat.category,
    price: show.categoryPrices?.[seat.category] ?? Math.round(show.basePrice * seat.priceMultiplier),
    aisleAfter: seat.aisleAfter,
    isAccessible: seat.isAccessible,
    isRecliner: seat.isRecliner,
    status: 'available',
  }));

  try {
    await ShowSeat.insertMany(docs, { ordered: false });
  } catch (err) {
    // Ignore duplicate key errors from concurrent initialization
    if (err.code !== 11000) throw err;
  }

  const total = await ShowSeat.countDocuments({ show: show._id });
  await Show.findByIdAndUpdate(show._id, { totalSeats: total });
  return total;
};

/**
 * Releases all expired temporary locks and syncs show availability counts.
 */
export const releaseExpiredLocks = async (showId = null) => {
  const now = new Date();
  const filter = {
    status: 'locked',
    lockedUntil: { $lt: now },
  };
  if (showId) filter.show = showId;

  const expiredShows = await ShowSeat.distinct('show', filter);
  if (!expiredShows.length) return 0;

  const result = await ShowSeat.updateMany(filter, {
    $set: {
      status: 'available',
      lockedBy: null,
      lockId: null,
      lockedUntil: null,
      booking: null,
    },
  });

  await Promise.all(expiredShows.map((id) => syncShowAvailability(id)));
  return result.modifiedCount;
};

/**
 * Recomputes accurate available seat count on the Show document.
 */
export const syncShowAvailability = async (showId) => {
  const now = new Date();
  const availableCount = await ShowSeat.countDocuments({
    show: showId,
    $or: [{ status: 'available' }, { status: 'locked', lockedUntil: { $lt: now } }],
  });
  await Show.findByIdAndUpdate(showId, { availableSeatsCount: availableCount });
  return availableCount;
};

/**
 * Atomically locks requested seats for a user.
 * Works safely on both standalone MongoDB and replica sets by performing
 * conditional atomic updates per seat and rolling back immediately on any conflict.
 */
export const acquireSeatsAtomically = async ({ showId, seatCodes, userId, lockMinutes = env.seatLockMinutes }) => {
  const uniqueCodes = [...new Set(seatCodes.map((c) => c.toUpperCase().trim()))];
  if (!uniqueCodes.length) {
    throw new ApiError(400, 'Please select at least one seat.', 'NO_SEATS_SELECTED');
  }
  if (uniqueCodes.length > env.maxSeatsPerBooking) {
    throw new ApiError(
      400,
      `You can book a maximum of ${env.maxSeatsPerBooking} seats per transaction.`,
      'MAX_SEATS_EXCEEDED'
    );
  }

  const now = new Date();
  const lockExpiresAt = new Date(now.getTime() + lockMinutes * 60 * 1000);
  const lockId = crypto.randomUUID();

  const lockedSeats = [];
  const failedCodes = [];

  for (const code of uniqueCodes) {
    const updated = await ShowSeat.findOneAndUpdate(
      {
        show: showId,
        seatCode: code,
        $or: [
          { status: 'available' },
          { status: 'locked', lockedUntil: { $lt: now } },
          { status: 'locked', lockedBy: userId },
        ],
      },
      {
        $set: {
          status: 'locked',
          lockedBy: userId,
          lockId,
          lockedUntil: lockExpiresAt,
        },
      },
      { new: true }
    );

    if (!updated) {
      failedCodes.push(code);
    } else {
      lockedSeats.push(updated);
    }
  }

  if (failedCodes.length > 0) {
    // Immediate atomic rollback of any seats we acquired in this attempt
    await ShowSeat.updateMany(
      { show: showId, lockId, status: 'locked' },
      {
        $set: {
          status: 'available',
          lockedBy: null,
          lockId: null,
          lockedUntil: null,
          booking: null,
        },
      }
    );
    await syncShowAvailability(showId);

    throw new ApiError(
      409,
      `Seat(s) ${failedCodes.join(', ')} are no longer available. Please choose different seats.`,
      'SEAT_CONFLICT',
      { conflictingSeats: failedCodes }
    );
  }

  await syncShowAvailability(showId);
  return { lockedSeats, lockId, lockExpiresAt };
};

/**
 * Transitions locked seats into permanently booked seats ONLY after verified payment.
 */
export const finalizeSeatsBooked = async ({ showId, seatCodes, lockId, bookingId }) => {
  const result = await ShowSeat.updateMany(
    {
      show: showId,
      seatCode: { $in: seatCodes },
      $or: [{ lockId, status: 'locked' }, { booking: bookingId, status: 'booked' }],
    },
    {
      $set: {
        status: 'booked',
        booking: bookingId,
        lockedUntil: null,
      },
    }
  );
  await syncShowAvailability(showId);
  return result.modifiedCount;
};

/**
 * Releases seats associated with a cancelled/failed/expired booking.
 */
export const releaseSeatsForBooking = async ({ showId, seatCodes, bookingId = null, lockId = null }) => {
  const match = {
    show: showId,
    seatCode: { $in: seatCodes },
  };
  if (bookingId) match.booking = bookingId;
  else if (lockId) match.lockId = lockId;

  const result = await ShowSeat.updateMany(match, {
    $set: {
      status: 'available',
      lockedBy: null,
      lockId: null,
      lockedUntil: null,
      booking: null,
    },
  });
  await syncShowAvailability(showId);
  return result.modifiedCount;
};
