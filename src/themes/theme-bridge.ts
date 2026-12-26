/**
 * Theme-to-Sandbox Bridge Hook (`src/themes/theme-bridge.ts`).
 *
 * Notifies listeners (and triggers sandbox `omt:theme` broadcasts when active)
 * whenever overridden `--omt-*` tokens are applied or previewed on `:root`.
 */

type ThemeBridgeListener = (doc: Document) => void;

const listeners = new Set<ThemeBridgeListener>();
let previewRevision = 0;

export function getPreviewRevision(): number {
  return previewRevision;
}

export function subscribeThemeBridgeUpdates(listener: ThemeBridgeListener): () => void {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

export function notifyThemeBridgeUpdated(doc: Document): void {
  for (const listener of listeners) {
    try {
      listener(doc);
    } catch {
      // Isolate subscriber errors
    }
  }
}

/**
 * Live 60fps preview helper for L1 Style Lab sliders: sets a single `--omt-*`
 * property on `:root`, enables slot bindings, and notifies sandbox listeners.
 */
export function previewRootTokenOverride(
  token: string,
  value: string | null,
  doc: Document = document,
): void {
  if (!token.startsWith('--omt-')) return;
  const root = doc.documentElement;
  if (value === null || value.trim() === '') {
    root.style.removeProperty(token);
  } else {
    root.style.setProperty(token, value.trim());
    root.dataset.omtHasOverrides = 'true';
  }
  previewRevision += 1;
  notifyThemeBridgeUpdated(doc);
}
