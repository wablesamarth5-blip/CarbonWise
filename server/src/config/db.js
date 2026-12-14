import mongoose from 'mongoose';

let listenersRegistered = false;

/**
 * Registers Mongoose connection lifecycle listeners once to surface runtime DB issues.
 */
const registerConnectionListeners = () => {
  if (listenersRegistered) return;
  listenersRegistered = true;

  mongoose.connection.on('error', (err) => {
    console.error(`[DB] Runtime MongoDB error: ${err.message}`);
  });

  mongoose.connection.on('disconnected', () => {
    console.warn('[DB] MongoDB disconnected.');
  });
};

/**
 * Establishes a MongoDB connection via Mongoose using MONGODB_URI from environment variables.
 * Fails explicitly if MONGODB_URI is missing or the connection fails.
 */
const connectDB = async () => {
  const uri = process.env.MONGODB_URI?.trim();

  if (!uri) {
    throw new Error('MONGODB_URI is not configured in server/.env');
  }

  registerConnectionListeners();

  try {
    const dbName = process.env.MONGODB_DB_NAME?.trim();
    const options = {
      serverSelectionTimeoutMS: 10000,
      ...(dbName ? { dbName } : {}),
    };

    const conn = await mongoose.connect(uri, options);
    console.log(`[DB] MongoDB connected: ${conn.connection.host}/${conn.connection.name}`);
    return conn;
  } catch (error) {
    throw new Error(`MongoDB connection failed: ${error.message}`);
  }
};

export default connectDB;
