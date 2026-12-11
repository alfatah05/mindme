// Entry. Stage 1: impor CSS + render App minimal.
// Stage 4: await bootstrap() sebelum render. Stage 11: registrasi service worker.
import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';

// Urutan impor = urutan cascade mockup (lihat laporan Stage 1). Jangan diubah urutannya.
import './styles/fonts.css';
import './styles/tokens.css';
import './styles/base.css';
import './styles/habits.css';
import './styles/analyze.css';
import './styles/recap.css';
import './styles/settings.css';
import './styles/overlays.css';
import './styles/sheet.css';
import './styles/notes.css';
import './styles/reminders.css';
import './styles/mood.css';
import './styles/profile.css';
import './styles/motion.css';

import { App } from './App';

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App />
  </StrictMode>,
);
