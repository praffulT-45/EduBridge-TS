import { v4 as uuidv4 } from 'uuid';
import type { UserRoleValue, TenantTierValue, TierFeatures } from '@edubridge/aapi-models';
import { TIER_FEATURES, TenantTier } from '@edubridge/aapi-models';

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

export function requireRole(user: any, ...roles: UserRoleValue[]) {
  if (!user) throw new AppError(401, 'Authentication required');
  if (!roles.includes(user.role)) throw new AppError(403, `Access denied. Required: ${roles.join(', ')}`);
}

/** Resolve the feature flags for a school's subscription tier (defaults to BASIC). */
export function getTierFeatures(school: any): TierFeatures {
  const tier: TenantTierValue = school?.subscription?.tier ?? TenantTier.BASIC;
  return TIER_FEATURES[tier];
}

/** Guard: throws 403 if the school's tier does not grant the requested feature. */
export function requireTierFeature(school: any, feature: keyof TierFeatures) {
  const features = getTierFeatures(school);
  if (!features[feature]) {
    const tier: string = school?.subscription?.tier ?? TenantTier.BASIC;
    throw new AppError(403, `Feature "${feature}" is not available on the ${tier} tier. Please upgrade.`);
  }
}
