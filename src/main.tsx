// Entry. Stage 3A: bootstrap data (migrasi + seed) sebelum render. Stage 11: service worker (offline, update diam-diam).
import React from 'react';
import ReactDOM from 'react-dom/client';
import './styles/fonts.css';
import './styles/mockup.css';
import './styles/motion.css';
import App from './App';
import { bootstrap } from './db/bootstrap';
import { registerSW } from 'virtual:pwa-register';

async function start() {
  try {
    await bootstrap();
  } catch (e) {
    // IndexedDB tidak tersedia (mis. mode privat lama): tetap render; repo akan gagal dan tercatat di konsol.
    console.error('MindMe bootstrap failed', e);
  }
  ReactDOM.createRoot(document.getElementById('root') as HTMLElement).render(
    <React.StrictMode>
      <App />
    </React.StrictMode>,
  );
}

void start();

// PWA: daftarkan SW segera. autoUpdate = SW baru aktif dan halaman dimuat ulang otomatis, tanpa UI/banner.
// Cek update tiap 1 jam selama aplikasi terbuka (data aman: semua tersimpan di IndexedDB saat diketik).
if ('serviceWorker' in navigator) {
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
