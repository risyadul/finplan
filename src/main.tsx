import React from 'react';
import ReactDOM from 'react-dom/client';
import App from './App';
import './index.css';
import { readStoredTheme } from '@/store/app-store';
import { applyTheme } from '@/hooks/useTheme';

// Apply theme before first paint to avoid a flash of the wrong theme.
applyTheme(readStoredTheme());

ReactDOM.createRoot(document.getElementById('root')!).render(
  <React.StrictMode>
    <App />
  </React.StrictMode>,
);
