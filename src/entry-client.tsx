import React, { StrictMode } from 'react';
import { createRoot, hydrateRoot } from 'react-dom/client';
import App from './App';
import './index.css';

const rootEl = document.getElementById('root')!;
const pathname = window.location.pathname;

const app = (
  <StrictMode>
    <App pathname={pathname} />
  </StrictMode>
);

if (rootEl.firstElementChild !== null) {
  hydrateRoot(rootEl, app);
} else {
  createRoot(rootEl).render(app);
}
