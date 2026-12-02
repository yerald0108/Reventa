import { Stack } from 'expo-router';
import * as SplashScreen from 'expo-splash-screen';
import { StatusBar } from 'expo-status-bar';
import { useEffect } from 'react';
import { View } from 'react-native';
import { ErrorState } from '@/components/ui/States';
import { colors } from '@/constants/theme';
import { bootstrapApp } from '@/stores/bootstrap';
import { useSessionStore } from '@/stores/session-store';

void SplashScreen.preventAutoHideAsync();

export default function RootLayout() {
  const status = useSessionStore((state) => state.status);
  const error = useSessionStore((state) => state.error);
  const hasProfile = useSessionStore((state) => state.currentUserId !== null);

  useEffect(() => {
    void bootstrapApp();
  }, []);

  useEffect(() => {
    if (status === 'ready' || status === 'error') void SplashScreen.hideAsync();
  }, [status]);

  if (status === 'error') {
    return (
      <View style={{ flex: 1, backgroundColor: colors.background }}>
        <ErrorState message={error ?? ''} onRetry={() => void bootstrapApp()} />
      </View>
    );
  }

  // Mientras abre la base de datos se mantiene visible la pantalla de inicio.
  if (status !== 'ready') return null;

  return (
    <>
      <StatusBar style="dark" />
      <Stack
        screenOptions={{
          headerShown: false,
          contentStyle: { backgroundColor: colors.background },
        }}
      >
        <Stack.Protected guard={!hasProfile}>
          <Stack.Screen name="onboarding" />
        </Stack.Protected>
        {/* Disponible también sin perfil: un teléfono nuevo importa los datos antes de elegir quién es. */}
        <Stack.Screen name="sync" />
        <Stack.Protected guard={hasProfile}>
          <Stack.Screen name="(tabs)" />
          <Stack.Screen name="profiles" options={{ presentation: 'modal' }} />
          <Stack.Screen name="product/new" />
          <Stack.Screen name="product/[id]" />
          <Stack.Screen name="purchase/new" />
          <Stack.Screen name="shift/open" />
          <Stack.Screen name="shift/sale" />
          <Stack.Screen name="shift/open-box" />
          <Stack.Screen name="shift/waste" />
          <Stack.Screen name="shift/expense" />
          <Stack.Screen name="shift/close" />
          <Stack.Screen name="history/[id]" />
        </Stack.Protected>
      </Stack>
    </>
  );
}