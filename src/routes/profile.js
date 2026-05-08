'use strict';

const express         = require('express');
const router          = express.Router();
const { db }          = require('../data/seed');
const { requireAuth } = require('../middleware/auth');

router.use(requireAuth);

const VALID_THEMES    = ['system', 'light', 'dark'];
const VALID_CURRENCIES = ['USD', 'GBP', 'EUR', 'AUD', 'CAD', 'JPY', 'CHF', 'SGD', 'INR'];
const VALID_LOCALES   = ['en-US', 'en-GB', 'en-AU', 'fr-FR', 'de-DE', 'ja-JP', 'es-ES'];

// ── PATCH /api/users/me ────────────────────────────────────────────────────
router.patch('/me', (req, res) => {
  const user   = req.user;
  const userRef = db.users.find(u => u.userId === user.userId);
  const body   = req.body || {};
  const errors = [];

  if (body.currency !== undefined) {
    if (!VALID_CURRENCIES.includes(body.currency)) {
      errors.push(`currency must be one of: ${VALID_CURRENCIES.join(', ')}`);
    } else {
      userRef.currency = body.currency;
    }
  }

  if (body.locale !== undefined) {
    if (!VALID_LOCALES.includes(body.locale)) {
      errors.push(`locale must be one of: ${VALID_LOCALES.join(', ')}`);
    } else {
      userRef.locale = body.locale;
    }
  }

  if (body.theme !== undefined) {
    if (!VALID_THEMES.includes(body.theme)) {
      errors.push(`theme must be one of: ${VALID_THEMES.join(', ')}`);
    } else {
      userRef.theme = body.theme;
    }
  }

  if (body.fullName !== undefined) {
    if (typeof body.fullName !== 'string' || body.fullName.trim().length < 2) {
      errors.push('fullName must be a string with at least 2 characters');
    } else {
      userRef.fullName = body.fullName.trim();
    }
  }

  if (body.biometricEnabled !== undefined) {
    if (typeof body.biometricEnabled !== 'boolean') {
      errors.push('biometricEnabled must be a boolean');
    } else {
      userRef.biometricEnabled = body.biometricEnabled;
    }
  }

  if (errors.length > 0) {
    return res.status(400).json({ error: 'Validation failed', details: errors });
  }

  // Return safe profile (no password)
  const { password, ...safeProfile } = userRef;
  return res.status(200).json(safeProfile);
});

// ── GET /api/users/me ──────────────────────────────────────────────────────
router.get('/me', (req, res) => {
  const { password, ...safeProfile } = req.user;
  return res.status(200).json(safeProfile);
});

module.exports = router;
