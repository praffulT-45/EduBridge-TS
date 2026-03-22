import type { Middleware } from '@reduxjs/toolkit';
import { logout, fetchUserState } from '../slices/authSlice';
import { triggerToast, setBrandColors } from '../slices/uiSlice';

/**
 * Middleware inspired by sm-karza-ui's LoginMiddleware.
 *
 * Intercepts RTK actions to:
 *  1. Detect 401/auth errors from any async thunk and trigger logout.
 *  2. Sync brand colors when the school profile changes.
 *  3. Surface error toasts for rejected thunks (unless the caller already handles errors).
 */
export const sessionMiddleware: Middleware =
  (storeApi) => (next) => (action: any) => {
    const result = next(action);

    // ─── 401 detection from rejected thunks ─────────────────────────────
    if (action.type?.endsWith('/rejected') && action.payload) {
      const msg: string =
        typeof action.payload === 'string'
          ? action.payload
          : action.payload?.message ?? '';

      const isAuthError =
        msg.includes('401') ||
        msg.toLowerCase().includes('unauthorized') ||
        msg.toLowerCase().includes('token expired');

      if (isAuthError) {
        storeApi.dispatch(logout() as any);
        storeApi.dispatch(
          triggerToast({
            message: 'Session expired. Please log in again.',
            type: 'error',
            duration: 3000,
          }) as any,
        );
        return result;
      }
    }

    // ─── Brand color sync after auth fulfilled ─────────────────────────
    const authFulfilledTypes = [
      'auth/login/fulfilled',
      'auth/register/fulfilled',
      'auth/googleLogin/fulfilled',
      'auth/fetchUserState/fulfilled',
      'auth/hydrateSession/fulfilled',
    ];

    if (authFulfilledTypes.includes(action.type)) {
      const state = storeApi.getState();
      const school = state.auth.school;
      if (school?.brand_primary && school?.brand_secondary) {
        storeApi.dispatch(
          setBrandColors({
            primary: school.brand_primary,
            secondary: school.brand_secondary,
          }) as any,
        );
      }
    }

    // ─── Auto-refresh user state after login ───────────────────────────
    if (
      action.type === 'auth/login/fulfilled' ||
      action.type === 'auth/register/fulfilled' ||
      action.type === 'auth/googleLogin/fulfilled'
    ) {
      storeApi.dispatch(fetchUserState() as any);
    }

    return result;
  };
