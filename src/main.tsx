// Entry. Stage 1: fonts + CSS mockup + render App. Bootstrap data (Stage 3A) dan service worker (Stage 11) belum ada.
import React from 'react';
import ReactDOM from 'react-dom/client';
import './styles/fonts.css';
import './styles/mockup.css';
import App from './App';

ReactDOM.createRoot(document.getElementById('root') as HTMLElement).render(
  <React.StrictMode>
    <App />
  </React.StrictMode>,
);
