import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import App from './App';
import './index.css';
import { initTheme } from './tma/theme';
import { initViewport } from './tma/viewport';
import { initTelegram } from './tma/webApp';

// Before the first render, so the app never flashes in the wrong theme or size
initTelegram();
initTheme();
initViewport();

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App />
  </StrictMode>,
);
