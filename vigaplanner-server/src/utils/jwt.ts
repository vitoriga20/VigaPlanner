import jwt from 'jsonwebtoken';
import { config } from '../config';
import type { UserDocument } from '../models/User';

export interface JwtPayload {
  sub: string;
  username: string;
  level: number;
}

function parseExpiresInToSeconds(expiresIn: string | number): number {
  if (typeof expiresIn === 'number') return Math.max(0, Math.floor(expiresIn));
  const raw = expiresIn.trim();
  const match = raw.match(/^(\d+)([smhd])$/i);
  if (!match) {
    const asNum = Number(raw);
    return Number.isFinite(asNum) ? Math.max(0, Math.floor(asNum)) : 0;
  }

  const value = Number(match[1]);
  const unit = match[2].toLowerCase();
  const multiplier = unit === 'd' ? 86400 : unit === 'h' ? 3600 : unit === 'm' ? 60 : 1;
  return Math.max(0, Math.floor(value * multiplier));
}

export function signAccessToken(user: UserDocument): { token: string; expiresIn: number } {
  const payload: JwtPayload = {
    sub: user.id,
    username: user.username,
    level: user.level
  };

  const expiresIn = config.jwt.expiresIn;

  const token = jwt.sign(payload, config.jwt.secret, {
    expiresIn: expiresIn as any
  } as any);

  return { token, expiresIn: parseExpiresInToSeconds(expiresIn) };
}

export function verifyToken(token: string): JwtPayload {
  const decoded = jwt.verify(token, config.jwt.secret) as JwtPayload;
  return decoded;
}

