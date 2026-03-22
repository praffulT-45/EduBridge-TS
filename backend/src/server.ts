import express from 'express';
import cors from 'cors';

import { PORT } from './config';
import { connectDB, ensureIndexes } from './db';
import { startScheduler } from './scheduler';
import { globalErrorHandler } from './middleware/errorHandler';

import pageFetchRouter from './routes/pageFetch';
import actionViewRouter from './routes/actionView';
import userStateRouter from './routes/userState';

const app = express();
app.use(cors());
app.use(express.json());

// ─── Health ──────────────────────────────────────────────────────────────────
app.get('/api', (_req, res) => {
  res.json({ status: 'ok', app: 'EduBridge API', version: '5.0.0', stack: 'TypeScript/Express.js' });
});

// ─── Consolidated 3-endpoint API ─────────────────────────────────────────────
app.use('/api', pageFetchRouter);
app.use('/api', actionViewRouter);
app.use('/api', userStateRouter);

// ─── Global error handler (must be after routes) ─────────────────────────────
app.use(globalErrorHandler);

async function start() {
  await connectDB();
  await ensureIndexes();
  app.listen(PORT, '0.0.0.0', () => {
    console.log(`EduBridge API (TypeScript/Express.js) running on http://0.0.0.0:${PORT}`);
    startScheduler();
  });
}

start().catch(console.error);
