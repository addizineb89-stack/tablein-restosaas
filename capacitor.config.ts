import type { CapacitorConfig } from '@capacitor/cli'

const config: CapacitorConfig = {
  appId: 'ma.tablein.app',
  appName: 'Tablein',
  // En développement : pointe vers localhost
  // En production : mettre l'URL Vercel (ex: https://tablein.vercel.app)
  webDir: 'out',
  server: {
    // URL de production — à remplacer après déploiement Vercel
    url: process.env.CAPACITOR_URL ?? 'https://tablein.vercel.app',
    cleartext: false,
  },
  ios: {
    contentInset: 'automatic',
    backgroundColor: '#09090b', // zinc-950
    scrollEnabled: true,
  },
  android: {
    backgroundColor: '#09090b',
    allowMixedContent: false,
  },
  plugins: {
    SplashScreen: {
      launchShowDuration: 2000,
      backgroundColor: '#09090b',
      androidScaleType: 'CENTER_CROP',
      showSpinner: false,
    },
    StatusBar: {
      style: 'DARK',
      backgroundColor: '#09090b',
    },
    PushNotifications: {
      presentationOptions: ['badge', 'sound', 'alert'],
    },
  },
}

export default config
