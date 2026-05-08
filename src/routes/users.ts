import { Router, Request, Response } from 'express';
import { body, validationResult } from 'express-validator';
import { users } from '../data/store';
import { requireAuth, simulate } from '../middleware';

const router = Router();

// ── PATCH /users/me ───────────────────────────────────────────────────────────
router.patch(
  '/me',
  requireAuth,
  simulate,
  body('currency').optional().isString().isLength({ min: 3, max: 3 }),
  body('locale').optional().isString(),
  body('theme').optional().isIn(['system', 'light', 'dark']),
  body('biometricEnabled').optional().isBoolean(),
  body('fullName').optional().isString().isLength({ min: 1 }),
  (req: Request & { userEmail?: string }, res: Response): void => {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      res.status(422).json({ error: 'Validation failed.', details: errors.array() });
      return;
    }

    const email = req.userEmail ?? '';
    const user  = users.get(email);

    if (!user) {
      res.status(404).json({ error: 'User not found.' });
      return;
    }

    const { currency, locale, theme, biometricEnabled, fullName } = req.body as {
      currency?: string;
      locale?: string;
      theme?: 'system' | 'light' | 'dark';
      biometricEnabled?: boolean;
      fullName?: string;
    };

    if (currency)              user.profile.currency         = currency.toUpperCase();
    if (locale)                user.profile.locale           = locale;
    if (theme)                 user.profile.theme            = theme;
    if (biometricEnabled !== undefined) user.profile.biometricEnabled = biometricEnabled;
    if (fullName)              user.profile.fullName         = fullName;

    res.status(200).json(user.profile);
  },
);

export default router;
