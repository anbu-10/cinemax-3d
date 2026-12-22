import mongoose from 'mongoose';
import { env } from './env.js';

let isConnected = false;
let memoryServer = null;
let usingMemoryDb = false;

export const connectDB = async () => {
  if (isConnected) return mongoose.connection;

  mongoose.set('strictQuery', true);

  try {
    await mongoose.connect(env.mongodbUri, {
      serverSelectionTimeoutMS: 2500,
      maxPoolSize: 20,
    });
    isConnected = true;
    usingMemoryDb = false;
    console.log(`[DB] Connected to MongoDB: ${mongoose.connection.name}`);
    return mongoose.connection;
  } catch (err) {
    if (env.isProd) {
      throw err;
    }

    console.warn(`[DB] Local/configured MongoDB unreachable (${err.message}).`);
    console.log('[DB] Starting embedded MongoDB (mongodb-memory-server) for development...');

    const { MongoMemoryServer } = await import('mongodb-memory-server');
    memoryServer = await MongoMemoryServer.create({
      instance: {
        dbName: 'cinemax3d',
        launchTimeout: 60000,
      },
    });
    const uri = memoryServer.getUri();
    await mongoose.connect(uri, {
      dbName: 'cinemax3d',
      maxPoolSize: 20,
    });

    isConnected = true;
    usingMemoryDb = true;
    console.log(`[DB] Connected to embedded MongoDB at ${uri}`);
    return mongoose.connection;
  }
};

export const isUsingMemoryDb = () => usingMemoryDb;

export const getDbStatus = () => ({
  connected: mongoose.connection.readyState === 1,
  state: ['disconnected', 'connected', 'connecting', 'disconnecting'][mongoose.connection.readyState] || 'unknown',
  mode: usingMemoryDb ? 'embedded-memory' : 'external',
});

export const supportsTransactions = async () => {
  try {
    const admin = mongoose.connection.db.admin();
    const status = await admin.command({ isMaster: 1 });
    return Boolean(status.setName || status.msg === 'isdbgrid');
  } catch {
    return false;
  }
};
