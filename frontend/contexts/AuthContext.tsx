import React, { createContext, useContext, useState, useEffect } from 'react';
import { useTheme } from './ThemeContext';
import { aapi, Action } from '../utils/AAPI';
import MMKVStorage from '../utils/MMKVStorage';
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
  const [user, setUser] = useState<User | null>(null);
  const [school, setSchool] = useState<School | null>(null);
  const [token, setToken] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const { setBrandColors } = useTheme();

  useEffect(() => {
    loadStored();
  }, []);

  const loadStored = () => {
    try {
      const tok = MMKVStorage.getString('auth_token');
      const userJson = MMKVStorage.getString('auth_user');
      const schoolJson = MMKVStorage.getString('auth_school');
      if (tok && userJson) {
        const userData: User = JSON.parse(userJson);
        const schoolData: School | null = schoolJson ? JSON.parse(schoolJson) : null;
        setToken(tok);
        aapi.setToken(tok);
        setUser(userData);
        setSchool(schoolData);
        if (schoolData) setBrandColors(schoolData.brand_primary, schoolData.brand_secondary);
      }
    } catch {}
    setIsLoading(false);
  };

  const saveAuth = (tok: string, u: User, s: School) => {
    MMKVStorage.setString('auth_token', tok);
    MMKVStorage.setObject('auth_user', u);
    MMKVStorage.setObject('auth_school', s);
    setToken(tok);
    aapi.setToken(tok);
    setUser(u);
    setSchool(s);
    setBrandColors(s.brand_primary, s.brand_secondary);
  };

  const login = async (email: string, password: string) => {
    const result = await aapi.apiCall(Action.AUTH_LOGIN, { email, password });
    saveAuth(result.data.access_token, result.data.user, result.data.school);
  };

  const register = async (form: AuthRegisterRequest) => {
    const result = await aapi.apiCall(Action.AUTH_REGISTER, form);
    saveAuth(result.data.access_token, result.data.user, result.data.school);
  };

  const googleLogin = async (sessionId: string, role?: string, schoolId?: string) => {
    const result = await aapi.apiCall(Action.AUTH_GOOGLE_CALLBACK, {
      session_id: sessionId,
      role,
      school_id: schoolId,
    });
    saveAuth(result.data.access_token, result.data.user, result.data.school);
  };

  const logout = () => {
    MMKVStorage.remove('auth_token');
    MMKVStorage.remove('auth_user');
    MMKVStorage.remove('auth_school');
    setToken(null); setUser(null); setSchool(null);
    aapi.setToken(null);
  };

  return (
    <AuthContext.Provider value={{ user, school, token, isLoading, login, register, googleLogin, logout }}>
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => useContext(AuthContext);
