import { v4 as uuidv4 } from 'uuid';
import {
  Transaction,
  TransactionCategory,
  TransactionStatus,
  UserProfile,
  SimConfig,
} from '../types';

// ─── Simulation config (mutable at runtime via /admin/sim) ───────────────────
export const simConfig: SimConfig = {
  delayMs: 0,
  failureRate: 0,
  failStatusCode: 500,
};

// ─── Test users ──────────────────────────────────────────────────────────────
export interface StoredUser {
  profile: UserProfile;
  password: string;
}

export const users: Map<string, StoredUser> = new Map([
  [
    'candidate@pocketledger.dev',
    {
      password: 'Assessment2024!',
      profile: {
        userId: 'usr_001',
        fullName: 'Alex Johnson',
        email: 'candidate@pocketledger.dev',
        phone: '+1 555 000 1234',
        avatarUrl: undefined,
        plan: 'premium',
        currency: 'USD',
        locale: 'en-US',
        theme: 'system',
        biometricEnabled: false,
        createdAt: '2024-01-15T08:00:00.000Z',
      },
    },
  ],
  [
    'senior@pocketledger.dev',
    {
      password: 'Senior2024!',
      profile: {
        userId: 'usr_002',
        fullName: 'Jordan Lee',
        email: 'senior@pocketledger.dev',
        phone: '+1 555 000 5678',
        avatarUrl: undefined,
        plan: 'premium',
        currency: 'USD',
        locale: 'en-US',
        theme: 'dark',
        biometricEnabled: true,
        createdAt: '2024-02-01T08:00:00.000Z',
      },
    },
  ],
]);

// ─── Refresh token store ──────────────────────────────────────────────────────
export const refreshTokens: Set<string> = new Set();

// ─── Transaction store ────────────────────────────────────────────────────────
export let transactions: Transaction[] = [];

// ─── Seed data ────────────────────────────────────────────────────────────────

const merchants: Record<TransactionCategory, string[]> = {
  Food: [
    'Starbucks', 'Whole Foods', 'Chipotle', 'McDonalds', 'Trader Joes',
    'Subway', 'Panera Bread', 'Dominos', 'Five Guys', 'Sweetgreen',
    'Chick-fil-A', 'Olive Garden', 'Shake Shack', 'In-N-Out Burger', 'Panda Express',
  ],
  Transport: [
    'Uber', 'Lyft', 'Shell Gas', 'BP Gas', 'Metro Transit',
    'Amtrak', 'Delta Airlines', 'United Airlines', 'EasyPark', 'Zipcar',
  ],
  Housing: [
    'City Apartments LLC', 'HomeGoods', 'IKEA', 'The Home Depot', 'Lowes',
    'Comcast Internet', 'National Grid', 'City Water Dept', 'Renters Insurance Co', 'Wayfair',
  ],
  Health: [
    'CVS Pharmacy', 'Walgreens', 'Planet Fitness', 'Equinox', 'Dr. Sarah Mitchell',
    'City Dental', 'Eye Care Associates', 'Urgent Care Center', 'Thrive Market', 'Headspace',
  ],
  Income: [
    'Acme Corp Payroll', 'Freelance Payment', 'Dividend Reinvestment', 'Tax Refund IRS',
    'Venmo Transfer', 'Zelle Payment', 'Bank Interest', 'Bonus Payment',
  ],
  Other: [
    'Netflix', 'Spotify', 'Amazon', 'Apple Store', 'Google Play',
    'Barnes & Noble', 'Steam', 'Hulu', 'Adobe Creative Cloud', 'Notion',
  ],
};

const categoryColors: Record<TransactionCategory, string> = {
  Food:      '#2E86AB',
  Transport: '#BA7517',
  Housing:   '#1D9E75',
  Health:    '#D85A30',
  Income:    '#1A6B3C',
  Other:     '#534AB7',
};

const paymentMethods = [
  'Visa ••4521', 'Mastercard ••8834', 'Amex ••3901',
  'Debit ••2244', 'Apple Pay', 'Google Pay',
];

const statuses: TransactionStatus[] = ['settled', 'settled', 'settled', 'settled', 'pending', 'failed'];

const notes = [
  'Weekly grocery run', 'Business lunch', 'Monthly subscription',
  'Annual renewal', 'Emergency expense', 'Team outing', null, null, null,
];

function randomBetween(min: number, max: number): number {
  return Math.random() * (max - min) + min;
}

function randomItem<T>(arr: T[]): T {
  return arr[Math.floor(Math.random() * arr.length)];
}

function generateAmount(category: TransactionCategory): number {
  if (category === 'Income') {
    // credits: positive
    const amounts = [3200, 3450, 1800, 500, 150, 2600];
    return +randomItem(amounts).toFixed(2);
  }
  // debits: negative, category-appropriate ranges
  const ranges: Record<string, [number, number]> = {
    Food:      [3.50, 95.00],
    Transport: [8.00, 180.00],
    Housing:   [45.00, 1650.00],
    Health:    [12.00, 280.00],
    Other:     [5.99, 199.99],
  };
  const [min, max] = ranges[category] ?? [5, 100];
  return -(+randomBetween(min, max).toFixed(2));
}

function generateDate(daysAgo: number): string {
  const d = new Date();
  d.setDate(d.getDate() - daysAgo);
  // randomise the time portion
  d.setHours(
    Math.floor(randomBetween(7, 22)),
    Math.floor(randomBetween(0, 59)),
    Math.floor(randomBetween(0, 59)),
    0,
  );
  return d.toISOString();
}

export function seedTransactions(count = 160): void {
  const categories = Object.keys(merchants) as TransactionCategory[];
  const generated: Transaction[] = [];

  for (let i = 0; i < count; i++) {
    const daysAgo = Math.floor(randomBetween(0, 90));
    const category = randomItem(categories);
    const merchant = randomItem(merchants[category]);
    const amount = generateAmount(category);
    const id = `txn_${String(i + 1).padStart(4, '0')}`;

    generated.push({
      id,
      merchant,
      amount,
      currency: 'USD',
      category,
      date: generateDate(daysAgo),
      reviewed: Math.random() > 0.4,
      status: randomItem(statuses),
      paymentMethod: randomItem(paymentMethods),
      reference: `REF-${uuidv4().slice(0, 8).toUpperCase()}`,
      description: randomItem(notes),
    });
  }

  // Sort newest-first — this is the canonical order
  generated.sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime());
  transactions = generated;
  console.log(`Seeded ${transactions.length} transactions.`);
}

// ─── Cursor helpers ───────────────────────────────────────────────────────────

/**
 * Encode a transaction index into an opaque cursor string.
 * Candidates should treat this as opaque — they must not parse it.
 */
export function encodeCursor(index: number): string {
  return Buffer.from(String(index)).toString('base64');
}

export function decodeCursor(cursor: string): number {
  try {
    const val = parseInt(Buffer.from(cursor, 'base64').toString('utf8'), 10);
    return isNaN(val) ? 0 : val;
  } catch {
    return 0;
  }
}

// Run seed immediately when the module loads
seedTransactions();
