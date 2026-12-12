import { defineConfig } from 'vitest/config';
import react from '@vitejs/plugin-react';
import { VitePWA } from 'vite-plugin-pwa';

// base './' + HashRouter => jalan di shared hosting subfolder, PWA, dan Capacitor tanpa rewrite server.
export default defineConfig({
  base: './',
  plugins: [
    react(),
    VitePWA({
      // generateSW (default): Workbox membuat dist/sw.js dari daftar precache saat build.
      // autoUpdate: SW baru langsung skipWaiting + clientsClaim; halaman dimuat ulang diam-diam (tanpa banner).
      registerType: 'autoUpdate',
      // Registrasi manual lewat virtual:pwa-register di src/main.tsx (bukan script registerSW.js yang disuntik).
      injectRegister: false,
      // Aset public/ yang ikut precache walau tidak diimpor dari kode (icon manifest/iOS, font Inter).
      includeAssets: ['icons/*.png', 'icons/favicon.ico', 'fonts/*.woff2'],
      manifest: {
        id: './',
        name: 'MindMe',
        short_name: 'MindMe',
        description: 'Personal habit tracker with heatmaps, notes, mood and reminders.',
        lang: 'en',
        theme_color: '#000000',
        background_color: '#000000',
        display: 'standalone',
        orientation: 'portrait',
        // Relatif terhadap manifest.webmanifest (di akar dist) → jalan juga di subfolder hosting.
        start_url: './',
        scope: './',
        icons: [
          { src: 'icons/icon-192.png', sizes: '192x192', type: 'image/png', purpose: 'any' },
          { src: 'icons/icon-512.png', sizes: '512x512', type: 'image/png', purpose: 'any' },
          { src: 'icons/maskable-512.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' },
        ],
      },
      workbox: {
        // Precache semua hasil build: js/css/html + svg/png/ico + font woff2 + manifest.
        globPatterns: ['**/*.{js,css,html,svg,png,ico,woff2,webmanifest}'],
        // Navigasi apa pun (mis. reload saat offline) dijawab index.html dari cache; rute di hash (#/...).
        navigateFallback: 'index.html',
        // Hapus cache precache versi lama setelah update.
        cleanupOutdatedCaches: true,
        clientsClaim: true,
        skipWaiting: true,
        // Bundle JS ~350 KB; batas 3 MB agar foto/ikon besar di masa depan tetap ikut precache.
        maximumFileSizeToCacheInBytes: 3 * 1024 * 1024,
        // Tidak ada runtimeCaching: aplikasi tidak memanggil URL eksternal sama sekali.
      },
      // SW tidak aktif saat npm run dev (hindari cache basi saat develop); uji lewat build + preview.
      devOptions: { enabled: false },
    }),
  ],
  test: {
    environment: 'jsdom',
    setupFiles: ['src/test/setup.ts'],
    include: ['src/**/*.test.ts', 'src/**/*.test.tsx'],
  },
});
