import dotenv from 'dotenv';

dotenv.config();

export const env = {
  port: Number(process.env.PORT || 5000),
  nodeEnv: process.env.NODE_ENV || 'development',
  clientUrl: process.env.CLIENT_URL || 'http://localhost:3000',
  serverUrl: process.env.SERVER_URL || `http://localhost:${process.env.PORT || 5000}`,
  mongodbUri: process.env.MONGODB_URI || '',
  jwtSecret: process.env.JWT_SECRET || '',
  sslcommerzStoreId: process.env.SSLCOMMERZ_STORE_ID || '',
  sslcommerzStorePassword: process.env.SSLCOMMERZ_STORE_PASSWORD || '',
  sslcommerzIsLive: process.env.SSLCOMMERZ_IS_LIVE === 'true',
  geminiApiKey: process.env.GEMINI_API_KEY || '',
};
