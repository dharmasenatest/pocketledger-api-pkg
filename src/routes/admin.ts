import { Router, Request, Response } from 'express';
import { body, validationResult } from 'express-validator';
import { simConfig, seedTransactions, transactions } from '../data/store';

const router = Router();

// ── GET /admin/sim — read current simulation config ───────────────────────────
router.get('/sim', (_req: Request, res: Response): void => {
  res.status(200).json(simConfig);
});

// ── PATCH /admin/sim — update simulation config ───────────────────────────────
//
// Candidates use this to simulate:
//   - Slow networks:       { "delayMs": 3000 }
//   - Random failures:     { "failureRate": 0.3, "failStatusCode": 503 }
//   - Network unavailable: { "failureRate": 1.0, "failStatusCode": 503 }
//   - Reset to normal:     { "delayMs": 0, "failureRate": 0 }
//
router.patch(
  '/sim',
  body('delayMs').optional().isInt({ min: 0, max: 30000 }),
  body('failureRate').optional().isFloat({ min: 0, max: 1 }),
  body('failStatusCode').optional().isInt({ min: 400, max: 599 }),
  (req: Request, res: Response): void => {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      res.status(422).json({ error: 'Validation failed.', details: errors.array() });
      return;
    }

    const { delayMs, failureRate, failStatusCode } = req.body as {
      delayMs?: number;
      failureRate?: number;
      failStatusCode?: number;
    };

    if (delayMs       !== undefined) simConfig.delayMs       = delayMs;
    if (failureRate   !== undefined) simConfig.failureRate   = failureRate;
    if (failStatusCode!== undefined) simConfig.failStatusCode= failStatusCode;

    console.log('Sim config updated:', simConfig);
    res.status(200).json({ message: 'Simulation config updated.', config: simConfig });
  },
);

// ── POST /admin/reset — reseed transactions and clear tokens ──────────────────
router.post('/reset', (_req: Request, res: Response): void => {
  seedTransactions();
  // Reset sim config
  simConfig.delayMs     = 0;
  simConfig.failureRate = 0;
  simConfig.failStatusCode = 500;
  res.status(200).json({
    message: 'Data reset. Transactions reseeded.',
    count: transactions.length,
  });
});

// ── GET /admin/stats — useful for candidates verifying their pagination ────────
router.get('/stats', (_req: Request, res: Response): void => {
  const byCategory = transactions.reduce<Record<string, number>>((acc, t) => {
    acc[t.category] = (acc[t.category] ?? 0) + 1;
    return acc;
  }, {});

  res.status(200).json({
    totalTransactions: transactions.length,
    byCategory,
    byStatus: {
      settled: transactions.filter(t => t.status === 'settled').length,
      pending: transactions.filter(t => t.status === 'pending').length,
      failed:  transactions.filter(t => t.status === 'failed').length,
    },
    byType: {
      debit:  transactions.filter(t => t.amount < 0).length,
      credit: transactions.filter(t => t.amount > 0).length,
    },
  });
});

export default router;
