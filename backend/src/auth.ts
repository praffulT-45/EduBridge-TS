import { Request, Response, NextFunction } from 'express';
import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import { JWT_SECRET, JWT_EXPIRY_DAYS } from './config';
import { col } from './db';
import type { UserRoleValue } from '@edubridge/aapi-models';

export type { AuthUser } from './shared/types';

export function hashPassword(password: string): string {
  return bcrypt.hashSync(password, 12);
}

export function verifyPassword(password: string, hashed: string): boolean {
  return bcrypt.compareSync(password, hashed);
}

export function createToken(userId: string, role: UserRoleValue, schoolId: string): string {
  return jwt.sign(
    { sub: userId, role, school_id: schoolId },
    JWT_SECRET,
    { expiresIn: `${JWT_EXPIRY_DAYS}d` }
  );
}

export async function authMiddleware(req: Request, res: Response, next: NextFunction) {
  const authHeader = req.headers.authorization;
  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    return res.status(401).json({ detail: 'Missing or invalid token' });
  }
  try {
    const token = authHeader.split(' ')[1];
    const payload: any = jwt.verify(token, JWT_SECRET);
    const user = await col('users').findOne({ user_id: payload.sub }) as any;
    if (!user) return res.status(401).json({ detail: 'User not found' });
    const { _id, password_hash, ...safeUser } = user;
    (req as any).user = safeUser;
    next();
  } catch {
    return res.status(401).json({ detail: 'Invalid or expired token' });
  }
}

export async function optionalAuthMiddleware(req: Request, _res: Response, next: NextFunction) {
  const authHeader = req.headers.authorization;
  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    return next();
  }
  try {
    const token = authHeader.split(' ')[1];
    const payload: any = jwt.verify(token, JWT_SECRET);
    const user = await col('users').findOne({ user_id: payload.sub }) as any;
    if (user) {
      const { _id, password_hash, ...safeUser } = user;
      (req as any).user = safeUser;
    }
  } catch {
    // Token invalid — proceed without user
  }
  next();
}
