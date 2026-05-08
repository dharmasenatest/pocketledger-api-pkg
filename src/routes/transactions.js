'use strict';

const express        = require('express');
const router         = express.Router();
const { db }         = require('../data/seed');
const { requireAuth } = require('../middleware/auth');

// All transaction routes require a valid access token
router.use(requireAuth);

// ── GET /api/transactions ──────────────────────────────────────────────────
// Query params:
//   cursor    - opaque cursor string (last transaction id from previous page)
//   limit     - page size (default 20, max 50)
//   q         - search term (matches merchant, reference, description)
//   category  - filter by category (Food|Transport|Housing|Health|Income|Other)
//   status    - filter by status (pending|settled|failed)
// ──────────────────────────────────────────────────────────────────────────
router.get('/', (req, res) => {
  const { cursor, q, category, status } = req.query;
  const limit = Math.min(parseInt(req.query.limit, 10) || 20, 50);

  // Start from user's transactions (all users share the same pool for simplicity)
  let items = [...db.transactions];

  // ── Filter: search ──────────────────────────────────────────────────────
  if (q && q.trim()) {
    const term = q.trim().toLowerCase();
    items = items.filter(t =>
      t.merchant.toLowerCase().includes(term) ||
      (t.description && t.description.toLowerCase().includes(term)) ||
      t.reference.toLowerCase().includes(term)
    );
  }

  // ── Filter: category ────────────────────────────────────────────────────
  if (category && category !== 'All') {
    items = items.filter(t => t.category === category);
  }

  // ── Filter: status ──────────────────────────────────────────────────────
  if (status) {
    items = items.filter(t => t.status === status);
  }

  // ── Cursor-based pagination ─────────────────────────────────────────────
  // Items are sorted newest-first. The cursor is the id of the LAST item
  // on the previous page; we start from the item AFTER it.
  let startIndex = 0;
  if (cursor) {
    const cursorIndex = items.findIndex(t => t.id === cursor);
    if (cursorIndex !== -1) {
      startIndex = cursorIndex + 1;
    }
  }

  const page       = items.slice(startIndex, startIndex + limit);
  const hasMore    = startIndex + limit < items.length;
  const nextCursor = hasMore ? page[page.length - 1].id : null;

  return res.status(200).json({
    data:       page,
    nextCursor,
    hasMore,
    meta: {
      total:      items.length,
      returned:   page.length,
      limit,
      cursor:     cursor || null,
    },
  });
});

// ── PATCH /api/transactions/:id ────────────────────────────────────────────
// Updatable fields: reviewed (boolean), description (string|null)
// ──────────────────────────────────────────────────────────────────────────
router.patch('/:id', (req, res) => {
  const txn = db.transactions.find(t => t.id === req.params.id);

  if (!txn) {
    return res.status(404).json({ error: `Transaction ${req.params.id} not found` });
  }

  const { reviewed, description } = req.body || {};

  if (reviewed !== undefined) {
    if (typeof reviewed !== 'boolean') {
      return res.status(400).json({ error: 'reviewed must be a boolean' });
    }
    txn.reviewed = reviewed;
  }

  if (description !== undefined) {
    if (description !== null && typeof description !== 'string') {
      return res.status(400).json({ error: 'description must be a string or null' });
    }
    txn.description = description;
  }

  return res.status(200).json(txn);
});

// ── DELETE /api/transactions/:id ───────────────────────────────────────────
router.delete('/:id', (req, res) => {
  const index = db.transactions.findIndex(t => t.id === req.params.id);

  if (index === -1) {
    return res.status(404).json({ error: `Transaction ${req.params.id} not found` });
  }

  db.transactions.splice(index, 1);
  return res.status(204).send();
});

module.exports = router;
