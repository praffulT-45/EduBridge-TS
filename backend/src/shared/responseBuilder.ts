import type { ResponseWrapper, PageResponse, ActionPageResponse, SessionResponse } from '@edubridge/aapi-models';
import type { AuthUser } from './types';

interface TTLConfig { pageTTL: number; hardTTL: number; backTTL: number }

const TTL_DASHBOARD: TTLConfig = { pageTTL: 30_000, hardTTL: 120_000, backTTL: 15_000 };
const TTL_LIST:      TTLConfig = { pageTTL: 60_000, hardTTL: 300_000, backTTL: 30_000 };
const TTL_STATIC:    TTLConfig = { pageTTL: 600_000, hardTTL: 3_600_000, backTTL: 300_000 };

const PAGE_TTLS: Record<string, TTLConfig> = {
  'student/dashboard': TTL_DASHBOARD,
  'teacher/dashboard': TTL_DASHBOARD,
  'parent/dashboard':  TTL_DASHBOARD,
  'admin/dashboard':   TTL_DASHBOARD,
  'student/mentor/dashboard': TTL_DASHBOARD,
  'teacher/mentor/overview':  TTL_DASHBOARD,
  'schools': TTL_STATIC,
};

function ttlFor(uri: string): TTLConfig {
  return PAGE_TTLS[uri] ?? TTL_LIST;
}

export function buildSession(user: AuthUser | any | null | undefined): SessionResponse | undefined {
  if (!user) return undefined;
  return {
    userId: user.user_id,
    name: user.name,
    email: user.email,
    role: user.role,
    schoolId: user.school_id,
    isLoggedIn: true,
    ts: Date.now(),
  };
}

export function wrapPage(uri: string, domainData: Record<string, any>, user?: any): ResponseWrapper<PageResponse> {
  const ttl = ttlFor(uri);
  return {
    RESPONSE: {
      pageMeta: { pageUri: uri },
      pageData: { pageTTL: ttl.pageTTL, hardTTL: ttl.hardTTL, backTTL: ttl.backTTL, ...domainData },
    },
    SESSION: buildSession(user),
    STATUS_CODE: 200,
  };
}

export function wrapAction(result: any, user?: any): ResponseWrapper<ActionPageResponse> {
  return {
    RESPONSE: { actionSuccess: true, data: result.data ?? result },
    SESSION: buildSession(user),
    STATUS_CODE: 200,
  };
}

export function wrapPageError(statusCode: number, message: string): ResponseWrapper<PageResponse> {
  return { STATUS_CODE: statusCode, ERROR_MESSAGE: message };
}

export function wrapActionError(statusCode: number, message: string): ResponseWrapper<ActionPageResponse> {
  return {
    RESPONSE: { actionSuccess: false, errorMessage: message },
    STATUS_CODE: statusCode,
    ERROR_MESSAGE: message,
  };
}
