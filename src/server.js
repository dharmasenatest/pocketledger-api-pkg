'use strict';

const express    = require('express');
const cors       = require('cors');
const helmet     = require('helmet');
const morgan     = require('morgan');
const swaggerUi  = require('swagger-ui-express');
const swaggerDoc = require('./swagger');

const authRouter    = require('./routes/auth');
const txRouter      = require('./routes/transactions');
const dashRouter    = require('./routes/dashboard');
const profileRouter = require('./routes/profile');
const { simulateNetwork } = require('./middleware/network');

const app  = express();
const PORT = process.env.PORT || 3000;

// ── Core middleware ──────────────────────────────────────────────────────────
app.use(helmet({ contentSecurityPolicy: false }));
app.use(cors());
app.use(express.json());
app.use(morgan('dev'));

// ── Network simulation (delay + random failures) ─────────────────────────────
app.use('/api', simulateNetwork);

// ── API routes ───────────────────────────────────────────────────────────────
app.use('/api/auth',         authRouter);
app.use('/api/transactions', txRouter);
app.use('/api/dashboard',    dashRouter);
app.use('/api/users',        profileRouter);

// ── Swagger docs ─────────────────────────────────────────────────────────────
app.use('/api-docs', swaggerUi.serve, swaggerUi.setup(swaggerDoc, {
  customSiteTitle: 'PocketLedger API',
  customCss: '.swagger-ui .topbar { background-color: #1B3A5C; }',
}));

// ── Health check ─────────────────────────────────────────────────────────────
app.get('/health', (_req, res) => res.json({
  status: 'ok',
  service: 'PocketLedger Assessment API',
  version: '1.0.0',
  timestamp: new Date().toISOString(),
}));

// ── Root ─────────────────────────────────────────────────────────────────────
app.get('/', (_req, res) => res.json({
  name: 'PocketLedger Assessment API',
  version: '1.0.0',
  docs: '/api-docs',
  health: '/health',
  endpoints: {
    auth:         ['POST /api/auth/login', 'POST /api/auth/refresh', 'POST /api/auth/logout'],
    transactions: ['GET /api/transactions', 'PATCH /api/transactions/:id', 'DELETE /api/transactions/:id'],
    dashboard:    ['GET /api/dashboard/summary'],
    profile:      ['PATCH /api/users/me'],
  },
}));

// ── 404 ──────────────────────────────────────────────────────────────────────
app.use((_req, res) => res.status(404).json({ error: 'Route not found' }));

// ── Global error handler ──────────────────────────────────────────────────────
app.use((err, _req, res, _next) => {
  console.error(err);
  res.status(err.status || 500).json({ error: err.message || 'Internal server error' });
});

app.listen(PORT, () => {
  console.log(`\n  PocketLedger API running on http://localhost:${PORT}`);
  console.log(`  Swagger docs:  http://localhost:${PORT}/api-docs`);
  console.log(`  Health check:  http://localhost:${PORT}/health\n`);
});

module.exports = app;
