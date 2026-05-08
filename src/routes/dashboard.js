'use strict';

const express         = require('express');
const router          = express.Router();
const { db, CAT_COLORS } = require('../data/seed');
const { requireAuth } = require('../middleware/auth');

router.use(requireAuth);

// ── GET /api/dashboard/summary ────────────────────────────────────────────
router.get('/summary', (req, res) => {
  const txns = db.transactions;

  // Monthly spend (current calendar month, debits only)
  const now   = new Date();
  const month = now.getMonth();
  const year  = now.getFullYear();

  const thisMonthDebits = txns.filter(t => {
    const d = new Date(t.date);
    return d.getMonth() === month && d.getFullYear() === year && t.amount < 0;
  });

  const monthlySpend = +Math.abs(
    thisMonthDebits.reduce((sum, t) => sum + t.amount, 0)
  ).toFixed(2);

  // Total balance (mock: fixed amount for realism)
  const totalBalance = +(12480.50 + (Math.random() * 200 - 100)).toFixed(2);

  // Budget limit (user setting or default)
  const budgetLimit = req.user.plan === 'premium' ? 4000 : 3000;

  // Category breakdown (all-time debits)
  const debitsByCategory = {};
  txns.filter(t => t.amount < 0).forEach(t => {
    debitsByCategory[t.category] = (debitsByCategory[t.category] || 0) + Math.abs(t.amount);
  });

  const categoryBreakdown = Object.entries(debitsByCategory)
    .map(([category, amount]) => ({
      category,
      amount:  +amount.toFixed(2),
      color:   CAT_COLORS[category] || '#888780',
    }))
    .sort((a, b) => b.amount - a.amount);

  // Recent transactions (last 3)
  const recentTransactions = txns.slice(0, 3);

  return res.status(200).json({
    totalBalance,
    monthlySpend,
    budgetLimit,
    budgetRemaining: +Math.max(0, budgetLimit - monthlySpend).toFixed(2),
    categoryBreakdown,
    recentTransactions,
    currency:  req.user.currency,
    updatedAt: new Date().toISOString(),
  });
});

module.exports = router;
