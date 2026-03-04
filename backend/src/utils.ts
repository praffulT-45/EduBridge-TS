import { v4 as uuidv4 } from 'uuid';

export function shortId(): string {
  return uuidv4().replace(/-/g, '').slice(0, 12);
}

export function clean(doc: any): any {
  if (!doc) return doc;
  const { _id, ...rest } = doc;
  return rest;
}

export function cleanList(docs: any[]): any[] {
  return docs.map(d => {
    const { _id, password_hash, ...rest } = d;
    return rest;
  });
}

export class AppError extends Error {
  constructor(public statusCode: number, message: string) {
    super(message);
  }
}

export function requireRole(user: any, ...roles: string[]) {
  if (!user) throw new AppError(401, 'Authentication required');
  if (!roles.includes(user.role)) throw new AppError(403, `Access denied. Required: ${roles.join(', ')}`);
}
