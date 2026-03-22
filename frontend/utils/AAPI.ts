/**
 * AAPI - EduBridge Application API Layer
 *
 * Centralized API client inspired by the sm-karza-ui Aapi pattern.
 * Consolidates all network calls through three core endpoints:
 *   - page/fetch   — load all data a screen needs in one call
 *   - action/view  — perform mutations (create, update, delete)
 *   - user/state   — session validation and user profile
 *
 * Features: retry with exponential backoff, request timeouts,
 * centralized error handling, and React hooks for each endpoint type.
 */

import { useState, useCallback, useEffect, useRef } from 'react';
import type {
  ResponseWrapper,
  PageResponse,
  ActionPageResponse,
  UserStateApiResponse,
} from '@edubridge/aapi-models';

// ═════════════════════════════════════════════════════════════════════════════
// TYPES
// ═════════════════════════════════════════════════════════════════════════════

export const enum APICallType {
  PAGE_FETCH = 'PAGE_FETCH',
  ACTION = 'ACTION',
  USER_STATE = 'USER_STATE',
}

export class APIError extends Error {
  constructor(
    message: string,
    public status: number,
    public callType?: APICallType,
  ) {
    super(message);
    this.name = 'APIError';
  }
}

interface RequestConfig {
  timeout?: number;
  retries?: number;
  callType?: APICallType;
}

/** Unwrapped page result after extracting data from the ResponseWrapper envelope */
interface PageFetchResult<T = any> {
  data: T;
  pageTTL: number;
  hardTTL: number;
  backTTL: number;
}

/** Unwrapped action result after extracting data from the ResponseWrapper envelope */
interface ActionViewResult<T = any> {
  data: T;
}

/** Re-export the model type for external consumers */
export type { UserStateApiResponse };

/**
 * @deprecated Use `UserStateApiResponse` from the shared models instead.
 */
export type UserState = UserStateApiResponse;

// ═════════════════════════════════════════════════════════════════════════════
// API CLIENT
// ═════════════════════════════════════════════════════════════════════════════

const DEFAULT_TIMEOUTS: Record<APICallType, number> = {
  [APICallType.PAGE_FETCH]: 15_000,
  [APICallType.ACTION]: 20_000,
  [APICallType.USER_STATE]: 10_000,
};

const DEFAULT_RETRIES: Record<APICallType, number> = {
  [APICallType.PAGE_FETCH]: 2,
  [APICallType.ACTION]: 0,
  [APICallType.USER_STATE]: 1,
};

class EduBridgeAPI {
  private baseUrl: string;
  private token: string | null = null;

  constructor() {
    this.baseUrl = process.env.EXPO_PUBLIC_BACKEND_URL ?? '';
  }

  setBaseUrl(url: string) {
    this.baseUrl = url;
  }

  setToken(token: string | null) {
    this.token = token;
  }

  getToken(): string | null {
    return this.token;
  }

  // ─── Core request method ──────────────────────────────────────────────

  private async request<T>(
    endpoint: string,
    body: unknown,
    config: RequestConfig = {},
  ): Promise<T> {
    const callType = config.callType ?? APICallType.PAGE_FETCH;
    const timeout = config.timeout ?? DEFAULT_TIMEOUTS[callType];
    const maxRetries = config.retries ?? DEFAULT_RETRIES[callType];

    let lastError: Error = new Error('Request failed');

    for (let attempt = 0; attempt <= maxRetries; attempt++) {
      try {
        const controller = new AbortController();
        const timer = setTimeout(() => controller.abort(), timeout);

        const response = await fetch(`${this.baseUrl}${endpoint}`, {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            ...(this.token ? { Authorization: `Bearer ${this.token}` } : {}),
          },
          body: JSON.stringify(body),
          signal: controller.signal,
        });

        clearTimeout(timer);

        const data = await response.json().catch(() => ({}));

        if (!response.ok) {
          throw new APIError(
            (data as any).ERROR_MESSAGE || (data as any).detail || `Request failed (${response.status})`,
            response.status,
            callType,
          );
        }

        return data as T;
      } catch (err: any) {
        lastError = err;

        // Don't retry client errors (4xx) — only retry server/network errors
        if (err instanceof APIError && err.status >= 400 && err.status < 500) {
          throw err;
        }

        // Don't retry if we've exhausted attempts
        if (attempt < maxRetries) {
          const backoff = Math.min(1000 * Math.pow(2, attempt), 8000);
          await new Promise(r => setTimeout(r, backoff));
        }
      }
    }

