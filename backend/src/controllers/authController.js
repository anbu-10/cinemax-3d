import crypto from 'crypto';
import { User, Booking } from '../models/index.js';
import { signToken } from '../middleware/auth.js';
import { ApiError, asyncHandler } from '../utils/apiError.js';
import { env } from '../config/env.js';

export const register = asyncHandler(async (req, res) => {
  const { name, email, password, phone, city } = req.body;

  const existing = await User.findOne({ email: email.toLowerCase() });
  if (existing) {
    throw new ApiError(409, 'An account with this email already exists.', 'EMAIL_EXISTS');
  }

  const user = await User.create({
    name,
    email: email.toLowerCase(),
    password,
    phone: phone || '',
    city: city || 'Mumbai',
    role: 'user',
    lastLoginAt: new Date(),
  });

  const token = signToken(user);
  res.status(201).json({
    success: true,
    token,
    user: user.toSafeObject(),
  });
});

export const login = asyncHandler(async (req, res) => {
  const { email, password } = req.body;
  const user = await User.findOne({ email: email.toLowerCase() }).select('+password');

  if (!user || !(await user.comparePassword(password))) {
    throw new ApiError(401, 'Invalid email or password.', 'INVALID_CREDENTIALS');
  }
  if (!user.isActive) {
    throw new ApiError(403, 'Your account has been suspended. Please contact support.', 'ACCOUNT_DISABLED');
  }

  user.lastLoginAt = new Date();
  await user.save({ validateBeforeSave: false });

  const token = signToken(user);
  res.json({
    success: true,
    token,
    user: user.toSafeObject(),
  });
});

export const getMe = asyncHandler(async (req, res) => {
  const bookingStats = await Booking.aggregate([
    { $match: { user: req.user._id, status: 'confirmed' } },
    { $group: { _id: null, count: { $sum: 1 }, totalSpent: { $sum: '$totalAmount' } } },
  ]);

  res.json({
    success: true,
    user: req.user.toSafeObject(),
    stats: {
      confirmedBookings: bookingStats[0]?.count || 0,
      totalSpent: bookingStats[0]?.totalSpent || 0,
    },
  });
});

export const updateProfile = asyncHandler(async (req, res) => {
  const { name, phone, city } = req.body;
  if (name) req.user.name = name;
  if (phone !== undefined) req.user.phone = phone;
  if (city) req.user.city = city;
  await req.user.save();

  res.json({
    success: true,
    user: req.user.toSafeObject(),
  });
});

export const forgotPassword = asyncHandler(async (req, res) => {
  const { email } = req.body;
  const user = await User.findOne({ email: email.toLowerCase() });

  // Always return a generic success response to prevent account enumeration
  if (!user) {
    return res.json({
      success: true,
      message: 'If an account matches that email, a password reset link has been generated.',
    });
  }

  const rawToken = crypto.randomBytes(24).toString('hex');
  const tokenHash = crypto.createHash('sha256').update(rawToken).digest('hex');

  user.resetPasswordTokenHash = tokenHash;
  user.resetPasswordExpiresAt = new Date(Date.now() + 30 * 60 * 1000);
  await user.save({ validateBeforeSave: false });

  res.json({
    success: true,
    message: 'If an account matches that email, a password reset link has been generated.',
    // Expose resetToken ONLY in non-production environments when SMTP is not wired
    ...(!env.isProd ? { devResetToken: rawToken, expiresInMinutes: 30 } : {}),
  });
});

export const resetPassword = asyncHandler(async (req, res) => {
  const { token, password } = req.body;
  const tokenHash = crypto.createHash('sha256').update(token).digest('hex');

  const user = await User.findOne({
    resetPasswordTokenHash: tokenHash,
    resetPasswordExpiresAt: { $gt: new Date() },
  }).select('+resetPasswordTokenHash +resetPasswordExpiresAt');

  if (!user) {
    throw new ApiError(400, 'Password reset token is invalid or has expired.', 'INVALID_RESET_TOKEN');
  }

  user.password = password;
  user.resetPasswordTokenHash = null;
  user.resetPasswordExpiresAt = null;
  await user.save();

  const authToken = signToken(user);
  res.json({
    success: true,
    message: 'Password updated successfully.',
    token: authToken,
    user: user.toSafeObject(),
  });
});
