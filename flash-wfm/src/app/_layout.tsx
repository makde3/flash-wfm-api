import Head from 'expo-router/head';
import { DefaultTheme, Stack, ThemeProvider } from 'expo-router';
import '@/global.css';
import * as SplashScreen from 'expo-splash-screen';

import { AnimatedSplashOverlay } from '@/components/animated-icon';
import AuthGate from '@/components/AuthGate';
import { AuthProvider } from '@/context/AuthContext';

SplashScreen.preventAutoHideAsync();

export default function RootLayout() {
  return (
    <ThemeProvider value={DefaultTheme}>
      <Head>
        <title>E-Z Forecast</title>
        <link rel="manifest" href="/manifest.json" />
        <link rel="icon" href="/icon.svg" type="image/svg+xml" />
        <meta name="theme-color" content="#16273B" />
      </Head>
      <AnimatedSplashOverlay />
      <AuthGate>
        <AuthProvider>
          <Stack screenOptions={{ headerShown: false }} />
        </AuthProvider>
      </AuthGate>
    </ThemeProvider>
  );
}
