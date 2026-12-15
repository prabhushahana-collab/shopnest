
import 'dotenv/config';
import fs from 'node:fs';
import path from 'node:path';
import express from 'express';

import { connectDatabase } from './backend/config/db.ts';
import { store } from './backend/repositories/store.ts';

import authRoutes from './backend/routes/authRoutes.ts';
import productRoutes from './backend/routes/productRoutes.ts';
import cartRoutes from './backend/routes/cartRoutes.ts';
import orderRoutes from './backend/routes/orderRoutes.ts';
import adminRoutes from './backend/routes/adminRoutes.ts';

import { errorHandler } from './backend/middleware/errorHandler.ts';

async function startServer(): Promise<void> {
  // Connect database
  const mode = await connectDatabase();
  await store.initAndSeed();

  const app = express();

  app.set('trust proxy', 1);
  app.use(express.json({ limit: '1mb' }));

  // CORS configuration
  const allowedOrigin = process.env.CORS_ORIGIN?.trim();

  if (allowedOrigin) {
    app.use('/api', (req, res, next) => {
      if (req.headers.origin === allowedOrigin) {
        res.setHeader('Access-Control-Allow-Origin', allowedOrigin);
        res.setHeader('Vary', 'Origin');
        res.setHeader(
          'Access-Control-Allow-Methods',
          'GET,POST,PUT,DELETE,OPTIONS'
        );
        res.setHeader(
          'Access-Control-Allow-Headers',
          'Content-Type,Authorization'
        );
      }

      if (req.method === 'OPTIONS') {
        res.sendStatus(204);
        return;
      }

      next();
    });
  }

  // Health check
  app.get('/api/health', (_req, res) => {
    res.json({
      status: 'ok',
      database: mode
    });
  });

  // API routes
  app.use('/api/auth', authRoutes);
  app.use('/api/products', productRoutes);
  app.use('/api/cart', cartRoutes);
  app.use('/api/orders', orderRoutes);
  app.use('/api/admin', adminRoutes);

  // API 404
  app.use('/api', (_req, res) => {
    res.status(404).json({
      message: 'API endpoint not found.'
    });
  });

  // Error handler
  app.use(errorHandler);

  // Frontend configuration
  const distDir = path.resolve(process.cwd(), 'dist');
  const indexFile = path.join(distDir, 'index.html');

  if (fs.existsSync(indexFile)) {
    console.log('[ShopNest] Frontend found:', indexFile);

    app.use(express.static(distDir));

    // React Router support
    app.get('*', (_req, res) => {
      res.sendFile(indexFile);
    });

  } else if (process.env.NODE_ENV !== 'production') {
    console.log('[ShopNest] Starting Vite development server');

    const { createServer: createViteServer } = await import('vite');

    const vite = await createViteServer({
      server: {
        middlewareMode: true
      },
      appType: 'spa'
    });

    app.use(vite.middlewares);

  } else {
    console.error('[ShopNest] ERROR: dist/index.html not found');

    app.get('/', (_req, res) => {
      res.status(500).send(
        'ShopNest frontend build is missing. Check Render build settings.'
      );
    });
  }

  // Start server
  const port = Number(process.env.PORT) || 3000;

  app.listen(port, '0.0.0.0', () => {
    console.log(
      `[ShopNest] Server running on port ${port} (${mode} DB)`
    );
  });
}

startServer().catch((error) => {
  console.error('[ShopNest] Server startup failed:', error);
  process.exit(1);
});

