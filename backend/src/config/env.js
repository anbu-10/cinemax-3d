import dotenv from 'dotenv';

dotenv.config();

const toNumber = (value, fallback) => {
  const num = Number(value);
  return Number.isFinite(num) ? num : fallback;
};

export const env = {
  nodeEnv: process.env.NODE_ENV || 'development',
  isProd: process.env.NODE_ENV === 'production',
  port: toNumber(process.env.PORT, 5000),
  frontendUrl: process.env.FRONTEND_URL || 'http://localhost:5173',
  mongodbUri: process.env.MONGODB_URI || 'mongodb://127.0.0.1:27017/cinemax3d',
  jwtSecret: process.env.JWT_SECRET || 'dev-only-insecure-secret-change-in-production',
  jwtExpiresIn: process.env.JWT_EXPIRES_IN || '7d',
  razorpayKeyId: (process.env.RAZORPAY_KEY_ID || '').trim(),
  razorpayKeySecret: (process.env.RAZORPAY_KEY_SECRET || '').trim(),
  razorpayWebhookSecret: (process.env.RAZORPAY_WEBHOOK_SECRET || '').trim(),
  seatLockMinutes: toNumber(process.env.SEAT_LOCK_MINUTES, 7),
  maxSeatsPerBooking: toNumber(process.env.MAX_SEATS_PER_BOOKING, 10),
  convenienceFeePercent: toNumber(process.env.CONVENIENCE_FEE_PERCENT, 12),
  gstPercent: toNumber(process.env.GST_PERCENT, 18),
  seedAdminEmail: process.env.SEED_ADMIN_EMAIL || 'admin@cinemax3d.com',
  seedAdminPassword: process.env.SEED_ADMIN_PASSWORD || 'Admin@Cinemax3D!',
  seedUserEmail: process.env.SEED_USER_EMAIL || 'alex@cinemax3d.com',
  seedUserPassword: process.env.SEED_USER_PASSWORD || 'User@Cinemax3D!',
};

export const isRazorpayConfigured = () => Boolean(env.razorpayKeyId && env.razorpayKeySecret);
