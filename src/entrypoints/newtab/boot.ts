/**
 * Zero-FOUC L1 Synchronous Boot Script (< 1KB).
 * Executes prior to React hydration so Frame 1 (< 16ms) renders the user's exact
 * Zen Bento or Google Material Design 3 HCT tonal palette without any flash.
 */
(function bootOhMyTabL1Theme() {
  try {
    const raw = localStorage.getItem('omt:l1:theme-snapshot');
    if (!raw) return;

    const snapshot = JSON.parse(raw) as {
      paradigm?: string;
      resolvedMode?: string;
      tokens?: Record<string, string>;
      customCss?: string;
    };

    const root = document.documentElement;
    if (snapshot.paradigm) {
      root.dataset.paradigm = snapshot.paradigm;
    }
    if (snapshot.resolvedMode) {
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
