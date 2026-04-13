import mongoose from 'mongoose';
import { config } from './index';

export async function connectDatabase(): Promise<void> {
  mongoose.set('strictQuery', true);

  const uri = config.mongodbUri;

  await mongoose.connect(uri);

  // Basic connection logging; detailed logging is handled by logger middleware
  mongoose.connection.on('connected', () => {
    // eslint-disable-next-line no-console
    console.log(`[MongoDB] Connected to ${uri}`);
  });

  mongoose.connection.on('error', (err) => {
    // eslint-disable-next-line no-console
    console.error('[MongoDB] Connection error', err);
  });

  mongoose.connection.on('disconnected', () => {
    // eslint-disable-next-line no-console
    console.warn('[MongoDB] Disconnected');
  });
}
