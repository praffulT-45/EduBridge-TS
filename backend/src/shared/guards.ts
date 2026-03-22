import type { UserRoleValue, TierFeatures, TenantTierValue } from '@edubridge/aapi-models';
import { TIER_FEATURES, TenantTier } from '@edubridge/aapi-models';
import { AppError } from './errors';
import type { AuthUser } from './types';

export function requireRole(user: AuthUser | null | undefined, ...roles: UserRoleValue[]) {
  if (!user) throw new AppError(401, 'Authentication required');
  if (!roles.includes(user.role)) throw new AppError(403, `Access denied. Required: ${roles.join(', ')}`);
}

export function getTierFeatures(school: any): TierFeatures {
  const tier: TenantTierValue = school?.subscription?.tier ?? TenantTier.BASIC;
  return TIER_FEATURES[tier];
}

export function requireTierFeature(school: any, feature: keyof TierFeatures) {
  const sub = school?.subscription;
  if (sub?.expiresAt && new Date(sub.expiresAt) < new Date()) {
    throw new AppError(403, 'School subscription has expired. Please renew to continue using this feature.');
  }

  const features = getTierFeatures(school);
  if (!features[feature]) {
    const tier: string = sub?.tier ?? TenantTier.BASIC;
    throw new AppError(403, `Feature "${feature}" is not available on the ${tier} tier. Please upgrade.`);
  }
}

export function requireTenantCapacity(
  school: any,
  currentCount: number,
  limitKey: 'maxStudents' | 'maxTeachers',
) {
  const features = getTierFeatures(school);
  const limit = features[limitKey];
  if (limit !== -1 && currentCount >= limit) {
    const label = limitKey === 'maxStudents' ? 'student' : 'teacher';
    const tier: string = school?.subscription?.tier ?? TenantTier.BASIC;
    throw new AppError(403, `${label} limit (${limit}) reached for the ${tier} tier. Please upgrade to add more.`);
  }
}

export function requireOwnership(user: AuthUser, ownerId: string) {
  if (user.user_id !== ownerId) {
    throw new AppError(403, 'You do not have permission to modify this resource');
  }
}
