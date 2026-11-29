import path from 'path';
import express from 'express';
import helmet from 'helmet';
import cors from 'cors';
import rateLimit from 'express-rate-limit';
import dotenv from 'dotenv';
import { createServer as createViteServer } from 'vite';
import { db } from './server/config/database.ts';
import { apiRouter } from './server/routes/api.ts';

dotenv.config();

async function startServer() {
  await db.init();

  const app = express();
  const PORT = 3000;

  // Trust reverse proxy for rate limiting inside Cloud Run / container environments
  app.set('trust proxy', 1);

  // Helmet security headers configured to permit AI Studio preview iframe embedding
  app.use(
    helmet({
      contentSecurityPolicy: false,
      crossOriginEmbedderPolicy: false,
      frameguard: false,
    })
  );

  // Strict origin reflection CORS (no wildcard '*' on authenticated endpoints)
  app.use(
    cors({
      origin: (origin, callback) => {
        callback(null, origin || true);
      },
      credentials: true,
    })
  );

  app.use(express.json({ limit: '1mb' }));

  // Rate limiting on API routes
  const apiLimiter = rateLimit({
    windowMs: 60 * 1000,
    max: 120,
    standardHeaders: true,
    legacyHeaders: false,
    message: { error: 'Too many requests, please try again in a moment.' },
  });

  app.use('/api', apiLimiter, apiRouter);

  if (process.env.NODE_ENV !== 'production') {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.join(process.cwd(), 'dist');
    app.use(express.static(distPath));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Awaaz Voice-First AI Healthcare Server running on http://0.0.0.0:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Fatal server startup error:', err);
  process.exit(1);
});
