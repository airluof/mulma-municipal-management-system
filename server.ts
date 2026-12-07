import 'dotenv/config';
import express from 'express';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { createApiRouter } from './server/routes/api.ts';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

async function startServer(): Promise<void> {
  const app = express();
  const parsedPort = Number.parseInt(process.env.PORT ?? '3000', 10);
  const port = Number.isFinite(parsedPort) && parsedPort > 0 ? parsedPort : 3000;
  const distDir = path.resolve(__dirname, 'dist');
  const isProd = process.env.NODE_ENV === 'production' || (fs.existsSync(distDir) && process.env.npm_lifecycle_event === 'start');

  app.disable('x-powered-by');
  app.use(express.json({ limit: '256kb' }));

  // Базовые заголовки безопасности (без X-Frame-Options для совместимости с iframe-предпросмотром)
  app.use((req, res, next) => {
    res.setHeader('X-Content-Type-Options', 'nosniff');
    res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin');

    const allowedOrigin = process.env.ALLOWED_ORIGIN?.trim();
    if (allowedOrigin && req.headers.origin === allowedOrigin) {
      res.setHeader('Access-Control-Allow-Origin', allowedOrigin);
      res.setHeader('Vary', 'Origin');
      res.setHeader('Access-Control-Allow-Methods', 'GET,POST,PUT,PATCH,DELETE,OPTIONS');
      res.setHeader(
        'Access-Control-Allow-Headers',
        'Content-Type, X-Requested-With, X-Demo-Actor-Name, X-Demo-Actor-Role'
      );
      if (req.method === 'OPTIONS') {
        res.status(204).end();
        return;
      }
    }
    next();
  });

  // The current REST API trusts demo-role headers and uses in-memory data.
  // Keep it unavailable in production until Supabase Auth and server-side authorization are implemented.
  const demoApiEnabled = !isProd && process.env.ENABLE_DEMO_API === 'true';
  app.use(
    '/api',
    (req, res, next) => {
      if (req.path === '/health' || demoApiEnabled) {
        next();
        return;
      }
      res.status(404).json({
        error: 'Демонстрационный API отключён. Для production требуется подключение Supabase Auth и серверной авторизации.',
      });
    },
    createApiRouter()
  );

  if (!isProd) {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    if (!fs.existsSync(path.join(distDir, 'index.html'))) {
      console.error('Production-сборка dist/index.html не найдена. Выполните npm run build.');
      process.exit(1);
    }
    app.use(express.static(distDir, { maxAge: '1h' }));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distDir, 'index.html'));
    });
  }

  app.listen(port, '0.0.0.0', () => {
    console.log(
      `[mulma-is] Сервер запущен на http://0.0.0.0:${port} (режим: ${isProd ? 'production' : 'development'})`
    );
  });
}

startServer().catch((err) => {
  console.error('[mulma-is] Ошибка запуска сервера:', err);
  process.exit(1);
});
