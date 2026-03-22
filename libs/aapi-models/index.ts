/**
 * @edubridge/aapi-models
 *
 * Shared request / response contracts consumed by both the Express
 * backend and the React-Native (Expo) frontend.
 *
 * Mirrors the sm-karza-ui / sm-aapi-models contract
 * (ResponseWrapper, PageRequest/Response, ActionPageRequest/Response,
 *  UserStateRequest/Response, SessionResponse) adapted for
 *  EduBridge's education domain.
 */

import type { UserRoleValue, TenantTypeValue, TenantSubscription } from './tenant';

// ═════════════════════════════════════════════════════════════════════════════
// ResponseWrapper — top-level envelope for every API response
// ═════════════════════════════════════════════════════════════════════════════

export interface ResponseWrapper<T> {
  RESPONSE?: T;
  SESSION?: SessionResponse;
  STATUS_CODE: number;
  ERROR_MESSAGE?: string;
  'REQUEST-ID'?: string;
}

// ═════════════════════════════════════════════════════════════════════════════
// SessionResponse — lightweight session info returned with every response
// ═════════════════════════════════════════════════════════════════════════════

export interface SessionResponse {
  userId?: string;
  name?: string;
  email?: string;
  role?: UserRoleValue;
  schoolId?: string;
  isLoggedIn: boolean;
  ts: number;
}

// ═════════════════════════════════════════════════════════════════════════════
// Page Fetch
// ═════════════════════════════════════════════════════════════════════════════

export interface PageRequest {
  pageUri: string;
  pageContext?: PageContext;
  requestContext?: RequestContext;
  /** EduBridge-specific: additional per-page query parameters */
  params?: Record<string, unknown>;
}

export interface PageContext {
  paginatedFetch?: boolean;
  pageNumber?: number;
  slotContextMap?: Record<string, unknown>;
}

export interface RequestContext {
  type?: string;
}

export interface PageResponse {
  pageMeta?: PageMeta;
  pageData?: PageData;
}

export interface PageMeta {
  pageUri: string;
  requestId?: string;
}

export interface PageData {
  pageTTL: number;
  hardTTL: number;
  backTTL: number;
  [key: string]: unknown;
}

// ═════════════════════════════════════════════════════════════════════════════
// Action View
// ═════════════════════════════════════════════════════════════════════════════

import type { ActionTypeValue, ActionRequestOf, ActionResponseOf } from './actions';

export interface ActionRequestContext<A extends ActionTypeValue = ActionTypeValue> {
  type: A;
}

export interface ActionPageRequest<A extends ActionTypeValue = ActionTypeValue> {
  actionRequestContext: ActionRequestContext<A>;
  data?: A extends keyof import('./actions').ActionMap ? ActionRequestOf<A> : Record<string, unknown>;
}

export interface ActionPageResponse<A extends ActionTypeValue = ActionTypeValue> {
  actionSuccess: boolean;
  errorMessage?: string;
  pageResponse?: PageResponse;
  data?: A extends keyof import('./actions').ActionMap ? ActionResponseOf<A> : unknown;
}

// ═════════════════════════════════════════════════════════════════════════════
// User State
// ═════════════════════════════════════════════════════════════════════════════

export interface UserStateRequest {
  appEntryRequestContext?: AppEntryRequestContext;
}

export interface AppEntryRequestContext {
  appEntryRequestType: string;
  entryRequestURL?: string;
}

export interface UserStateApiResponse {
  user: UserProfile;
  school: SchoolProfile;
  badges?: Record<string, number>;
  meta?: Record<string, unknown>;
  ttl?: number;
}

export interface UserProfile {
  user_id: string;
  email: string;
  name: string;
  role: UserRoleValue;
  school_id: string;
  picture?: string;
  subject?: string;
  parent_id?: string;
}

export interface SchoolProfile {
  school_id: string;
  name: string;
  brand_primary: string;
  brand_secondary: string;
  short_name?: string;
  logo_url?: string;
  tenantType?: TenantTypeValue;
  subscription?: TenantSubscription;
}

// ═════════════════════════════════════════════════════════════════════════════
// Re-export action & tenant types so consumers only need `@edubridge/aapi-models`
// ═════════════════════════════════════════════════════════════════════════════

export * from './actions';
export * from './tenant';
