import React, { useEffect } from 'react';
import { View, Text, ActivityIndicator, StyleSheet } from 'react-native';
import { useRouter } from 'expo-router';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { useAuth } from '../../contexts/AuthContext';
import { useTheme } from '../../contexts/ThemeContext';

export default function GoogleCallback() {
  const { googleLogin } = useAuth();
  const { colors } = useTheme();
  const router = useRouter();

  useEffect(() => {
    handleCallback();
  }, []);

  const handleCallback = async () => {
    const sessionId = await AsyncStorage.getItem('pending_google_session');
    if (!sessionId) {
      router.replace('/(auth)/login' as any);
      return;
    }
    await AsyncStorage.removeItem('pending_google_session');
    try {
      await googleLogin(sessionId);
      // Auth context updates user, index.tsx will redirect
      router.replace('/' as any);
    } catch (e: any) {
      if (e.message?.includes('New Google users must provide role and school')) {
        await AsyncStorage.setItem('google_session_pending', sessionId);
        router.replace({ pathname: '/(auth)/register', params: { mode: 'google' } } as any);
      } else {
        router.replace('/(auth)/login' as any);
      }
    }
  };

  return (
    <View style={[styles.container, { backgroundColor: colors.background }]}>
      <ActivityIndicator size="large" color={colors.brand_primary} />
      <Text style={[styles.text, { color: colors.text_secondary }]}>Signing you in...</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, alignItems: 'center', justifyContent: 'center', gap: 16 },
  text: { fontSize: 16, fontWeight: '500' },
});
