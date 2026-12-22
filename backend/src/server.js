import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import morgan from 'morgan';
import rateLimit from 'express-rate-limit';
import { env, isRazorpayConfigured } from './config/env.js';
import { connectDB, getDbStatus, isUsingMemoryDb } from './config/db.js';
import { Movie } from './models/index.js';
import { seedDatabase } from './seed/seed.js';
import apiRoutes from './routes/index.js';
import { handleRazorpayWebhook } from './controllers/paymentController.js';
import { notFoundHandler, errorHandler } from './middleware/errorHandler.js';
import { releaseExpiredLocks } from './services/seatLockService.js';

const app = express();

app.use(helmet({ crossOriginResourcePolicy: { policy: 'cross-origin' } }));
app.use(
  cors({
    origin: env.frontendUrl.split(',').map((s) => s.trim()),
    credentials: true,
  })
);
app.use(morgan(env.isProd ? 'combined' : 'dev'));

// Webhook route MUST receive raw Buffer BEFORE express.json() parses the body
app.post('/api/v1/payments/webhook', express.raw({ type: 'application/json' }), handleRazorpayWebhook);

app.use(express.json({ limit: '2mb' }));
app.use(express.urlencoded({ extended: true }));

const apiLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 600,
  standardHeaders: true,
  legacyHeaders: false,
  message: { success: false, error: { code: 'RATE_LIMITED', message: 'Too many requests. Please slow down.' } },
});
app.use('/api/v1', apiLimiter);

// Health endpoint
app.get('/api/v1/health', (_req, res) => {
  res.json({
    success: true,
    service: 'CINEMAX 3D API',
    env: env.nodeEnv,
    database: getDbStatus(),
    paymentGateway: {
      provider: 'razorpay',
      configured: isRazorpayConfigured(),
    },
    timestamp: new Date().toISOString(),
  });
});

app.use('/api/v1', apiRoutes);
app.use(notFoundHandler);
app.use(errorHandler);

const startServer = async () => {
  try {
    await connectDB();

    // Auto-seed sample catalog when booting an empty embedded dev database
    if (isUsingMemoryDb()) {
      const movieCount = await Movie.countDocuments();
      if (movieCount === 0) {
        console.log('[DB] Empty embedded database detected — auto-seeding sample catalog...');
        await seedDatabase({ disconnect: false });
      }
    }

    // Background sweeper: release expired temporary seat locks every 30 seconds
    setInterval(() => {
      releaseExpiredLocks().catch((err) => console.error('[LOCK-SWEEPER]', err.message));
    }, 30_000).unref();

    app.listen(env.port, () => {
      console.log(`\n🎬 CINEMAX 3D API running on http://localhost:${env.port}/api/v1`);
      console.log(`💳 Razorpay Test Gateway: ${isRazorpayConfigured() ? 'CONFIGURED' : 'NOT CONFIGURED (set keys in backend/.env)'}\n`);
    });
  } catch (err) {
    console.error('[FATAL] Failed to start server:', err.message);
    process.exit(1);
  }
};

startServer();

export default app;
