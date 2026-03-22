import React, { createContext, useContext, useState, useEffect } from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { useTheme } from './ThemeContext';
import { aapi, Action } from '../utils/AAPI';

export interface User {
  user_id: string;
  email: string;
  name: string;
  role: 'student' | 'parent' | 'teacher' | 'admin';
  school_id: string;
  picture?: string;
  subject?: string;
  parent_id?: string;
}

export interface School {
  school_id: string;
  name: string;
  brand_primary: string;
  brand_secondary: string;
  short_name?: string;
  logo_url?: string;
}

interface AuthCtx {
  user: User | null;
  school: School | null;
  token: string | null;
  isLoading: boolean;
  login: (email: string, password: string) => Promise<void>;
  register: (data: RegisterData) => Promise<void>;
  googleLogin: (sessionId: string, role?: string, schoolId?: string) => Promise<void>;
  logout: () => Promise<void>;
}

interface RegisterData {
  email: string;
  password: string;
  name: string;
  role: string;
  school_id: string;
}

const AuthContext = createContext<AuthCtx>({
  user: null, school: null, token: null, isLoading: true,
  login: async () => {}, register: async () => {}, googleLogin: async () => {}, logout: async () => {},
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

  const loadStored = async () => {
    try {
      const [t, u, s] = await AsyncStorage.multiGet(['auth_token', 'auth_user', 'auth_school']);
      if (t[1] && u[1]) {
        const userData: User = JSON.parse(u[1]);
        const schoolData: School | null = s[1] ? JSON.parse(s[1]) : null;
        setToken(t[1]);
        aapi.setToken(t[1]);
        setUser(userData);
        setSchool(schoolData);
        if (schoolData) setBrandColors(schoolData.brand_primary, schoolData.brand_secondary);
      }
    } catch {}
    setIsLoading(false);
  };

  const saveAuth = async (tok: string, u: User, s: School) => {
    await AsyncStorage.multiSet([
      ['auth_token', tok],
      ['auth_user', JSON.stringify(u)],
      ['auth_school', JSON.stringify(s)],
    ]);
    setToken(tok);
    aapi.setToken(tok);
    setUser(u);
    setSchool(s);
    setBrandColors(s.brand_primary, s.brand_secondary);
  };

  const login = async (email: string, password: string) => {
    const result = await aapi.apiCall(Action.AUTH_LOGIN, { email, password });
    await saveAuth(result.data.access_token, result.data.user, result.data.school);
  };

  const register = async (form: RegisterData) => {
    const result = await aapi.apiCall(Action.AUTH_REGISTER, form);
    await saveAuth(result.data.access_token, result.data.user, result.data.school);
  };

  const googleLogin = async (sessionId: string, role?: string, schoolId?: string) => {
    const body: Record<string, string> = { session_id: sessionId };
    if (role) body.role = role;
    if (schoolId) body.school_id = schoolId;
    const result = await aapi.apiCall(Action.AUTH_GOOGLE_CALLBACK, body);
    await saveAuth(result.data.access_token, result.data.user, result.data.school);
  };

  const logout = async () => {
    await AsyncStorage.multiRemove(['auth_token', 'auth_user', 'auth_school']);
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
