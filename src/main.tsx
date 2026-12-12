// Entry. Stage 3A: bootstrap data (migrasi + seed) sebelum render. Service worker menyusul di Stage 11.
import React from 'react';
import ReactDOM from 'react-dom/client';
import './styles/fonts.css';
import './styles/mockup.css';
import App from './App';
import { bootstrap } from './db/bootstrap';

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