    throw lastError;
  }

  // ─── Page Fetch ───────────────────────────────────────────────────────

  async fetchPage<T = any>(uri: string, params?: Record<string, any>): Promise<PageFetchResult<T>> {
    const raw = await this.request<ResponseWrapper<PageResponse>>(
      '/api/page/fetch',
      { pageUri: uri, params },
      { callType: APICallType.PAGE_FETCH },
    );
    return this.unwrapPage<T>(raw);
  }

  async fetchPublicPage<T = any>(uri: string, params?: Record<string, any>): Promise<PageFetchResult<T>> {
    const saved = this.token;
    this.token = null;
    try {
      const raw = await this.request<ResponseWrapper<PageResponse>>(
        '/api/page/fetch/public',
        { pageUri: uri, params },
        { callType: APICallType.PAGE_FETCH, retries: 1 },
      );
      return this.unwrapPage<T>(raw);
    } finally {
      this.token = saved;
    }
  }

  private unwrapPage<T>(wrapper: ResponseWrapper<PageResponse>): PageFetchResult<T> {
    if (wrapper.ERROR_MESSAGE) {
      throw new APIError(wrapper.ERROR_MESSAGE, wrapper.STATUS_CODE, APICallType.PAGE_FETCH);
    }
    const pageData = wrapper.RESPONSE?.pageData;
    const { pageTTL = 60_000, hardTTL = 300_000, backTTL = 30_000, ...domainData } = pageData ?? {} as any;
    return { data: domainData as T, pageTTL, hardTTL, backTTL };
  }

  // ─── Action View ──────────────────────────────────────────────────────

  async apiCall<T = any>(action: string, data?: Record<string, any>): Promise<ActionViewResult<T>> {
    const raw = await this.request<ResponseWrapper<ActionPageResponse>>(
      '/api/action/view',
      { actionRequestContext: { type: action }, data },
      { callType: APICallType.ACTION },
    );
    if (raw.ERROR_MESSAGE || !raw.RESPONSE?.actionSuccess) {
      throw new APIError(
        raw.RESPONSE?.errorMessage ?? raw.ERROR_MESSAGE ?? 'Action failed',
        raw.STATUS_CODE,
        APICallType.ACTION,
      );
    }
    return { data: raw.RESPONSE.data as T };
  }

  // ─── User State ───────────────────────────────────────────────────────

  async getUserState(): Promise<UserStateApiResponse> {
    const raw = await this.request<ResponseWrapper<UserStateApiResponse>>(
      '/api/user/state',
      {},
      { callType: APICallType.USER_STATE },
    );
    if (raw.ERROR_MESSAGE || !raw.RESPONSE) {
      throw new APIError(
        raw.ERROR_MESSAGE ?? 'Failed to fetch user state',
        raw.STATUS_CODE,
        APICallType.USER_STATE,
      );
    }
    return raw.RESPONSE;
  }

}

// ─── Singleton ──────────────────────────────────────────────────────────

export const aapi = new EduBridgeAPI();

// ═════════════════════════════════════════════════════════════════════════════
// REACT HOOKS
// ═════════════════════════════════════════════════════════════════════════════

import PageCache from './PageCache';

/**
 * Controls how aggressive a fetch call should be with respect to the cache.
 *
 *   HARD_REFRESH  — evict the cache entry and do a blocking fetch (pull-to-refresh)
 *   SOFT_REFRESH  — return stale data immediately, kick off a background fetch
 *   NO_REFRESH    — return cache only, never fetch (back-navigation)
 */
export enum RefreshType {
  HARD_REFRESH = 'HARD_REFRESH',
  SOFT_REFRESH = 'SOFT_REFRESH',
  NO_REFRESH   = 'NO_REFRESH',
}

// ─── usePageFetch ─────────────────────────────────────────────────────────────

