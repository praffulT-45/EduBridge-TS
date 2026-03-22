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

interface PageFetchResponse<T = any> {
  uri: string;
  data: T;
}

interface ActionViewResponse<T = any> {
  action: string;
  status: string;
  data: T;
}

export interface UserState {
  user: {
    user_id: string;
    email: string;
    name: string;
    role: 'student' | 'parent' | 'teacher' | 'admin';
    school_id: string;
    picture?: string;
    subject?: string;
    parent_id?: string;
  };
  school: {
    school_id: string;
    name: string;
    brand_primary: string;
    brand_secondary: string;
    short_name?: string;
    logo_url?: string;
  };
  authenticated: boolean;
  badges?: Record<string, number>;
}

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
            (data as any).detail || `Request failed (${response.status})`,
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

  async fetchPage<T = any>(uri: string, params?: Record<string, any>): Promise<PageFetchResponse<T>> {
    return this.request<PageFetchResponse<T>>(
      '/api/page/fetch',
      { uri, params },
      { callType: APICallType.PAGE_FETCH },
    );
  }

  async fetchPublicPage<T = any>(uri: string, params?: Record<string, any>): Promise<PageFetchResponse<T>> {
    const saved = this.token;
    this.token = null;
    try {
      return await this.request<PageFetchResponse<T>>(
        '/api/page/fetch/public',
        { uri, params },
        { callType: APICallType.PAGE_FETCH, retries: 1 },
      );
    } finally {
      this.token = saved;
    }
  }

  // ─── Action View ──────────────────────────────────────────────────────

  async apiCall<T = any>(action: string, data?: Record<string, any>): Promise<ActionViewResponse<T>> {
    return this.request<ActionViewResponse<T>>(
      '/api/action/view',
      { action, data },
      { callType: APICallType.ACTION },
    );
  }

  // ─── User State ───────────────────────────────────────────────────────

  async getUserState(): Promise<UserState> {
    return this.request<UserState>(
      '/api/user/state',
      {},
      { callType: APICallType.USER_STATE },
    );
  }

  // ─── Legacy compatibility (direct REST calls) ─────────────────────────

  async get<T = any>(path: string): Promise<T> {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 15_000);

    const response = await fetch(`${this.baseUrl}${path}`, {
      method: 'GET',
      headers: {
        'Content-Type': 'application/json',
        ...(this.token ? { Authorization: `Bearer ${this.token}` } : {}),
      },
      signal: controller.signal,
    });

    clearTimeout(timer);
    const data = await response.json().catch(() => ({}));
    if (!response.ok) throw new APIError((data as any).detail || 'Request failed', response.status);
    return data as T;
  }

  async post<T = any>(path: string, body: unknown): Promise<T> {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 20_000);

    const response = await fetch(`${this.baseUrl}${path}`, {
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
    if (!response.ok) throw new APIError((data as any).detail || 'Request failed', response.status);
    return data as T;
  }

  async put<T = any>(path: string, body: unknown): Promise<T> {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 20_000);

    const response = await fetch(`${this.baseUrl}${path}`, {
      method: 'PUT',
      headers: {
        'Content-Type': 'application/json',
        ...(this.token ? { Authorization: `Bearer ${this.token}` } : {}),
      },
      body: JSON.stringify(body),
      signal: controller.signal,
    });

    clearTimeout(timer);
    const data = await response.json().catch(() => ({}));
    if (!response.ok) throw new APIError((data as any).detail || 'Request failed', response.status);
    return data as T;
  }

  async del<T = any>(path: string): Promise<T> {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 15_000);

    const response = await fetch(`${this.baseUrl}${path}`, {
      method: 'DELETE',
      headers: {
        'Content-Type': 'application/json',
        ...(this.token ? { Authorization: `Bearer ${this.token}` } : {}),
      },
      signal: controller.signal,
    });

    clearTimeout(timer);
    const data = await response.json().catch(() => ({}));
    if (!response.ok) throw new APIError((data as any).detail || 'Request failed', response.status);
    return data as T;
  }
}

// ─── Singleton ──────────────────────────────────────────────────────────

export const aapi = new EduBridgeAPI();

// ═════════════════════════════════════════════════════════════════════════════
// REACT HOOKS
// ═════════════════════════════════════════════════════════════════════════════

/**
 * Hook for fetching page data. Automatically fetches on mount and when uri/params change.
 *
 * Usage:
 *   const { data, loading, error, refetch } = usePageFetch<TeacherAttendanceData>('teacher/attendance');
 */
export function usePageFetch<T = any>(uri: string, params?: Record<string, any>) {
  const [data, setData] = useState<T | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const paramsRef = useRef(params);
  paramsRef.current = params;

  const fetch = useCallback(async (overrideParams?: Record<string, any>) => {
    setLoading(true);
    setError(null);
    try {
      const result = await aapi.fetchPage<T>(uri, overrideParams ?? paramsRef.current);
      setData(result.data);
    } catch (err: any) {
      setError(err.message || 'Failed to load data');
    } finally {
      setLoading(false);
    }
  }, [uri]);

  useEffect(() => {
    fetch();
  }, [fetch]);

  return { data, loading, error, refetch: fetch };
}

/**
 * Hook for fetching public page data (no auth required).
 */
export function usePublicPageFetch<T = any>(uri: string, params?: Record<string, any>) {
  const [data, setData] = useState<T | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const fetch = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const result = await aapi.fetchPublicPage<T>(uri, params);
      setData(result.data);
    } catch (err: any) {
      setError(err.message || 'Failed to load data');
    } finally {
      setLoading(false);
    }
  }, [uri]);

  useEffect(() => {
    fetch();
  }, [fetch]);

  return { data, loading, error, refetch: fetch };
}

/**
 * Hook for executing actions (mutations). Does NOT auto-execute.
 *
 * Usage:
 *   const { execute, loading, error } = useApiCall();
 *   const result = await execute('attendance/mark', { student_id, date, status });
 */
export function useApiCall() {
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const execute = useCallback(async <T = any>(action: string, data?: Record<string, any>): Promise<T> => {
    setLoading(true);
    setError(null);
    try {
      const result = await aapi.apiCall<T>(action, data);
      return result.data;
    } catch (err: any) {
      const msg = err.message || 'Action failed';
      setError(msg);
      throw err;
    } finally {
      setLoading(false);
    }
  }, []);

  return { execute, loading, error };
}

/**
 * Hook for fetching user state. Returns current session info.
 *
 * Usage:
 *   const { state, loading, error, refetch } = useUserState();
 */
export function useUserState() {
  const [state, setState] = useState<UserState | null>(null);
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
