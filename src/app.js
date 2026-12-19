import express from 'express';
import path from 'node:path';
import tasksRouter from './routes/tasks.js';

const app = express();
const PUBLIC_DIR = path.resolve(process.cwd(), 'public');

app.disable('x-powered-by');

app.use((req, res, next) => {
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.setHeader('X-Frame-Options', 'DENY');
  res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin');
  next();
});

app.use(express.json({ limit: '64kb' }));

app.get('/api/health', (_req, res) => {
  res.json({
    status: 'ok',
    timestamp: new Date().toISOString(),
  });
});

app.use('/api/tasks', tasksRouter);

app.use('/api', (_req, res) => {
  res.status(404).json({ error: 'Endpoint API tidak ditemukan.' });
});

app.use(express.static(PUBLIC_DIR));

app.use((req, res, next) => {
  if (req.method === 'GET' && !req.path.startsWith('/api')) {
    return res.sendFile(path.join(PUBLIC_DIR, 'index.html'));
  }
  return next();
});

app.use((err, _req, res, _next) => {
  if (err?.type === 'entity.parse.failed') {
    return res.status(400).json({ error: 'Format JSON tidak valid.' });
  }

  if (err?.type === 'entity.too.large') {
    return res.status(413).json({ error: 'Ukuran request melebihi batas (64KB).' });
  }

  console.error('[server error]', err);
  return res.status(500).json({ error: 'Terjadi kesalahan pada server.' });
});

export default app;
