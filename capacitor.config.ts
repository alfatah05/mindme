// Dipakai di Stage 12. Tidak mengimpor apa pun supaya build web tidak bergantung pada paket Capacitor.
const config = {
  appId: 'com.mindme.app',
  appName: 'MindMe',
  webDir: 'dist',
  backgroundColor: '#000000',
  ios: { contentInset: 'never' },
  android: { backgroundColor: '#000000' },
  plugins: {
    LocalNotifications: {
      smallIcon: 'ic_stat_notify',
      iconColor: '#5FA8C8',
      sound: null as string | null,
    },
  },
};
export default config;
