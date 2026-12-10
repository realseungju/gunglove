import type { CapacitorConfig } from '@capacitor/cli';

const config: CapacitorConfig = {
  appId: 'com.realseungju.gunglove',
  appName: 'GUNGLOVE',
  webDir: 'dist',
  android: {
    backgroundColor: '#120c14',
    allowMixedContent: false,
  },
  plugins: {
    StatusBar: {
      overlaysWebView: false,
      style: 'DARK',
      backgroundColor: '#120c14',
    },
  },
};

export default config;
