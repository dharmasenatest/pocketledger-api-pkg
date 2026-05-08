import jwt from 'jsonwebtoken';

const ACCESS_SECRET  = process.env.ACCESS_SECRET  ?? 'pl-access-secret-dev-2024';
const REFRESH_SECRET = process.env.REFRESH_SECRET ?? 'pl-refresh-secret-dev-2024';

export interface AccessPayload {
  sub: string;   // userId
  email: string;
  iat?: number;
  exp?: number;
}

export function signAccessToken(userId: string, email: string): string {
  return jwt.sign({ sub: userId, email }, ACCESS_SECRET, { expiresIn: '15m' });
}

export function signRefreshToken(userId: string, email: string): string {
  return jwt.sign({ sub: userId, email }, REFRESH_SECRET, { expiresIn: '30d' });
}

export function verifyAccessToken(token: string): AccessPayload {
  return jwt.verify(token, ACCESS_SECRET) as AccessPayload;
}

export function verifyRefreshToken(token: string): AccessPayload {
  return jwt.verify(token, REFRESH_SECRET) as AccessPayload;
}
