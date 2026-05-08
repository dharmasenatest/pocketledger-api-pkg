import { Router, Request, Response } from 'express';
import { body, validationResult } from 'express-validator';
import { users, refreshTokens } from '../data/store';
import { signAccessToken, signRefreshToken, verifyRefreshToken } from '../utils/jwt';
import { simulate } from '../middleware';

const router = Router();

// ── POST /auth/login ──────────────────────────────────────────────────────────
router.post(
  '/login',
  simulate,
  body('email').isEmail().withMessage('Valid email required.'),
  body('password').isLength({ min: 1 }).withMessage('Password required.'),
  (req: Request, res: Response): void => {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      res.status(422).json({ error: 'Validation failed.', details: errors.array() });
      return;
    }

    const { email, password } = req.body as { email: string; password: string };
    const user = users.get(email.toLowerCase());

    if (!user || user.password !== password) {
      res.status(401).json({ error: 'Invalid email or password.' });
      return;
    }

    const accessToken  = signAccessToken(user.profile.userId, user.profile.email);
    const refreshToken = signRefreshToken(user.profile.userId, user.profile.email);
    refreshTokens.add(refreshToken);

    res.status(200).json({
      accessToken,
      refreshToken,
      user: user.profile,
    });
  },
);

// ── POST /auth/refresh ────────────────────────────────────────────────────────
router.post(
  '/refresh',
  simulate,
  body('refreshToken').isString().withMessage('refreshToken required.'),
  (req: Request, res: Response): void => {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      res.status(422).json({ error: 'Validation failed.', details: errors.array() });
      return;
    }

    const { refreshToken } = req.body as { refreshToken: string };

    if (!refreshTokens.has(refreshToken)) {
      res.status(401).json({ error: 'Refresh token is invalid or has been revoked.' });
      return;
    }

    try {
      const payload = verifyRefreshToken(refreshToken);
      const newAccessToken = signAccessToken(payload.sub, payload.email);
      res.status(200).json({ accessToken: newAccessToken });
    } catch {
      refreshTokens.delete(refreshToken);
      res.status(401).json({ error: 'Refresh token is expired.' });
    }
  },
);

// ── POST /auth/logout ─────────────────────────────────────────────────────────
router.post('/logout', simulate, (req: Request, res: Response): void => {
  // Revoke the refresh token if provided in the body
  const { refreshToken } = req.body as { refreshToken?: string };
  if (refreshToken) refreshTokens.delete(refreshToken);
  res.status(204).send();
});

export default router;