/**
 * Fetches a page by URI with TTL-based in-memory caching.
 *
 * Cache logic (when refreshType is undefined / not provided):
 *   cache miss / hardTtl expired → blocking fetch → update cache
 *   softTtl expired              → return stale immediately + background fetch
 *   within softTtl               → return cache, no fetch
 *
 * Cache logic when refreshType is provided:
 *   HARD_REFRESH → evict cache → blocking fetch → update cache
 *   SOFT_REFRESH → return stale immediately + background fetch
 *   NO_REFRESH   → return cache as-is, never fetch
 *
 * Usage:
 *   const { data, loading, error, isCached, refetch, fetch } = usePageFetch<MyData>(PageURI.STUDENT_DASHBOARD);
 *   // pull-to-refresh:
 *   refetch(RefreshType.HARD_REFRESH);
 */
export function usePageFetch<T = any>(
  uri: string,
  params?: Record<string, any>,
) {
  const [data, setData] = useState<T | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [isCached, setIsCached] = useState(false);

  // Keep stable refs so callbacks don't go stale
  const paramsRef = useRef(params);
  paramsRef.current = params;
  const uriRef = useRef(uri);
  uriRef.current = uri;

  const fetchPage = useCallback(async (
    targetUri: string,
    targetParams?: Record<string, any>,
    refreshType?: RefreshType,
  ): Promise<void> => {
    // ── NO_REFRESH: serve cache only ──────────────────────────────────────
    if (refreshType === RefreshType.NO_REFRESH) {
      const entry = PageCache.read(targetUri);
      if (entry) {
        setData(entry.data as T);
        setIsCached(true);
      }
      setLoading(false);
      return;
    }

    // ── HARD_REFRESH: evict + blocking fetch ───────────────────────────────
    if (refreshType === RefreshType.HARD_REFRESH) {
      PageCache.delete(targetUri);
    }

    const freshness = PageCache.freshness(targetUri);

    // ── No cache / hard-expired: blocking fetch ────────────────────────────
    if (freshness === 'miss' || freshness === 'expired') {
      PageCache.delete(targetUri); // clear expired entry
      setLoading(true);
      setError(null);
      try {
        const result = await aapi.fetchPage<T>(targetUri, targetParams);
        PageCache.write(targetUri, result.data, result.pageTTL, result.hardTTL);
        setData(result.data);
        setIsCached(false);
      } catch (err: any) {
        setError(err.message || 'Failed to load data');
      } finally {
        setLoading(false);
      }
      return;
    }

    // ── Stale or explicit SOFT_REFRESH: serve stale + background fetch ─────
    if (freshness === 'stale' || refreshType === RefreshType.SOFT_REFRESH) {
      const entry = PageCache.read(targetUri)!;
      setData(entry.data as T);
      setIsCached(true);
      setLoading(false);
      setError(null);

      // Background refresh — no loading indicator
      try {
        const result = await aapi.fetchPage<T>(targetUri, targetParams);
        PageCache.write(targetUri, result.data, result.pageTTL, result.hardTTL);
        setData(result.data);
        setIsCached(false);
      } catch {
        // swallow — we already have stale data on screen
      }
      return;
    }

    // ── Fresh: serve from cache with no fetch ──────────────────────────────
    const entry = PageCache.read(targetUri)!;
    setData(entry.data as T);
    setIsCached(true);
    setLoading(false);
    setError(null);
  }, []);

  // Imperative refetch exposed to callers
  const fetch = useCallback(
    (overrideUri: string, overrideParams?: Record<string, any>, refreshType?: RefreshType) =>
      fetchPage(overrideUri, overrideParams, refreshType),
    [fetchPage],
  );

  // Convenience refetch for the current URI / params
  const refetch = useCallback(
    (refreshType?: RefreshType) => fetchPage(uriRef.current, paramsRef.current, refreshType),
    [fetchPage],
  );

  // Auto-fetch on mount (and when URI / params identity change)
  useEffect(() => {
    fetchPage(uri, params);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [uri, JSON.stringify(params)]);

  return { data, loading, error, isCached, fetch, refetch };
}

// ─── usePublicPageFetch ───────────────────────────────────────────────────────

/**
 * Fetches a public (unauthenticated) page with the same TTL-based caching as usePageFetch.
 */
export function usePublicPageFetch<T = any>(uri: string, params?: Record<string, any>) {
  const [data, setData] = useState<T | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [isCached, setIsCached] = useState(false);

  const paramsRef = useRef(params);
  paramsRef.current = params;

  const fetchPage = useCallback(async (refreshType?: RefreshType): Promise<void> => {
    if (refreshType === RefreshType.NO_REFRESH) {
      const entry = PageCache.read(uri);
      if (entry) { setData(entry.data as T); setIsCached(true); }
      setLoading(false);
      return;
    }

    if (refreshType === RefreshType.HARD_REFRESH) PageCache.delete(uri);

    const freshness = PageCache.freshness(uri);

    if (freshness === 'miss' || freshness === 'expired') {
      PageCache.delete(uri);
      setLoading(true);
      setError(null);
      try {
        const result = await aapi.fetchPublicPage<T>(uri, paramsRef.current);
        PageCache.write(uri, result.data, result.pageTTL, result.hardTTL);
        setData(result.data);
        setIsCached(false);
      } catch (err: any) {
        setError(err.message || 'Failed to load data');
      } finally {
        setLoading(false);
      }
      return;
    }

    if (freshness === 'stale' || refreshType === RefreshType.SOFT_REFRESH) {
      const entry = PageCache.read(uri)!;
      setData(entry.data as T);
      setIsCached(true);
      setLoading(false);
      setError(null);
      try {
        const result = await aapi.fetchPublicPage<T>(uri, paramsRef.current);
        PageCache.write(uri, result.data, result.pageTTL, result.hardTTL);
        setData(result.data);
        setIsCached(false);
      } catch {
        // swallow
      }
      return;
    }

    const entry = PageCache.read(uri)!;
    setData(entry.data as T);
    setIsCached(true);
    setLoading(false);
    setError(null);
  }, [uri]);

  const refetch = useCallback((refreshType?: RefreshType) => fetchPage(refreshType), [fetchPage]);

  useEffect(() => { fetchPage(); }, [fetchPage]);

  return { data, loading, error, isCached, refetch };
}

// ─── useActionHandler ─────────────────────────────────────────────────────────

export interface ActionState {
  action: string | null;
  data: Record<string, any> | undefined;
  status: 'idle' | 'loading' | 'success' | 'error';
}

/**
 * Dispatches actions through the /action/view endpoint.
 * Replaces the previous `useApiCall` hook with added retry support.
 *
 * Usage:
 *   const { execute, retry, loading, error, actionState } = useActionHandler();
 *   await execute(Action.GOAL_CREATE, { title: 'Learn TypeScript' });
 */
export function useActionHandler() {
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [actionState, setActionState] = useState<ActionState>({
    action: null,
    data: undefined,
    status: 'idle',
  });

  // Track last call for retry()
  const lastCallRef = useRef<{ action: string; data?: Record<string, any> } | null>(null);

  const execute = useCallback(async <T = any>(
    action: string,
    data?: Record<string, any>,
  ): Promise<T> => {
    lastCallRef.current = { action, data };
    setLoading(true);
    setError(null);
    setActionState({ action, data, status: 'loading' });

    try {
      const result = await aapi.apiCall<T>(action, data);
      setActionState({ action, data, status: 'success' });
      return result.data;
    } catch (err: any) {
      const msg = err.message || 'Action failed';
      setError(msg);
      setActionState({ action, data, status: 'error' });
      throw err;
    } finally {
      setLoading(false);
    }
  }, []);

  /** Re-run the previous execute call. No-op if there has been no prior call. */
  const retry = useCallback(async <T = any>(): Promise<T | undefined> => {
    if (!lastCallRef.current) return undefined;
    return execute<T>(lastCallRef.current.action, lastCallRef.current.data);
  }, [execute]);

  return { execute, retry, loading, error, actionState };
}

/**
 * @deprecated Use `useActionHandler` instead.
 * Kept as a thin alias so existing callers continue to compile while screens are migrated.
 */
export function useApiCall() {
  const { execute, loading, error } = useActionHandler();
  return { execute, loading, error };
}

// ─── useUserState ─────────────────────────────────────────────────────────────

/**
 * Hook for fetching user state. Returns current session info.
 *
 * Usage:
 *   const { state, loading, error, refetch } = useUserState();
 */
export function useUserState() {
  const [state, setState] = useState<UserStateApiResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const fetch = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const result = await aapi.getUserState();
      setState(result);
    } catch (err: any) {
      setError(err.message || 'Failed to fetch user state');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    if (aapi.getToken()) {
      fetch();
    } else {
      setLoading(false);
    }
  }, [fetch]);

  return { state, loading, error, refetch: fetch };
}

