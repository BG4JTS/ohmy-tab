/**
 * Zero-FOUC L1 Synchronous Boot Script (< 1KB).
 * Loaded via a classic <script src="/boot.js"> in <head> so Frame 1 (< 16ms)
 * paints the user's exact Zen Bento, Terminal Mono, or Google Material Design 3
 * HCT tonal palette before CSS/React hydration without any flash.
 */
(() => {
  try {
    const raw = localStorage.getItem('omt:l1:theme-snapshot');
    if (!raw) return;

    const snapshot = JSON.parse(raw);
    if (!snapshot || typeof snapshot !== 'object') return;

    const root = document.documentElement;
    if (typeof snapshot.paradigm === 'string' && snapshot.paradigm) {
      root.dataset.paradigm = snapshot.paradigm;
    }
    if (typeof snapshot.resolvedMode === 'string' && snapshot.resolvedMode) {
      root.dataset.mode = snapshot.resolvedMode;
    }
    if (snapshot.tokens && typeof snapshot.tokens === 'object') {
      for (const [key, value] of Object.entries(snapshot.tokens)) {
        if (key.startsWith('--omt-') && typeof value === 'string') {
          root.style.setProperty(key, value);
        }
      }
    }
    if (typeof snapshot.customCss === 'string' && snapshot.customCss.trim()) {
      const style = document.createElement('style');
      style.id = 'omt-custom-css';
      style.textContent = snapshot.customCss;
      document.head.appendChild(style);
    }
  } catch {
    // Fallback gracefully to globals.css baseline tokens
  }
})();
