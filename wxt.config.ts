import tailwindcss from '@tailwindcss/vite';
import type { Plugin } from 'vite';
import { defineConfig } from 'wxt';

/**
 * Marks @material/material-color-utilities pure ESM modules as side-effect-free
 * so Vite/Rolldown tree-shakes unused image quantizers and unused scheme classes.
 */
function pureMaterialColorUtilities(): Plugin {
  return {
    name: 'omt:pure-material-color-utilities',
    transform(_code, id) {
      if (id.includes('material-color-utilities')) {
        return { moduleSideEffects: false };
      }
      return null;
    },
  };
}

export default defineConfig({
  srcDir: 'src',
  modules: ['@wxt-dev/module-react'],
  manifest: {
    name: 'OhMyTab',
    short_name: 'OhMyTab',
    description:
      'Lightweight, open-source New Tab for Chrome & Edge with Multi-Paradigm Themes & Material Design 3.',
    permissions: ['storage', 'unlimitedStorage'],
    optional_permissions: ['bookmarks', 'topSites', 'favicon'],
  },
  vite: () => ({
    plugins: [tailwindcss(), pureMaterialColorUtilities()],
    build: {
      target: 'esnext',
      rollupOptions: {
        output: {
          manualChunks(id) {
            if (id.includes('material-color-utilities')) {
              return 'm3-color-engine';
            }
            if (
              id.includes('node_modules/react-dom') ||
              id.includes('node_modules/react/')
            ) {
              return 'react-vendor';
            }
            return undefined;
          },
        },
      },
    },
  }),
});
