import {
  type CommandId,
  DEFAULT_SHORTCUT_BINDINGS,
  type ShortcutOverrides,
} from '@/schemas/dotfiles-defaults';

const MOD_KEYS = new Set(['Control', 'Alt', 'Shift', 'Meta']);

export function normalizeShortcutFromEvent(e: KeyboardEvent): string | null {
  if (MOD_KEYS.has(e.key)) return null;
  const code = e.code ?? '';
  const mainKey =
    code.startsWith('Digit') && code.length === 6
      ? code.slice(5)
      : code.startsWith('Key') && code.length === 4
        ? code.slice(3).toUpperCase()
        : e.key === ' '
          ? 'Space'
          : e.key.length === 1
            ? e.key.toUpperCase()
            : e.key;

  const hasCtrl = e.ctrlKey || e.metaKey;
  if (!hasCtrl && !e.altKey && (e.key === '?' || e.key === '/')) {
    return e.key;
  }

  return `${hasCtrl ? 'Ctrl+' : ''}${e.altKey ? 'Alt+' : ''}${e.shiftKey ? 'Shift+' : ''}${mainKey}`;
}

export function resolveShortcutBinding(
  id: CommandId,
  overrides?: ShortcutOverrides,
): string | null {
  if (overrides && Object.hasOwn(overrides, id)) {
    return overrides[id] ?? null;
  }
  return DEFAULT_SHORTCUT_BINDINGS[id];
}

export function matchShortcutEvent(
  e: KeyboardEvent,
  binding: string | null | undefined,
): boolean {
  if (!binding) return false;
  const normalized = normalizeShortcutFromEvent(e);
  return Boolean(
    normalized && normalized.toLowerCase() === binding.trim().toLowerCase(),
  );
}
