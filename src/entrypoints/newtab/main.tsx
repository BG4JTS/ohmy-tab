import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import '@/styles/globals.css';
import { NewTabApp } from './NewTabApp';

const container = document.getElementById('root');
if (!container) {
  throw new Error('Missing #root mount element in newtab/index.html');
}

createRoot(container).render(
  <StrictMode>
    <NewTabApp />
  </StrictMode>,
);