// ═════════════════════════════════════════════════════════════════════════════
// PAGE URI CONSTANTS (for type safety)
// ═════════════════════════════════════════════════════════════════════════════

export const PageURI = {
  STUDENT_DASHBOARD: 'student/dashboard',
  STUDENT_GRADES: 'student/grades',
  STUDENT_GOALS: 'student/goals',
  STUDENT_SCHEDULE: 'student/schedule',
  STUDENT_MENTOR_CHAT: 'student/mentor/chat',
  STUDENT_MENTOR_CHAT_MESSAGES: 'student/mentor/chat/messages',
  STUDENT_MENTOR_DASHBOARD: 'student/mentor/dashboard',
  STUDENT_FEED: 'student/feed',

  TEACHER_DASHBOARD: 'teacher/dashboard',
  TEACHER_ATTENDANCE: 'teacher/attendance',
  TEACHER_GOALS: 'teacher/goals',
  TEACHER_SCHEDULE: 'teacher/schedule',
  TEACHER_MENTOR_OVERVIEW: 'teacher/mentor/overview',
  TEACHER_MENTOR_STUDENT: 'teacher/mentor/student',

  PARENT_DASHBOARD: 'parent/dashboard',
  PARENT_SCHEDULE: 'parent/schedule',
  PARENT_ANNOUNCEMENTS: 'parent/announcements',

  ADMIN_DASHBOARD: 'admin/dashboard',
  ADMIN_USERS: 'admin/users',
  ADMIN_ANNOUNCEMENTS: 'admin/announcements',
  ADMIN_ACTIVITIES: 'admin/activities',

  SCHOOLS: 'schools',
} as const;

