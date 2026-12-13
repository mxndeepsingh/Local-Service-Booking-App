const dotenv = require('dotenv');
const path = require('path');

dotenv.config({ path: path.resolve(__dirname, '../../.env') });

module.exports = {
  port: Number(process.env.PORT) || 4000,
  nodeEnv: process.env.NODE_ENV || 'development',
  mongoUri: process.env.MONGODB_URI || 'mongodb://127.0.0.1:27017/servicehub',
  jwtSecret: process.env.JWT_SECRET || 'servicehub_dev_secret_key_change_in_production_2026',
  jwtExpiresIn: process.env.JWT_EXPIRES_IN || '7d',
  clientWebUrl: process.env.CLIENT_WEB_URL || 'http://localhost:5173',
  clientMobileUrl: process.env.CLIENT_MOBILE_URL || 'exp://localhost:8081',
  expoAccessToken: process.env.EXPO_ACCESS_TOKEN || '',
};
