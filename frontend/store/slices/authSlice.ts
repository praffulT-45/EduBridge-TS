import {
  createSlice,
  createAsyncThunk,
  type PayloadAction,
} from '@reduxjs/toolkit';
import type {
  UserProfile,
  SchoolProfile,
  AuthResponse,
  AuthRegisterRequest,
  AuthGoogleCallbackRequest,
  TierFeatures,
  UserStateApiResponse,
} from '@edubridge/aapi-models';
import { ActionType } from '@edubridge/aapi-models';
import { aapi } from '../../utils/AAPI';
import MMKVStorage from '../../utils/MMKVStorage';

// ═════════════════════════════════════════════════════════════════════════════
// State shape
// ═════════════════════════════════════════════════════════════════════════════

export interface AuthState {
  token: string | null;
  user: UserProfile | null;
  school: SchoolProfile | null;
  tierFeatures: TierFeatures | null;
  isLoading: boolean;
  isAuthenticated: boolean;
  error: string | null;
}

const initialState: AuthState = {
  token: null,
  user: null,
  school: null,
  tierFeatures: null,
  isLoading: true,
  isAuthenticated: false,
  error: null,
};

// ═════════════════════════════════════════════════════════════════════════════
// Persistence helpers
// ═════════════════════════════════════════════════════════════════════════════

function persistAuth(token: string, user: UserProfile, school: SchoolProfile) {
  MMKVStorage.setString('auth_token', token);
  MMKVStorage.setObject('auth_user', user);
  MMKVStorage.setObject('auth_school', school);
  aapi.setToken(token);
}

function clearPersistedAuth() {
  MMKVStorage.remove('auth_token');
  MMKVStorage.remove('auth_user');
  MMKVStorage.remove('auth_school');
  aapi.setToken(null);
}

// ═════════════════════════════════════════════════════════════════════════════
// Async thunks
// ═════════════════════════════════════════════════════════════════════════════

/** Hydrate auth state from MMKV on app launch (synchronous read). */
export const hydrateSession = createAsyncThunk<{
  token: string;
  user: UserProfile;
  school: SchoolProfile | null;
} | null>(
  'auth/hydrateSession',
  async () => {
    const token = MMKVStorage.getString('auth_token');
    const userJson = MMKVStorage.getString('auth_user');
    if (!token || !userJson) return null;

    const user = JSON.parse(userJson) as UserProfile;
    const school = MMKVStorage.getObject<SchoolProfile>('auth_school') ?? null;
    aapi.setToken(token);
    return { token, user, school };
  },
);

/** Login with email + password. */
export const login = createAsyncThunk<
  AuthResponse,
  { email: string; password: string },
  { rejectValue: string }
>(
  'auth/login',
  async ({ email, password }, { rejectWithValue }) => {
    try {
      const result = await aapi.apiCall(ActionType.AUTH_LOGIN, { email, password });
      const data = result.data;
      persistAuth(data.access_token, data.user, data.school);
      return data;
    } catch (err: any) {
      return rejectWithValue(err.message ?? 'Login failed');
    }
  },
);

/** Register a new account. */
export const register = createAsyncThunk<
  AuthResponse,
  AuthRegisterRequest,
  { rejectValue: string }
>(
  'auth/register',
  async (form, { rejectWithValue }) => {
    try {
      const result = await aapi.apiCall(ActionType.AUTH_REGISTER, form);
      const data = result.data;
      persistAuth(data.access_token, data.user, data.school);
      return data;
    } catch (err: any) {
      return rejectWithValue(err.message ?? 'Registration failed');
    }
  },
);

/** Google OAuth callback. */
export const googleLogin = createAsyncThunk<
  AuthResponse,
  AuthGoogleCallbackRequest,
  { rejectValue: string }
>(
  'auth/googleLogin',
  async (payload, { rejectWithValue }) => {
    try {
      const result = await aapi.apiCall(ActionType.AUTH_GOOGLE_CALLBACK, payload);
      const data = result.data;
      persistAuth(data.access_token, data.user, data.school);
      return data;
    } catch (err: any) {
      return rejectWithValue(err.message ?? 'Google login failed');
    }
  },
);

/** Fetch latest user state from the server (badges, tier features, etc.). */
export const fetchUserState = createAsyncThunk<
  UserStateApiResponse,
  void,
  { rejectValue: string }
