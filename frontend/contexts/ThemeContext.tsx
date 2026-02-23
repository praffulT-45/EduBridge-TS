import React, { createContext, useContext, useState, useEffect } from 'react';
import { useColorScheme } from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';

const LIGHT = {
  background: '#F9FAFB',
  surface: '#FFFFFF',
  surface_highlight: '#F3F4F6',
  text_primary: '#111827',
  text_secondary: '#4B5563',
  text_tertiary: '#9CA3AF',
  border: '#E5E7EB',
  success: '#10B981',
  warning: '#F59E0B',
  error: '#EF4444',
  info: '#3B82F6',
};

const DARK = {
  background: '#09090B',
  surface: '#18181B',
  surface_highlight: '#27272A',
  text_primary: '#F9FAFB',
  text_secondary: '#D1D5DB',
  text_tertiary: '#9CA3AF',
  border: '#3F3F46',
  success: '#34D399',
  warning: '#FBBF24',
  error: '#F87171',
  info: '#60A5FA',
};

export interface ThemeColors {
  background: string;
  surface: string;
  surface_highlight: string;
  text_primary: string;
  text_secondary: string;
  text_tertiary: string;
  border: string;
  success: string;
  warning: string;
  error: string;
  info: string;
  brand_primary: string;
  brand_secondary: string;
  brand_contrast: string;
}

export interface ThemeSpacing { xs: number; sm: number; md: number; lg: number; xl: number; xl2: number; xl3: number }
export interface ThemeRadius { sm: number; md: number; lg: number; xl: number; full: number }

interface ThemeContextType {
  colors: ThemeColors;
  isDark: boolean;
  toggleTheme: () => void;
  setBrandColors: (primary: string, secondary: string) => void;
  spacing: ThemeSpacing;
  radius: ThemeRadius;
}

const SPACING: ThemeSpacing = { xs: 4, sm: 8, md: 12, lg: 16, xl: 24, xl2: 32, xl3: 48 };
const RADIUS: ThemeRadius = { sm: 8, md: 12, lg: 16, xl: 24, full: 9999 };
const DEFAULT_BRAND = { brand_primary: '#4F46E5', brand_secondary: '#818CF8', brand_contrast: '#FFFFFF' };

const ThemeContext = createContext<ThemeContextType>({
  colors: { ...LIGHT, ...DEFAULT_BRAND },
  isDark: false,
  toggleTheme: () => {},
  setBrandColors: () => {},
  spacing: SPACING,
  radius: RADIUS,
});

export const ThemeProvider = ({ children }: { children: React.ReactNode }) => {
  const system = useColorScheme();
  const [isDark, setIsDark] = useState(false);
  const [brand, setBrand] = useState(DEFAULT_BRAND);

  useEffect(() => {
    AsyncStorage.getItem('theme_mode').then((v) => {
      setIsDark(v !== null ? v === 'dark' : system === 'dark');
    });
  }, []);

  const toggleTheme = async () => {
    const next = !isDark;
    setIsDark(next);
    await AsyncStorage.setItem('theme_mode', next ? 'dark' : 'light');
  };

  const setBrandColors = (primary: string, secondary: string) => {
    const hex = primary.replace('#', '');
    const r = parseInt(hex.substring(0, 2), 16);
    const g = parseInt(hex.substring(2, 4), 16);
    const b = parseInt(hex.substring(4, 6), 16);
    const lum = (0.299 * r + 0.587 * g + 0.114 * b) / 255;
    setBrand({ brand_primary: primary, brand_secondary: secondary, brand_contrast: lum > 0.5 ? '#111827' : '#FFFFFF' });
  };

  const base = isDark ? DARK : LIGHT;
  const colors: ThemeColors = { ...base, ...brand };

  return (
    <ThemeContext.Provider value={{ colors, isDark, toggleTheme, setBrandColors, spacing: SPACING, radius: RADIUS }}>
      {children}
    </ThemeContext.Provider>
  );
};

export const useTheme = () => useContext(ThemeContext);
