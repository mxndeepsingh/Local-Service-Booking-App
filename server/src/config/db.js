const mongoose = require('mongoose');
const env = require('./env');

const LOCAL_FALLBACK_URI = 'mongodb://127.0.0.1:27017/servicehub';

const connectDB = async () => {
  try {
    const conn = await mongoose.connect(env.mongoUri, {
      serverSelectionTimeoutMS: 8000,
    });
    console.log(`[MongoDB] Connected: ${conn.connection.host}/${conn.connection.name}`);
    return conn;
  } catch (error) {
    console.error('[MongoDB] Primary connection failed:', error.message);

    if (env.nodeEnv !== 'production' && env.mongoUri !== LOCAL_FALLBACK_URI) {
      try {
        console.warn(`[MongoDB] Falling back to local MongoDB (${LOCAL_FALLBACK_URI})...`);
        const fallbackConn = await mongoose.connect(LOCAL_FALLBACK_URI, {
          serverSelectionTimeoutMS: 5000,
        });
        console.log(
          `[MongoDB] Connected (local fallback): ${fallbackConn.connection.host}/${fallbackConn.connection.name}`
        );
        return fallbackConn;
      } catch (fallbackErr) {
        console.error('[MongoDB] Local fallback also failed:', fallbackErr.message);
      }
    }

    process.exit(1);
  }
};

module.exports = connectDB;
