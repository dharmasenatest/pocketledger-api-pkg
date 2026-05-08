import { Router, Request, Response } from 'express';
import { transactions } from '../data/store';
import { requireAuth, simulate } from '../middleware';
import { CategoryTotal, TransactionCategory } from '../types';

const router = Router();

const categoryColors: Record<TransactionCategory, string> = {
  Food:      '#2E86AB',
  Transport: '#BA7517',
  Housing:   '#1D9E75',
  Health:    '#D85A30',
  Income:    '#1A6B3C',
  Other:     '#534AB7',
};

// ── GET /dashboard/summary ────────────────────────────────────────────────────
router.get('/summary', requireAuth, simulate, (_req: Request, res: Response): void => {
  const now      = new Date();
  const monthStart = new Date(now.getFullYear(), now.getMonth(), 1);

  // Current-month debits
  const monthlyTxns = transactions.filter(
    t => new Date(t.date) >= monthStart && t.amount < 0,
  );

  const monthlySpend = Math.abs(
    monthlyTxns.reduce((sum, t) => sum + t.amount, 0),
  );

  // Category breakdown (all time, debits only, top 5)
  const catMap = new Map<TransactionCategory, number>();
  transactions
    .filter(t => t.amount < 0)
    .forEach(t => {
      catMap.set(t.category, (catMap.get(t.category) ?? 0) + Math.abs(t.amount));
    });

  const categoryBreakdown: CategoryTotal[] = Array.from(catMap.entries())
    .map(([category, amount]) => ({
      category,
      amount: +amount.toFixed(2),
      color: categoryColors[category],
    }))
    .sort((a, b) => b.amount - a.amount)
    .slice(0, 5);

  // Recent transactions (last 3, newest first)
  const recentTransactions = transactions.slice(0, 3);

  res.status(200).json({
    totalBalance:        12_480.50,   // static mock balance
    monthlySpend:        +monthlySpend.toFixed(2),
    budgetLimit:         3_000.00,
    categoryBreakdown,
    recentTransactions,
  });
});

export default router;
