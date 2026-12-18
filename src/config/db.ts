import mongoose from 'mongoose';

export const connectDB = async (uri: string) => {
  if (!uri) throw new Error('MONGODB_URI is missing in environment variables');

  if (mongoose.connection.readyState >= 1) return;

  await mongoose.connect(uri);
  console.log('MongoDB connected');
};
