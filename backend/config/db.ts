import mongoose from 'mongoose';

let usingMongo = false;

export function isMongoConnected(): boolean {
  return usingMongo && mongoose.connection.readyState === 1;
}

export async function connectDatabase(): Promise<'mongodb' | 'local'> {
  const uri = process.env.MONGODB_URI?.trim();

  if (!uri) {
    usingMongo = false;
    return 'local';
  }

  try {
    await mongoose.connect(uri, {
      serverSelectionTimeoutMS: 5000,
    });
    usingMongo = true;
    console.log('[ShopNest DB] Connected to MongoDB via Mongoose');
    return 'mongodb';
  } catch (error) {
    console.warn(
      '[ShopNest DB] MongoDB connection unavailable; falling back to local persistent database:',
      error instanceof Error ? error.message : String(error)
    );
    usingMongo = false;
    return 'local';
  }
}
