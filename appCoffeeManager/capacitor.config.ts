import type { CapacitorConfig } from '@capacitor/cli';

const config: CapacitorConfig = {
  appId: 'com.coffeemanager.app',
  appName: 'Coffee Manager',
  webDir: 'www',
  server: {
    // La API de desarrollo usa HTTP; se sirve la app con esquema http para evitar
    // bloqueos de "contenido mixto" y se permite el tráfico sin cifrar en Android.
    androidScheme: 'http',
    cleartext: true,
  },
  android: {
    allowMixedContent: true,
  },
  plugins: {
    StatusBar: { backgroundColor: '#4b2e2b', style: 'DARK' },
    Keyboard: { resize: 'body' },
  },
};

export default config;