export const Action = {
  AUTH_LOGIN: 'auth/login',
  AUTH_REGISTER: 'auth/register',
  AUTH_GOOGLE_CALLBACK: 'auth/google_callback',

  GRADE_CREATE: 'grade/create',
  GRADE_UPDATE: 'grade/update',
  GRADE_DELETE: 'grade/delete',

  ATTENDANCE_MARK: 'attendance/mark',
  ATTENDANCE_MARK_BULK: 'attendance/mark_bulk',

  GOAL_CREATE: 'goal/create',
  GOAL_UPDATE: 'goal/update',
  GOAL_UPDATE_PROGRESS: 'goal/update_progress',
  GOAL_DELETE: 'goal/delete',

  SLOT_CREATE: 'slot/create',
  SLOT_UPDATE: 'slot/update',
  SLOT_DELETE: 'slot/delete',

  BOOKING_CREATE: 'booking/create',
  BOOKING_CANCEL: 'booking/cancel',

  ANNOUNCEMENT_CREATE: 'announcement/create',
  ANNOUNCEMENT_UPDATE: 'announcement/update',
  ANNOUNCEMENT_DELETE: 'announcement/delete',

  ACTIVITY_CREATE: 'activity/create',
  ACTIVITY_UPDATE: 'activity/update',
  ACTIVITY_DELETE: 'activity/delete',
  ACTIVITY_RSVP: 'activity/rsvp',

  USER_CREATE: 'user/create',
  USER_UPDATE: 'user/update',
  USER_DELETE: 'user/delete',

  MENTOR_CHAT_NEW_SESSION: 'mentor/chat/new_session',
  MENTOR_CHAT_SEND: 'mentor/chat/send',
  MENTOR_REPORT_GENERATE: 'mentor/report/generate',
  MENTOR_NUDGE_READ: 'mentor/nudge/read',
  MENTOR_NUDGE_GENERATE: 'mentor/nudge/generate',

  STUDENT_INTERESTS_UPDATE: 'student/interests/update',
  FEED_INTERACT: 'feed/interact',
  FEED_GENERATE: 'feed/generate',

  DATA_SEED: 'data/seed',
  DATA_RESET: 'data/reset',
} as const;
