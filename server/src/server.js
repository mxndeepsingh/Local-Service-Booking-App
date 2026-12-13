const http = require('http');
const app = require('./app');
const connectDB = require('./config/db');
const env = require('./config/env');
const { initSocket } = require('./sockets/socketManager');

const startServer = async () => {
  await connectDB();

  const server = http.createServer(app);
  initSocket(server);

  server.on('error', (err) => {
    if (err.code === 'EADDRINUSE') {
      console.error(
        `[ServiceHub] Port ${env.port} is already in use (on macOS, AirPlay Receiver uses port 5000). Update PORT in server/.env.`
      );
    } else {
      console.error('[ServiceHub] Server error:', err);
    }
    process.exit(1);
  });

  server.listen(env.port, '0.0.0.0', () => {
    console.log(`[ServiceHub] Server running on http://localhost:${env.port} (${env.nodeEnv})`);
  });
};

startServer();
