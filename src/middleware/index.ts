import { Request, Response, NextFunction } from 'express';
import { verifyAccessToken } from '../utils/jwt';
import { simConfig } from '../data/store';

// ─── Auth guard ───────────────────────────────────────────────────────────────

export function requireAuth(req: Request, res: Response, next: NextFunction): void {
  const authHeader = req.headers.authorization;
  if (!authHeader?.startsWith('Bearer ')) {
    res.status(401).json({ error: 'Missing or malformed Authorization header.' });
    return;
  }
  const token = authHeader.slice(7);
  try {
    const payload = verifyAccessToken(token);
    (req as Request & { userId: string; userEmail: string }).userId = payload.sub;
    (req as Request & { userId: string; userEmail: string }).userEmail = payload.email;
    next();
  } catch {
    res.status(401).json({ error: 'Access token is expired or invalid.' });
  }
}

// ─── Simulation middleware ─────────────────────────────────────────────────────
// Adds configurable delay and random failure injection so candidates can test
// retry logic, offline fallback, and error-state handling.

export async function simulate(req: Request, res: Response, next: NextFunction): Promise<void> {
  // Artificial delay
  if (simConfig.delayMs > 0) {
    await new Promise(r => setTimeout(r, simConfig.delayMs));
  }

  // Random failure injection
  if (simConfig.failureRate > 0 && Math.random() < simConfig.failureRate) {
    res.status(simConfig.failStatusCode).json({
      error: 'Simulated server error. Please retry.',
      simulated: true,
    });
    return;
  }

  next();
}

// ─── Request logger ───────────────────────────────────────────────────────────

export function requestLogger(req: Request, _res: Response, next: NextFunction): void {
  const ts = new Date().toISOString();
  console.log(`[${ts}]  ${req.method}  ${req.path}`);
  next();
}
