import { getDatabaseStatus } from '../config/database.js';

export function getHealth(_req, res) {
  const db = getDatabaseStatus();
  res.status(db.readyState === 1 ? 200 : 503).json({
    success: db.readyState === 1,
    data: {
      service: 'Dysonway HMS API',
      status: db.readyState === 1 ? 'online' : 'database_disconnected',
      database: db,
      timestamp: new Date().toISOString(),
    },
  });
}
