import React, { createContext, useContext, useEffect } from 'react';
import { useTheme } from './ThemeContext';
import { useAppDispatch, useAppSelector } from '../store/store';
import {
  hydrateSession,
  login as loginThunk,
  register as registerThunk,
  googleLogin as googleLoginThunk,
  logout as logoutAction,
  selectUser,
  selectSchool,
  selectToken,
  selectAuthLoading,
} from '../store/slices/authSlice';
import type { UserProfile, SchoolProfile, AuthRegisterRequest } from '@edubridge/aapi-models';

export type User = UserProfile;
export type School = SchoolProfile;

interface AuthCtx {
  user: User | null;
  school: School | null;
  token: string | null;
  isLoading: boolean;
  login: (email: string, password: string) => Promise<void>;
  register: (data: AuthRegisterRequest) => Promise<void>;
  googleLogin: (sessionId: string, role?: string, schoolId?: string) => Promise<void>;
  logout: () => void;
}

const AuthContext = createContext<AuthCtx>({
  user: null, school: null, token: null, isLoading: true,
  login: async () => {}, register: async () => {}, googleLogin: async () => {}, logout: () => {},
});

export const AuthProvider = ({ children }: { children: React.ReactNode }) => {
  const dispatch = useAppDispatch();
  const user = useAppSelector(selectUser);
  const school = useAppSelector(selectSchool);
  const token = useAppSelector(selectToken);
  const isLoading = useAppSelector(selectAuthLoading);
  const { setBrandColors } = useTheme();

  useEffect(() => {
    dispatch(hydrateSession());
  }, [dispatch]);

  useEffect(() => {
    if (school?.brand_primary && school?.brand_secondary) {
      setBrandColors(school.brand_primary, school.brand_secondary);
    }
  }, [school?.brand_primary, school?.brand_secondary]);

  const login = async (email: string, password: string) => {
    const result = await dispatch(loginThunk({ email, password }));
    if (loginThunk.rejected.match(result)) {
      throw new Error((result.payload as string) ?? 'Login failed');
    }
  };

  const register = async (form: AuthRegisterRequest) => {
    const result = await dispatch(registerThunk(form));
    if (registerThunk.rejected.match(result)) {
      throw new Error((result.payload as string) ?? 'Registration failed');
    }
  };

  const googleLogin = async (sessionId: string, role?: string, schoolId?: string) => {
    const result = await dispatch(googleLoginThunk({ session_id: sessionId, role, school_id: schoolId }));
    if (googleLoginThunk.rejected.match(result)) {
      throw new Error((result.payload as string) ?? 'Google login failed');
    }
  };

  const logout = () => {
    dispatch(logoutAction());
  };

  return (
    <AuthContext.Provider value={{ user, school, token, isLoading, login, register, googleLogin, logout }}>
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => useContext(AuthContext);
