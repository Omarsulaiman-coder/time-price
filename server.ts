import fs from 'node:fs';
import http from 'node:http';
import path from 'node:path';
import express from 'express';
import { createServer as createViteServer } from 'vite';

const isProduction = process.env['NODE_ENV'] === 'production';

const app = express();
app.disable('x-powered-by');

app.get('/api/health', (_req, res) => {
  res.json({ status: 'ok', service: 'KeepMoving' });
});

async function startServer() {
  const httpServer = http.createServer(app);

  if (!isProduction) {
    const hmrDisabled = process.env['DISABLE_HMR'] === 'true';
    const vite = await createViteServer({
      server: {
        middlewareMode: true,
        allowedHosts: true,
        ws: { server: httpServer },
        hmr: hmrDisabled ? false : { server: httpServer },
      },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(process.cwd(), 'dist');
    app.use(express.static(distDir));
    app.get('*', (_req, res) => {
      const indexFile = path.join(distDir, 'index.html');
      if (fs.existsSync(indexFile)) {
        res.sendFile(indexFile);
      } else {
        res.status(404).send('Build output not found.');
      }
    });
  }

  const port = Number(process.env['PORT'] || 3000);
  httpServer.listen(port, '0.0.0.0', () => {
    console.log(`KeepMoving server listening on http://0.0.0.0:${port}`);
  });
}

startServer();
