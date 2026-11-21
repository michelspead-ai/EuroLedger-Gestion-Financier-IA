import 'dotenv/config';
import http from 'node:http';
import path from 'node:path';
import express from 'express';
import { createApiExpressApp } from './server/apiApp.ts';

const PORT = Number(process.env.PORT || 3000);
const APP_MODE = process.env.APP_MODE === 'production' ? 'production' : 'demo';

function isRemotePreviewHmrDisabled(env: NodeJS.ProcessEnv = process.env): boolean {
  if (env.DISABLE_HMR === 'true') return true;
  if (env.DISABLE_HMR === 'false') return false;
  const appUrl = (env.APP_URL || '').toLowerCase();
  return Boolean(env.K_SERVICE) || appUrl.includes('.run.app');
}

async function startServer() {
  const app = createApiExpressApp();
  const httpServer = http.createServer(app);

  if (process.env.NODE_ENV !== 'production') {
    const disableHmr = isRemotePreviewHmrDisabled();
    const { createServer } = await import('vite');
    const vite = await createServer({
      server: disableHmr
        ? { middlewareMode: true, hmr: false, ws: false, watch: null }
        : { middlewareMode: true, ws: { server: httpServer } },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(process.cwd(), 'dist');
    app.use(express.static(distDir));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distDir, 'index.html'));
    });
  }

  httpServer.listen(PORT, '0.0.0.0', () => {
    console.log(`EuroLedger server running on http://0.0.0.0:${PORT} [APP_MODE=${APP_MODE}]`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start EuroLedger server:', err);
  process.exit(1);
});
