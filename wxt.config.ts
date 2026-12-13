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
    icons: {
      16: 'icon/16.png',
      32: 'icon/32.png',
      48: 'icon/48.png',
      128: 'icon/128.png',
    },
  },
  vite: () => ({
    plugins: [tailwindcss(), pureMaterialColorUtilities()],
    build: {
      target: 'esnext',
    },
  }),
  hooks: {
    'vite:build:extendConfig': (_entrypoints, viteConfig) => {
      // Only apply vendor chunk splitting to multi-page HTML builds (e.g. newtab),
      // never to IIFE library builds (dev-reload background or content scripts)
      // where Vite 8 / Rolldown disables codeSplitting.
      if (viteConfig.build?.lib) {
        return;
      }
      viteConfig.build ??= {};
      viteConfig.build.rollupOptions ??= {};
      const existingOutput = viteConfig.build.rollupOptions.output;
      if (!Array.isArray(existingOutput)) {
        viteConfig.build.rollupOptions.output = {
          ...existingOutput,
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
        };
      }
    },
  },
});
