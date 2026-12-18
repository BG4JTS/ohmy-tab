import {
  Code,
  DotsSixVertical,
  Eye,
  Trash,
  WarningCircle,
  X,
} from '@phosphor-icons/react';
import { useCallback, useMemo, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { useI18n } from '@/i18n/use-i18n';
import type { StylePackDocument } from '@/schemas/dotfiles-defaults';
import { MAX_CUSTOM_CSS_LENGTH } from '@/schemas/theme-style';
import { useSettingsStore } from '@/stores/use-settings-store';
import { useStyleEditorStore } from '@/stores/use-style-editor-store';
import { diagnoseCustomCss } from '@/themes/css-sanitizer';
import { compileElementStyleRules } from '@/themes/style-compiler';
import type { StyleRecipe } from '@/themes/style-recipes';
import { Badge, Button, IconButton } from '@/ui';
import {
  type AutocompleteItem,
  buildAutocompleteItems,
  CssAutocompleteMenu,
  detectCssAutocompleteContext,
} from './CssAutocompleteMenu';
import { ProCssToolbar } from './ProCssToolbar';

export function ProCssStudio() {
  const { t } = useI18n('style-editor');
  const proCssOpen = useStyleEditorStore((s) => s.proCssOpen);
  const proCssPos = useStyleEditorStore((s) => s.proCssPos);
  const proCssSize = useStyleEditorStore((s) => s.proCssSize);
  const closeProCss = useStyleEditorStore((s) => s.closeProCss);
  const setProCssPos = useStyleEditorStore((s) => s.setProCssPos);
  const pushHistory = useStyleEditorStore((s) => s.pushHistory);

  const theme = useSettingsStore((s) => s.theme);
  const setCustomCss = useSettingsStore((s) => s.setCustomCss);
  const applyThemePatch = useSettingsStore((s) => s.applyThemePatch);
  const applyStylePack = useSettingsStore((s) => s.applyStylePack);

  const [caret, setCaret] = useState(0);
  const [acIndex, setAcIndex] = useState(0);
  const [showCompiled, setShowCompiled] = useState(false);

  const textareaRef = useRef<HTMLTextAreaElement | null>(null);
  const dragOffsetRef = useRef<{ dx: number; dy: number } | null>(null);

  const diagnostics = useMemo(
    () => diagnoseCustomCss(theme.customCss),
    [theme.customCss],
  );
  const compiledElementCss = useMemo(
    () => compileElementStyleRules(theme.elementStyles),
    [theme.elementStyles],
  );
  const acContext = useMemo(
    () => detectCssAutocompleteContext(theme.customCss, caret),
    [theme.customCss, caret],
  );
  const acItems = useMemo(() => buildAutocompleteItems(acContext), [acContext]);
  const lineNumbersText = useMemo(() => {
    const count = Math.max(1, theme.customCss.split('\n').length);
    return Array.from({ length: count }, (_, idx) => String(idx + 1)).join('\n');
  }, [theme.customCss]);

  const pushCurrentHistory = () =>
    pushHistory({
      tokenOverrides: { ...(theme.tokenOverrides ?? {}) },
      elementStyles: [...(theme.elementStyles ?? [])],
      customCss: theme.customCss,
    });

  const handleSelectAutocomplete = useCallback(
    (item: AutocompleteItem) => {
      if (!acContext) return;
      const next =
        theme.customCss.slice(0, acContext.replaceStart) +
        item.insertText +
        theme.customCss.slice(caret);
      const nextCaret = acContext.replaceStart + item.insertText.length;
      setCustomCss(next);
      setCaret(nextCaret);
      setAcIndex(0);
      requestAnimationFrame(() => {
        textareaRef.current?.setSelectionRange(nextCaret, nextCaret);
      });
    },
    [acContext, caret, setCustomCss, theme.customCss],
  );

  const handleKeyDown = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
    if (acItems.length > 0) {
      if (e.key === 'ArrowDown') {
        e.preventDefault();
        setAcIndex((i) => (i + 1) % acItems.length);
        return;
      }
      if (e.key === 'ArrowUp') {
        e.preventDefault();
        setAcIndex((i) => (i - 1 + acItems.length) % acItems.length);
        return;
      }
      if (e.key === 'Enter' || e.key === 'Tab') {
        e.preventDefault();
        const chosen = acItems[acIndex] ?? acItems[0];
        if (chosen) handleSelectAutocomplete(chosen);
        return;
      }
      if (e.key === 'Escape') {
        e.preventDefault();
        setCaret(0);
        return;
      }
    }

    if (e.key === 'Tab') {
      e.preventDefault();
      const el = e.currentTarget;
      const start = el.selectionStart;
      const end = el.selectionEnd;
      const next = `${theme.customCss.slice(0, start)}  ${theme.customCss.slice(end)}`;
      setCustomCss(next);
      const nextPos = start + 2;
      setCaret(nextPos);
      requestAnimationFrame(() => el.setSelectionRange(nextPos, nextPos));
    }
  };

  const handleEjectCompiled = () => {
    if (!compiledElementCss) return;
    pushCurrentHistory();
    const merged = [compiledElementCss, theme.customCss.trim()]
      .filter(Boolean)
      .join('\n\n');
    applyThemePatch({ elementStyles: [], customCss: merged });
    setShowCompiled(false);
  };

  const handleApplyRecipe = (recipe: StyleRecipe) => {
    pushCurrentHistory();
    applyThemePatch({
      tokenOverrides: { ...recipe.tokenOverrides },
      elementStyles: [...recipe.elementStyles],
      customCss: recipe.customCss,
    });
  };

  const handleImportPack = (pack: StylePackDocument) => {
    pushCurrentHistory();
    applyStylePack(pack);
  };

  const handleDragStart = (e: React.PointerEvent<HTMLDivElement>) => {
    e.currentTarget.setPointerCapture(e.pointerId);
    dragOffsetRef.current = {
      dx: e.clientX - proCssPos.x,
      dy: e.clientY - proCssPos.y,
    };
  };

  const handleDragMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!dragOffsetRef.current) return;
    const maxX = Math.max(16, window.innerWidth - 360);
    const maxY = Math.max(16, window.innerHeight - 120);
    setProCssPos({
      x: Math.max(8, Math.min(maxX, e.clientX - dragOffsetRef.current.dx)),
      y: Math.max(8, Math.min(maxY, e.clientY - dragOffsetRef.current.dy)),
    });
  };

  if (!proCssOpen || typeof document === 'undefined') return null;

  const usedKb = (theme.customCss.length / 1024).toFixed(1);
  const maxKb = (MAX_CUSTOM_CSS_LENGTH / 1024).toFixed(0);

  return createPortal(
    <section
      data-omt-chrome="true"
      aria-label={t('styleEditor.pro.title')}
      className="omt-overlay-surface omt-z-inspector fixed flex flex-col gap-2.5 overflow-hidden rounded-2xl p-3.5 shadow-2xl"
      style={{
        left: `${proCssPos.x}px`,
        top: `${proCssPos.y}px`,
        width: `${Math.min(proCssSize.width, window.innerWidth - 16)}px`,
        height: `${Math.min(proCssSize.height, window.innerHeight - 16)}px`,
        resize: 'both',
      }}
    >
      <div
        onPointerDown={handleDragStart}
        onPointerMove={handleDragMove}
        onPointerUp={() => {
          dragOffsetRef.current = null;
        }}
        className="flex cursor-grab items-center justify-between gap-2 select-none active:cursor-grabbing"
      >
        <div className="flex items-center gap-1.5">
          <DotsSixVertical size={15} className="opacity-60" aria-hidden="true" />
          <Code size={15} style={{ color: 'var(--omt-primary)' }} aria-hidden="true" />
          <h3 className="text-xs font-semibold">{t('styleEditor.pro.title')}</h3>
          <Badge tone="secondary" size="sm">
            {t('styleEditor.pro.quota', { used: usedKb, max: maxKb })}
          </Badge>
        </div>
        <div className="flex items-center gap-1">
          <Button size="sm" variant="ghost" onClick={() => setShowCompiled((v) => !v)}>
            <Eye size={12} aria-hidden="true" />
            {t('styleEditor.pro.viewCompiled')}
          </Button>
          <IconButton
            size="sm"
            variant="ghost"
            aria-label="Close"
            onClick={closeProCss}
          >
            <X size={13} aria-hidden="true" />
          </IconButton>
        </div>
      </div>

      <ProCssToolbar
        theme={theme}
        onApplyRecipe={handleApplyRecipe}
        onImportPack={handleImportPack}
      />

      {showCompiled ? (
        <div className="flex min-h-0 flex-1 flex-col gap-2">
          <pre
            className="min-h-0 flex-1 overflow-auto rounded-xl border p-2.5 font-mono text-xs"
            style={{
              backgroundColor: 'var(--omt-surface-lowest)',
              borderColor: 'var(--omt-outline-variant)',
            }}
          >
            {[compiledElementCss, theme.customCss].filter(Boolean).join('\n\n') ||
              '/* empty */'}
          </pre>
          {compiledElementCss ? (
            <Button size="sm" variant="tonal" onClick={handleEjectCompiled}>
              {t('styleEditor.pro.ejectCompiled')}
            </Button>
          ) : null}
        </div>
      ) : (
        <div className="relative flex min-h-0 flex-1 flex-col gap-1.5">
          <div
            className="flex min-h-0 flex-1 overflow-hidden rounded-xl border"
            style={{
              backgroundColor: 'var(--omt-surface-lowest)',
              borderColor: 'var(--omt-outline-variant)',
            }}
          >
            <pre
              aria-hidden="true"
              className="m-0 select-none overflow-hidden border-r px-2 py-2 text-right font-mono text-[11px] leading-5 opacity-45"
              style={{ borderColor: 'var(--omt-outline-variant)' }}
            >
              {lineNumbersText}
            </pre>
            <textarea
              ref={textareaRef}
              value={theme.customCss}
              maxLength={MAX_CUSTOM_CSS_LENGTH}
              spellCheck={false}
              aria-label={t('styleEditor.pro.title')}
              onChange={(e) => {
                setCustomCss(e.target.value);
                setCaret(e.target.selectionStart ?? e.target.value.length);
                setAcIndex(0);
              }}
              onClick={(e) => setCaret(e.currentTarget.selectionStart ?? 0)}
              onKeyUp={(e) => setCaret(e.currentTarget.selectionStart ?? 0)}
              onKeyDown={handleKeyDown}
              className="min-h-0 flex-1 resize-none bg-transparent p-2 font-mono text-xs leading-5 outline-none"
            />
          </div>
          {acItems.length > 0 ? (
            <CssAutocompleteMenu
              items={acItems}
              activeIndex={acIndex}
              onSelect={handleSelectAutocomplete}
            />
          ) : null}
        </div>
      )}

      <div className="flex items-center justify-between gap-2 text-[11px]">
        <div className="flex min-w-0 items-center gap-1.5">
          {diagnostics.length === 0 ? (
            <Badge tone="primary" size="sm">
              {t('styleEditor.pro.diagnosticsOk')}
            </Badge>
          ) : (
            <>
              <Badge tone="danger" size="sm">
                <WarningCircle size={11} aria-hidden="true" />
                {t('styleEditor.pro.diagnosticsCount', { count: diagnostics.length })}
              </Badge>
              <span className="truncate opacity-80">
                L{diagnostics[0]?.line}: {diagnostics[0]?.message}
              </span>
            </>
          )}
        </div>
        {theme.customCss.length > 0 ? (
          <Button size="sm" variant="ghost" onClick={() => setCustomCss('')}>
            <Trash size={12} aria-hidden="true" />
            {t('styleEditor.pro.clearCss')}
          </Button>
        ) : null}
      </div>
    </section>,
    document.body,
  );
}

export default ProCssStudio;
