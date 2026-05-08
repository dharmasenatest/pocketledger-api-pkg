'use strict';

const { v4: uuidv4 } = require('uuid');

// ── Users ────────────────────────────────────────────────────────────────────
const USERS = [
  {
    userId:    'usr_alex_001',
    email:     'alex@pocketledger.dev',
    password:  'Test1234!',
    fullName:  'Alex Johnson',
    phone:     '+1-555-0101',
    avatarUrl: null,
    plan:      'premium',
    currency:  'USD',
    locale:    'en-US',
    theme:     'system',
    biometricEnabled: false,
  },
  {
    userId:    'usr_sam_002',
    email:     'sam@pocketledger.dev',
    password:  'Test1234!',
    fullName:  'Sam Rivera',
    phone:     '+1-555-0202',
    avatarUrl: null,
    plan:      'free',
    currency:  'GBP',
    locale:    'en-GB',
    theme:     'light',
    biometricEnabled: true,
  },
  {
    userId:    'usr_test_003',
    email:     'test@test.com',
    password:  'password123',
    fullName:  'Test User',
    phone:     null,
    avatarUrl: null,
    plan:      'free',
    currency:  'USD',
    locale:    'en-US',
    theme:     'system',
    biometricEnabled: false,
  },
];

// ── Transaction seed data ────────────────────────────────────────────────────
const CATEGORIES   = ['Food', 'Transport', 'Housing', 'Health', 'Income', 'Other'];
const CAT_COLORS   = { Food: '#2E86AB', Transport: '#BA7517', Housing: '#534AB7', Health: '#E24B4A', Income: '#1D9E75', Other: '#888780' };

const MERCHANTS = {
  Food:      ['Starbucks', 'Whole Foods', 'Chipotle', 'Trader Joes', 'McDonalds', 'Subway', 'Panera Bread', 'Sweetgreen', 'DoorDash', 'Uber Eats', 'Instacart', 'Costco', 'Kroger', 'Safeway'],
  Transport: ['Uber', 'Lyft', 'Shell Gas', 'BP Gas', 'Chevron', 'MTA Metro Card', 'Parking Authority', 'Delta Airlines', 'United Airlines', 'Enterprise Rent-A-Car', 'EZPass Toll'],
  Housing:   ['Landlord LLC', 'Con Edison', 'National Grid', 'Comcast Xfinity', 'Verizon Home', 'Home Depot', 'IKEA', 'Wayfair', 'Amazon Home', 'Airbnb', 'Marriott Hotels'],
  Health:    ['CVS Pharmacy', 'Walgreens', 'NYU Langone', 'One Medical', 'Peloton', 'Planet Fitness', 'Dental Associates', 'Optometrist Office', 'BetterHelp', 'Hims & Hers'],
  Income:    ['Acme Corp Payroll', 'Freelance Transfer', 'Venmo Transfer', 'Zelle Deposit', 'Tax Refund IRS', 'Interest Income Chase', 'Dividend Schwab'],
  Other:     ['Netflix', 'Spotify', 'Apple One', 'Amazon Prime', 'Hulu', 'Adobe CC', 'Google Play', 'GameStop', 'Barnes & Noble', 'Etsy', 'eBay Purchase'],
};

const STATUSES = ['settled', 'settled', 'settled', 'settled', 'pending', 'failed'];

function randomBetween(min, max) {
  return Math.random() * (max - min) + min;
}

function randomElement(arr) {
  return arr[Math.floor(Math.random() * arr.length)];
}

function generateAmount(category) {
  if (category === 'Income') return +randomBetween(500, 4500).toFixed(2);
  const ranges = {
    Food:      [3,   120],
    Transport: [8,   180],
    Housing:   [40, 2200],
    Health:    [15,  350],
    Other:     [5,   180],
  };
  const [min, max] = ranges[category] || [5, 100];
  return -Math.abs(+randomBetween(min, max).toFixed(2));
}

function generateDate(daysAgo) {
  const d = new Date();
  d.setDate(d.getDate() - daysAgo);
  d.setHours(Math.floor(randomBetween(7, 22)));
  d.setMinutes(Math.floor(randomBetween(0, 59)));
  d.setSeconds(0);
  d.setMilliseconds(0);
  return d.toISOString();
}

function generateTransactions(count = 160) {
  const txns = [];
  for (let i = 0; i < count; i++) {
    const category  = randomElement(CATEGORIES);
    const merchant  = randomElement(MERCHANTS[category]);
    const amount    = generateAmount(category);
    const daysAgo   = Math.floor(randomBetween(0, 120));
    const status    = randomElement(STATUSES);
    const reviewed  = Math.random() > 0.4;
    const hasNote   = Math.random() > 0.65;
    txns.push({
      id:            `txn_${String(i + 1).padStart(4, '0')}_${uuidv4().split('-')[0]}`,
      merchant,
      amount,
      currency:      'USD',
      category,
      date:          generateDate(daysAgo),
      reviewed,
      status,
      paymentMethod: randomElement(['Visa ••4521', 'Mastercard ••9832', 'Amex ••3401', 'Checking ••7711']),
      reference:     `REF${Math.floor(randomBetween(1000000, 9999999))}`,
      description:   hasNote ? `${merchant} — ${category.toLowerCase()} expense` : null,
    });
  }
  // Sort descending by date
  txns.sort((a, b) => new Date(b.date) - new Date(a.date));
  return txns;
}

// ── In-memory stores ─────────────────────────────────────────────────────────
const db = {
  users:         USERS,
  transactions:  generateTransactions(160),
  refreshTokens: new Set(),
};

module.exports = { db, CAT_COLORS, CATEGORIES };
