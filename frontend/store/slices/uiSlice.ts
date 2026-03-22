import { createSlice, type PayloadAction } from '@reduxjs/toolkit';

// ═════════════════════════════════════════════════════════════════════════════
// State shape
// ═════════════════════════════════════════════════════════════════════════════

export interface ToastPayload {
  message: string;
  type: 'success' | 'error' | 'info' | 'warning';
  duration?: number;
}

export interface UIState {
  themeMode: 'light' | 'dark' | 'system';
  brandPrimary: string;
  brandSecondary: string;
  toast: ToastPayload | null;
  globalLoading: boolean;
  /** Tracks in-flight page fetches by pageUri */
  pageLoadingMap: Record<string, boolean>;
}

const initialState: UIState = {
  themeMode: 'system',
  brandPrimary: '#4F46E5',
  brandSecondary: '#818CF8',
  toast: null,
  globalLoading: false,
  pageLoadingMap: {},
};

// ═════════════════════════════════════════════════════════════════════════════
// Slice
// ═════════════════════════════════════════════════════════════════════════════

const uiSlice = createSlice({
  name: 'ui',
  initialState,
  reducers: {
    setThemeMode(state, action: PayloadAction<UIState['themeMode']>) {
      state.themeMode = action.payload;
    },

    setBrandColors(state, action: PayloadAction<{ primary: string; secondary: string }>) {
      state.brandPrimary = action.payload.primary;
      state.brandSecondary = action.payload.secondary;
    },

    triggerToast(state, action: PayloadAction<ToastPayload>) {
      state.toast = action.payload;
    },

    dismissToast(state) {
      state.toast = null;
    },

    setGlobalLoading(state, action: PayloadAction<boolean>) {
      state.globalLoading = action.payload;
    },

    setPageLoading(state, action: PayloadAction<{ pageUri: string; loading: boolean }>) {
      if (action.payload.loading) {
        state.pageLoadingMap[action.payload.pageUri] = true;
      } else {
        delete state.pageLoadingMap[action.payload.pageUri];
      }
    },
  },
});

export const {
  setThemeMode,
  setBrandColors,
  triggerToast,
  dismissToast,
  setGlobalLoading,
  setPageLoading,
} = uiSlice.actions;

export default uiSlice.reducer;

// ═════════════════════════════════════════════════════════════════════════════
// Selectors
// ═════════════════════════════════════════════════════════════════════════════

type WithUI = { ui: UIState };

export const selectThemeMode = (state: WithUI) => state.ui.themeMode;
export const selectBrandColors = (state: WithUI) => ({
  primary: state.ui.brandPrimary,
  secondary: state.ui.brandSecondary,
});
export const selectToast = (state: WithUI) => state.ui.toast;
export const selectGlobalLoading = (state: WithUI) => state.ui.globalLoading;
export const selectPageLoading = (pageUri: string) => (state: WithUI) =>
  !!state.ui.pageLoadingMap[pageUri];
