import '@testing-library/jest-dom/vitest';
import { beforeEach } from 'vitest';
import { DEFAULT_DOTFILES } from '@/schemas/dotfiles';
import { useSettingsStore } from '@/stores/use-settings-store';

beforeEach(() => {
  localStorage.clear();
  document.documentElement.removeAttribute('style');
  document.documentElement.dataset.paradigm = 'zen-bento';
  document.documentElement.dataset.mode = 'dark';
  const existingCustomStyle = document.getElementById('omt-custom-css');
  existingCustomStyle?.remove();
  useSettingsStore.setState({ ...DEFAULT_DOTFILES });
});
