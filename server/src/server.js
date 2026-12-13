import app from './app.js';
import config from './config/index.js';
import { connectDB, disconnectDB } from './config/db.js';

const startServer = async () => {
  // Connect to MongoDB without crashing if unavailable
  try {
    await connectDB();
  } catch (error) {
    console.warn('[Server] MongoDB initialization warning:', error.message);
  }

  const server = app.listen(config.port, () => {
    console.log(`===============================================`);
    console.log(`🚀 TripNest AI Server running on port ${config.port}`);
    console.log(`📡 Environment: ${config.nodeEnv}`);
    console.log(`🌐 Client Origin: ${config.clientOrigin}`);
    console.log(`🤖 AI Provider: ${config.isDemoMode ? 'Local Fallback Generator' : 'Google Gemini (' + config.geminiModel + ')'}`);
    console.log(`🏥 Health Check: http://localhost:${config.port}/api/v1/health`);
    console.log(`===============================================`);
  });

  // Graceful shutdown handling
  const handleShutdown = async (signal) => {
    console.log(`\n[Server] Received ${signal}. Starting graceful shutdown...`);
    
    server.close(async () => {
      console.log('[Server] HTTP server closed.');
      try {
        await disconnectDB();
      } catch (err) {
        console.error('[Server] Error disconnecting from DB:', err.message);
      }
      console.log('[Server] Process terminated cleanly.');
      process.exit(0);
    });

    // Force exit if close takes too long
    setTimeout(() => {
      console.error('[Server] Forcing shutdown after timeout.');
      process.exit(1);
    }, 10000);
  };

  process.on('SIGTERM', () => handleShutdown('SIGTERM'));
  process.on('SIGINT', () => handleShutdown('SIGINT'));
};

startServer();
