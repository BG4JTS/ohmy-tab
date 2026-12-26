import '@testing-library/jest-dom/vitest';
import { beforeEach } from 'vitest';
import { DEFAULT_DOTFILES } from '@/schemas/dotfiles';
import { syncDebugDocumentAttributes, useDebugStore } from '@/stores/use-debug-store';
import { useSettingsStore } from '@/stores/use-settings-store';
import { clearPipelineCache } from '@/widgets/declarative/data-pipeline';

beforeEach(() => {
  localStorage.clear();
  clearPipelineCache();
  document.documentElement.removeAttribute('style');
  document.documentElement.dataset.paradigm = 'zen-bento';
  document.documentElement.dataset.mode = 'dark';
  syncDebugDocumentAttributes(false, false);
  const existingCustomStyle = document.getElementById('omt-custom-css');
  existingCustomStyle?.remove();
  useSettingsStore.setState({ ...DEFAULT_DOTFILES });
  useDebugStore.setState({
    enabled: false,
    showGridOverlay: false,
    verboseConsole: false,
    panelOpen: false,
    logs: [],
  });
});
