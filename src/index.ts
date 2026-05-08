import express, { Request, Response, NextFunction } from 'express';
import cors from 'cors';
import swaggerUi from 'swagger-ui-express';
import path from 'path';
import fs from 'fs';

import { requestLogger } from './middleware';
import authRoutes        from './routes/auth';
import transactionsRoutes from './routes/transactions';
import dashboardRoutes   from './routes/dashboard';
import usersRoutes       from './routes/users';
import adminRoutes       from './routes/admin';

const app = express();
const PORT = parseInt(process.env.PORT ?? '3000', 10);

// ─── Global middleware ────────────────────────────────────────────────────────

app.use(cors({
  origin: '*',
  methods: ['GET', 'POST', 'PATCH', 'DELETE', 'OPTIONS'],
  allowedHeaders: ['Content-Type', 'Authorization'],
}));

app.use(express.json());
app.use(requestLogger);

// ─── Swagger UI ───────────────────────────────────────────────────────────────

const oasPath = path.join(__dirname, '..', 'docs', 'openapi.json');
if (fs.existsSync(oasPath)) {
  const oasDoc = JSON.parse(fs.readFileSync(oasPath, 'utf8')) as object;
  app.use('/docs', swaggerUi.serve, swaggerUi.setup(oasDoc));
  console.log(`Swagger UI: http://localhost:${PORT}/docs`);
}

// ─── Health check ─────────────────────────────────────────────────────────────

app.get('/health', (_req: Request, res: Response) => {
  res.status(200).json({
    status: 'ok',
    service: 'PocketLedger API',
    version: '1.0.0',
    timestamp: new Date().toISOString(),
  });
});

// ─── Routes ───────────────────────────────────────────────────────────────────

app.use('/api/auth',         authRoutes);
app.use('/api/transactions', transactionsRoutes);
app.use('/api/dashboard',    dashboardRoutes);
app.use('/api/users',        usersRoutes);
app.use('/api/admin',        adminRoutes);

// ─── 404 handler ─────────────────────────────────────────────────────────────

app.use((_req: Request, res: Response) => {
  res.status(404).json({ error: 'Endpoint not found.' });
});

// ─── Global error handler ─────────────────────────────────────────────────────

// eslint-disable-next-line @typescript-eslint/no-unused-vars
app.use((err: Error, _req: Request, res: Response, _next: NextFunction) => {
  console.error('Unhandled error:', err.message);
  res.status(500).json({ error: 'Internal server error.' });
});

// ─── Start ────────────────────────────────────────────────────────────────────

app.listen(PORT, () => {
  console.log('');
  console.log('  PocketLedger API');
  console.log(`  Running on http://localhost:${PORT}`);
  console.log(`  Swagger UI  http://localhost:${PORT}/docs`);
  console.log(`  Health      http://localhost:${PORT}/health`);
  console.log('');
  console.log('  Test credentials:');
  console.log('    candidate@pocketledger.dev  /  Assessment2024!');
  console.log('    senior@pocketledger.dev     /  Senior2024!');
  console.log('');
});

export default app;
