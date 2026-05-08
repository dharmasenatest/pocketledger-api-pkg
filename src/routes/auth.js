'use strict';

const express = require('express');
const router  = express.Router();
const { db }  = require('../data/seed');
const { signAccess, signRefresh, verifyRefresh } = require('../utils/jwt');
const { requireAuth } = require('../middleware/auth');

function safeUser(u) {
  const { password, ...rest } = u;
  return rest;
}

// ── POST /api/auth/login ───────────────────────────────────────────────────
router.post('/login', (req, res) => {
  const { email, password } = req.body || {};

  if (!email || !password) {
    return res.status(400).json({ error: 'email and password are required' });
  }

  const user = db.users.find(
    u => u.email.toLowerCase() === email.toLowerCase() && u.password === password
  );

  if (!user) {
    return res.status(401).json({ error: 'Invalid credentials' });
  }

  const payload      = { userId: user.userId, email: user.email };
  const accessToken  = signAccess(payload);
  const refreshToken = signRefresh(payload);

  db.refreshTokens.add(refreshToken);

  return res.status(200).json({
    accessToken,
    refreshToken,
    user: safeUser(user),
  });
});

// ── POST /api/auth/refresh ─────────────────────────────────────────────────
router.post('/refresh', (req, res) => {
  const { refreshToken } = req.body || {};

  if (!refreshToken) {
    return res.status(400).json({ error: 'refreshToken is required' });
  }

  if (!db.refreshTokens.has(refreshToken)) {
    return res.status(401).json({ error: 'Refresh token not recognised or already revoked' });
  }

  let payload;
  try {
    payload = verifyRefresh(refreshToken);
  } catch (err) {
    db.refreshTokens.delete(refreshToken);
    const msg = err.name === 'TokenExpiredError' ? 'Refresh token expired' : 'Invalid refresh token';
    return res.status(401).json({ error: msg, code: err.name });
  }

  const user = db.users.find(u => u.userId === payload.userId);
  if (!user) return res.status(401).json({ error: 'User not found' });

  const newAccess = signAccess({ userId: user.userId, email: user.email });

  return res.status(200).json({ accessToken: newAccess });
});

// ── POST /api/auth/logout ──────────────────────────────────────────────────
router.post('/logout', requireAuth, (req, res) => {
  const { refreshToken } = req.body || {};
  if (refreshToken) db.refreshTokens.delete(refreshToken);
  return res.status(204).send();
});

module.exports = router;