>(
  'auth/fetchUserState',
  async (_, { rejectWithValue }) => {
    try {
      return await aapi.getUserState();
    } catch (err: any) {
      return rejectWithValue(err.message ?? 'Failed to fetch user state');
    }
  },
);

// ═════════════════════════════════════════════════════════════════════════════
// Slice
// ═════════════════════════════════════════════════════════════════════════════

const authSlice = createSlice({
  name: 'auth',
  initialState,
  reducers: {
    logout(state) {
      clearPersistedAuth();
      Object.assign(state, initialState, { isLoading: false });
    },

    /** Manually patch the user profile (e.g. after profile edit). */
    updateUser(state, action: PayloadAction<Partial<UserProfile>>) {
      if (state.user) {
        Object.assign(state.user, action.payload);
        MMKVStorage.setObject('auth_user', state.user);
      }
    },

    /** Manually patch the school profile (e.g. after admin edits branding). */
    updateSchool(state, action: PayloadAction<Partial<SchoolProfile>>) {
      if (state.school) {
        Object.assign(state.school, action.payload);
        MMKVStorage.setObject('auth_school', state.school);
      }
    },

    clearError(state) {
      state.error = null;
    },
  },

  extraReducers: (builder) => {
    // ── Hydrate ─────────────────────────────────────────────
    builder
      .addCase(hydrateSession.fulfilled, (state, action) => {
        if (action.payload) {
          state.token = action.payload.token;
          state.user = action.payload.user;
          state.school = action.payload.school;
          state.isAuthenticated = true;
        }
        state.isLoading = false;
      })
      .addCase(hydrateSession.rejected, (state) => {
        state.isLoading = false;
      });

    // ── Login ───────────────────────────────────────────────
    const handleAuthPending = (state: AuthState) => {
      state.isLoading = true;
      state.error = null;
    };
    const handleAuthFulfilled = (state: AuthState, action: PayloadAction<AuthResponse>) => {
      state.token = action.payload.access_token;
      state.user = action.payload.user;
      state.school = action.payload.school;
      state.isAuthenticated = true;
      state.isLoading = false;
      state.error = null;
    };
    const handleAuthRejected = (state: AuthState, action: any) => {
      state.isLoading = false;
      state.error = action.payload ?? action.error?.message ?? 'Authentication failed';
    };

    builder
      .addCase(login.pending, handleAuthPending)
      .addCase(login.fulfilled, handleAuthFulfilled)
      .addCase(login.rejected, handleAuthRejected)
      .addCase(register.pending, handleAuthPending)
      .addCase(register.fulfilled, handleAuthFulfilled)
      .addCase(register.rejected, handleAuthRejected)
      .addCase(googleLogin.pending, handleAuthPending)
      .addCase(googleLogin.fulfilled, handleAuthFulfilled)
      .addCase(googleLogin.rejected, handleAuthRejected);

    // ── User state ──────────────────────────────────────────
    builder.addCase(fetchUserState.fulfilled, (state, action) => {
      state.user = action.payload.user;
      state.school = action.payload.school;
      state.tierFeatures = (action.payload.meta as any)?.tierFeatures ?? null;
      MMKVStorage.setObject('auth_user', action.payload.user);
      MMKVStorage.setObject('auth_school', action.payload.school);
    });
  },
});

export const { logout, updateUser, updateSchool, clearError } = authSlice.actions;
export default authSlice.reducer;

// ═════════════════════════════════════════════════════════════════════════════
// Selectors (typed against { auth: AuthState } to avoid circular RootState)
// ═════════════════════════════════════════════════════════════════════════════

type WithAuth = { auth: AuthState };

export const selectUser = (state: WithAuth) => state.auth.user;
export const selectSchool = (state: WithAuth) => state.auth.school;
export const selectToken = (state: WithAuth) => state.auth.token;
export const selectIsAuthenticated = (state: WithAuth) => state.auth.isAuthenticated;
export const selectAuthLoading = (state: WithAuth) => state.auth.isLoading;
export const selectAuthError = (state: WithAuth) => state.auth.error;
export const selectTierFeatures = (state: WithAuth) => state.auth.tierFeatures;
export const selectUserRole = (state: WithAuth) => state.auth.user?.role ?? null;
