import { Router, Request, Response } from 'express';
import { body, query, validationResult } from 'express-validator';
import { transactions, encodeCursor, decodeCursor } from '../data/store';
import { requireAuth, simulate } from '../middleware';
import { TransactionCategory, TransactionsQuery } from '../types';

const router = Router();

// ── GET /transactions ─────────────────────────────────────────────────────────
router.get(
  '/',
  requireAuth,
  simulate,
  query('limit').optional().isInt({ min: 1, max: 100 }),
  query('cursor').optional().isString(),
  query('q').optional().isString(),
  query('category').optional().isIn(['Food','Transport','Housing','Health','Income','Other']),
  query('type').optional().isIn(['debit','credit','all']),
  (req: Request, res: Response): void => {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      res.status(422).json({ error: 'Validation failed.', details: errors.array() });
      return;
    }

    const { cursor, limit: rawLimit, q, category, type } = req.query as TransactionsQuery;
    const limit = Math.min(parseInt(rawLimit ?? '20', 10), 100);

    // ── Filter ─────────────────────────────────────────────────────────────
    let filtered = [...transactions];

    if (q && q.trim()) {
      const term = q.trim().toLowerCase();
      filtered = filtered.filter(
        t =>
          t.merchant.toLowerCase().includes(term) ||
          (t.description ?? '').toLowerCase().includes(term) ||
          t.reference.toLowerCase().includes(term),
      );
    }

    if (category) {
      filtered = filtered.filter(t => t.category === (category as TransactionCategory));
    }

    if (type === 'debit') filtered = filtered.filter(t => t.amount < 0);
    if (type === 'credit') filtered = filtered.filter(t => t.amount > 0);

    // ── Cursor pagination ──────────────────────────────────────────────────
    const startIndex = cursor ? decodeCursor(cursor) : 0;
    const page = filtered.slice(startIndex, startIndex + limit);
    const nextIndex = startIndex + page.length;
    const hasMore = nextIndex < filtered.length;
    const nextCursor = hasMore ? encodeCursor(nextIndex) : null;

    res.status(200).json({
      data: page,
      nextCursor,
      hasMore,
      total: filtered.length,
    });
  },
);

// ── PATCH /transactions/:id ───────────────────────────────────────────────────
router.patch(
  '/:id',
  requireAuth,
  simulate,
  body('reviewed').optional().isBoolean(),
  body('description').optional().isString(),
  body('category').optional().isIn(['Food','Transport','Housing','Health','Income','Other']),
  (req: Request, res: Response): void => {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      res.status(422).json({ error: 'Validation failed.', details: errors.array() });
      return;
    }

    const { id } = req.params;
    const idx = transactions.findIndex(t => t.id === id);

    if (idx === -1) {
      res.status(404).json({ error: `Transaction ${id} not found.` });
      return;
    }

    const { reviewed, description, category } = req.body as {
      reviewed?: boolean;
      description?: string;
      category?: TransactionCategory;
    };

    if (reviewed !== undefined)    transactions[idx].reviewed    = reviewed;
    if (description !== undefined) transactions[idx].description = description;
    if (category !== undefined)    transactions[idx].category    = category;

    res.status(200).json(transactions[idx]);
  },
);

// ── DELETE /transactions/:id ──────────────────────────────────────────────────
router.delete(
  '/:id',
  requireAuth,
  simulate,
  (req: Request, res: Response): void => {
    const { id } = req.params;
    const idx = transactions.findIndex(t => t.id === id);

    if (idx === -1) {
      res.status(404).json({ error: `Transaction ${id} not found.` });
      return;
    }

    transactions.splice(idx, 1);
    res.status(204).send();
  },
);

export default router;
