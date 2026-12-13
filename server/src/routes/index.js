import { Router } from 'express';
import authRoutes from './auth.routes.js';
import placesRoutes from './places.routes.js';
import aiRoutes from './ai.routes.js';
import tripsRoutes from './trips.routes.js';
import savedPlacesRoutes from './savedPlaces.routes.js';
import destinationRoutes from './destinationRoutes.js';
import { isDatabaseConnected } from '../config/db.js';
import config from '../config/index.js';

const apiRouter = Router();

// Health Check
apiRouter.get('/health', (req, res) => {
  res.status(200).json({
    status: 'ok',
    timestamp: new Date().toISOString(),
    uptimeSeconds: Math.floor(process.uptime()),
    database: {
      connected: isDatabaseConnected(),
      mode: isDatabaseConnected() ? 'mongodb' : 'in-memory-demo'
    },
    ai: {
      provider: config.isDemoMode ? 'demo-generator' : 'gemini',
      model: config.geminiModel,
      isDemoMode: config.isDemoMode
    },
    version: '1.0.0'
  });
});

apiRouter.use('/auth', authRoutes);
apiRouter.use('/places', placesRoutes);
apiRouter.use('/ai', aiRoutes);
apiRouter.use('/trips', tripsRoutes);
apiRouter.use('/saved-places', savedPlacesRoutes);
apiRouter.use('/destinations', destinationRoutes);

export default apiRouter;
