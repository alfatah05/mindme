// Entry. Stage 3A: bootstrap data. Stage 11: PWA SW. Stage 12: status bar / splash / notifikasi native.
import React from 'react';
import ReactDOM from 'react-dom/client';
import './styles/fonts.css';
import './styles/mockup.css';
import './styles/reminders.css';
import './styles/motion.css';
import App from './App';
import { bootstrap } from './db/bootstrap';
import { isNative } from './platform/platform';
import { registerSW } from 'virtual:pwa-register';

/** Status bar gelap + overlay, sembunyikan splash, jadwalkan notifikasi — hanya native. */
async function initNative(): Promise<void> {
  if (!isNative()) return;
  try {
    const { StatusBar, Style } = await import('@capacitor/status-bar');
    await StatusBar.setStyle({ style: Style.Dark });
    await StatusBar.setBackgroundColor({ color: '#000000' });
    await StatusBar.setOverlaysWebView({ overlay: true });
  } catch (e) {
    console.warn('MindMe StatusBar init failed', e);
  }
  try {
    const { SplashScreen } = await import('@capacitor/splash-screen');
    await SplashScreen.hide();
  } catch (e) {
    console.warn('MindMe SplashScreen hide failed', e);
  }
  try {
    const { rescheduleAll } = await import('./platform/notifications');
    await rescheduleAll();
  } catch (e) {
    console.warn('MindMe notifications on launch failed', e);
  }
}

async function start() {
  try {
    await bootstrap();
  } catch (e) {
    console.error('MindMe bootstrap failed', e);
  }
  await initNative();
  ReactDOM.createRoot(document.getElementById('root') as HTMLElement).render(
    <React.StrictMode>
      <App />
    </React.StrictMode>,
  );
}

void start();

// PWA: hanya di web (bukan Capacitor native).
if (typeof navigator !== 'undefined' && 'serviceWorker' in navigator && !isNative()) {
  registerSW({
    immediate: true,
    onRegisteredSW(_url, reg) {
      if (reg) setInterval(() => void reg.update().catch(() => {}), 60 * 60 * 1000);
    },
    onRegisterError(e) {
      console.error('MindMe service worker registration failed', e);
    },
  });
}
