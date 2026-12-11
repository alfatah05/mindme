// Dipakai di Stage 12. Tidak mengimpor apa pun supaya build web tidak bergantung pada paket Capacitor.
const config = {
  appId: 'com.habitgrid.app',
  appName: 'Habitgrid',
  webDir: 'dist',
  backgroundColor: '#000000',
  ios: { contentInset: 'never' },
  android: { backgroundColor: '#000000' },
};
export default config;
