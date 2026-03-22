/**
 * @edubridge/aapi-models — Tenant, Role & Tier models
 *
 * Centralized definitions for user roles, tenant (school) types,
 * and subscription tiers.  Consumed by both backend and frontend.
 */

// ═════════════════════════════════════════════════════════════════════════════
// User Roles
// ═════════════════════════════════════════════════════════════════════════════

export const UserRole = {
  STUDENT: 'student',
  PARENT: 'parent',
  TEACHER: 'teacher',
  ADMIN: 'admin',
} as const;

export type UserRoleValue = (typeof UserRole)[keyof typeof UserRole];

export const ALL_USER_ROLES: readonly UserRoleValue[] = [
  UserRole.STUDENT,
  UserRole.PARENT,
  UserRole.TEACHER,
  UserRole.ADMIN,
];

// ═════════════════════════════════════════════════════════════════════════════
// Tenant (School) Types
// ═════════════════════════════════════════════════════════════════════════════

export const TenantType = {
  SCHOOL: 'school',
} as const;

export type TenantTypeValue = (typeof TenantType)[keyof typeof TenantType];

export const ALL_TENANT_TYPES: readonly TenantTypeValue[] = [
  TenantType.SCHOOL,
];

// ═════════════════════════════════════════════════════════════════════════════
// Subscription Tiers
// ═════════════════════════════════════════════════════════════════════════════

export const TenantTier = {
  BASIC: 'basic',
  AI_PLUS: 'ai_plus',
  ULTIMATE: 'ultimate',
} as const;

export type TenantTierValue = (typeof TenantTier)[keyof typeof TenantTier];

export const ALL_TENANT_TIERS: readonly TenantTierValue[] = [
  TenantTier.BASIC,
  TenantTier.AI_PLUS,
  TenantTier.ULTIMATE,
];

// ═════════════════════════════════════════════════════════════════════════════
// Tier Feature Flags — what each tier unlocks
// ═════════════════════════════════════════════════════════════════════════════

export interface TierFeatures {
  mentorChat: boolean;
  mentorReports: boolean;
  mentorNudges: boolean;
  aiFeedGeneration: boolean;
  advancedAnalytics: boolean;
  customBranding: boolean;
  apiAccess: boolean;
  maxStudents: number;
  maxTeachers: number;
}

export const TIER_FEATURES: Record<TenantTierValue, TierFeatures> = {
  [TenantTier.BASIC]: {
    mentorChat: false,
    mentorReports: false,
    mentorNudges: false,
    aiFeedGeneration: false,
    advancedAnalytics: false,
    customBranding: false,
    apiAccess: false,
    maxStudents: 100,
    maxTeachers: 10,
  },
  [TenantTier.AI_PLUS]: {
    mentorChat: true,
    mentorReports: true,
    mentorNudges: true,
    aiFeedGeneration: true,
    advancedAnalytics: false,
    customBranding: true,
    apiAccess: false,
    maxStudents: 500,
    maxTeachers: 50,
  },
  [TenantTier.ULTIMATE]: {
    mentorChat: true,
    mentorReports: true,
    mentorNudges: true,
    aiFeedGeneration: true,
    advancedAnalytics: true,
    customBranding: true,
    apiAccess: true,
    maxStudents: -1,
    maxTeachers: -1,
  },
};

// ═════════════════════════════════════════════════════════════════════════════
// Tenant Subscription — stored per school
// ═════════════════════════════════════════════════════════════════════════════

export interface TenantSubscription {
  tier: TenantTierValue;
  startsAt: string;
  expiresAt: string;
  autoRenew: boolean;
}
