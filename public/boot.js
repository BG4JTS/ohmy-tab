(() => {
  try {
    let safe = 0;
    try {
      const k = 'omt:safe-style';
      if (location.search.includes('safe-style=1')) {
        sessionStorage.setItem(k, '1');
        safe = 1;
      } else safe = sessionStorage.getItem(k) === '1' ? 1 : 0;
    } catch {}
    const s = JSON.parse(localStorage.getItem('omt:l1:theme-snapshot') || '');
    if (!s || typeof s !== 'object') return;
    const r = document.documentElement;
    if (s.paradigm) r.dataset.paradigm = s.paradigm;
    if (s.resolvedMode) r.dataset.mode = s.resolvedMode;
    const set = (o) => {
      let n = 0;
      for (const [k, v] of Object.entries(o || {})) {
        if (k.startsWith('--omt-') && typeof v === 'string' && v) {
          r.style.setProperty(k, v);
          n++;
        }
      }
      return n;
    };
    set(safe && s.baseTokens ? s.baseTokens : s.tokens);
    if (safe) return;
    const ov = set(s.tokenOverrides);
    const css = (typeof s.compiledCss === 'string' ? s.compiledCss : s.customCss) || '';
    if (ov || css.trim()) r.dataset.omtHasOverrides = 'true';
    if (css.trim()) {
      const el = document.createElement('style');
      el.id = 'omt-custom-css';
      el.textContent = css;
      document.head.appendChild(el);
    }
  } catch {}
})();
