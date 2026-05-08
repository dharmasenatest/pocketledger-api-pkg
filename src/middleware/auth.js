'use strict';

const { verifyAccess } = require('../utils/jwt');
const { db }           = require('../data/seed');

function requireAuth(req, res, next) {
  const header = req.headers.authorization || '';
  if (!header.startsWith('Bearer ')) {
    return res.status(401).json({ error: 'Missing or malformed Authorization header' });
  }
  const token = header.slice(7);
  try {
    const payload = verifyAccess(token);
    const user    = db.users.find(u => u.userId === payload.userId);
    if (!user) return res.status(401).json({ error: 'User not found' });
    req.user = user;
    next();
  } catch (err) {
    const message = err.name === 'TokenExpiredError' ? 'Access token expired' : 'Invalid access token';
    return res.status(401).json({ error: message, code: err.name });
  }
}

module.exports = { requireAuth };
