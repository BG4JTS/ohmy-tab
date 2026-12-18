import {
  ArrowClockwise,
  ArrowCounterClockwise,
  CaretDown,
  CaretRight,
  Code,
  Crosshair,
  Sparkle,
} from '@phosphor-icons/react';
import { useCallback, useMemo, useState } from 'react';
import { TokenControlRow } from '@/components/style-editor/TokenControlRow';
import type { NoParamMessageKey } from '@/i18n/types';
import { useI18n } from '@/i18n/use-i18n';
import { useSettingsStore } from '@/stores/use-settings-store';
import { useStyleEditorStore } from '@/stores/use-style-editor-store';
import { encodeScopedTokenKey, parseScopedTokenKey } from '@/themes/style-compiler';
import {
  STYLE_CONTROL_GROUPS,
  type StyleControlGroupId,
} from '@/themes/style-controls-catalog';
import { STYLE_RECIPES, type StyleRecipe } from '@/themes/style-recipes';
import type { StyleTokenVar, TokenOverrideScope } from '@/themes/types';
import { Badge, Button, IconButton, SegmentedControl } from '@/ui';

const SCOPES: readonly TokenOverrideScope[] = ['all', 'light', 'dark'];

export function CustomizeTab() {
  const { t } = useI18n('style-editor');
  const tokenOverrides = useSettingsStore((s) => s.theme.tokenOverrides ?? {});
  const elementStyles = useSettingsStore((s) => s.theme.elementStyles ?? []);
  const customCss = useSettingsStore((s) => s.theme.customCss);
  const setTokenOverride = useSettingsStore((s) => s.setTokenOverride);
  const resetTokenOverrides = useSettingsStore((s) => s.resetTokenOverrides);
  const applyThemePatch = useSettingsStore((s) => s.applyThemePatch);

  const activeScope = useStyleEditorStore((s) => s.activeScope);
  const setActiveScope = useStyleEditorStore((s) => s.setActiveScope);
  const startPicker = useStyleEditorStore((s) => s.startPicker);
  const openProCss = useStyleEditorStore((s) => s.openProCss);
  const pastCount = useStyleEditorStore((s) => s.past.length);
  const futureCount = useStyleEditorStore((s) => s.future.length);
  const pushHistory = useStyleEditorStore((s) => s.pushHistory);
  const undo = useStyleEditorStore((s) => s.undo);
  const redo = useStyleEditorStore((s) => s.redo);

  const [expanded, setExpanded] = useState<Record<StyleControlGroupId, boolean>>({
    omnibar: true,
    clock: false,
    'cards-grid': true,
    'dock-motion': false,
    'colors-typography': false,
  });

  const captureSnapshot = useCallback(
    () => ({
      tokenOverrides: { ...(useSettingsStore.getState().theme.tokenOverrides ?? {}) },
      elementStyles: [...(useSettingsStore.getState().theme.elementStyles ?? [])],
      customCss: useSettingsStore.getState().theme.customCss,
    }),
    [],
  );

  const handleTokenCommit = useCallback(
    (token: StyleTokenVar, value: string | null) => {
      pushHistory(captureSnapshot());
      setTokenOverride(token, value, activeScope);
    },
    [activeScope, captureSnapshot, pushHistory, setTokenOverride],
  );

  const handleGroupReset = useCallback(
    (tokens: readonly StyleTokenVar[]) => {
      pushHistory(captureSnapshot());
      resetTokenOverrides(tokens, activeScope);
    },
    [activeScope, captureSnapshot, pushHistory, resetTokenOverrides],
  );

  const handleResetAll = useCallback(() => {
    pushHistory(captureSnapshot());
    applyThemePatch({
      tokenOverrides: {},
      elementStyles: [],
      customCss: '',
    });
  }, [applyThemePatch, captureSnapshot, pushHistory]);

  const handleUndo = useCallback(() => {
    const prev = undo(captureSnapshot());
    if (prev) applyThemePatch(prev);
  }, [applyThemePatch, captureSnapshot, undo]);

  const handleRedo = useCallback(() => {
    const next = redo(captureSnapshot());
    if (next) applyThemePatch(next);
  }, [applyThemePatch, captureSnapshot, redo]);

  const handleApplyRecipe = useCallback(
    (recipe: StyleRecipe) => {
      pushHistory(captureSnapshot());
      applyThemePatch({
        tokenOverrides: { ...recipe.tokenOverrides },
        elementStyles: [...recipe.elementStyles],
        customCss: recipe.customCss,
      });
    },
    [applyThemePatch, captureSnapshot, pushHistory],
  );

  const modifiedCount = useMemo(() => {
    const tokenCount = Object.keys(tokenOverrides).length;
    const ruleCount = elementStyles.length;
    const cssCount = customCss.trim().length > 0 ? 1 : 0;
    return tokenCount + ruleCount + cssCount;
  }, [tokenOverrides, elementStyles, customCss]);

  const scopeOptions = SCOPES.map((sc) => ({
    value: sc,
    label: t(`styleEditor.scope.${sc}` as NoParamMessageKey<'style-editor'>),
  }));

  return (
    <div className="flex flex-col gap-4">
      {/* Quick launch L2 Click-to-Style & L3 Pro CSS Studio */}
      <div className="grid grid-cols-2 gap-2">
        <Button size="sm" variant="tonal" onClick={startPicker}>
          <Crosshair size={14} aria-hidden="true" />
          {t('styleEditor.launchPicker')}
        </Button>
        <Button size="sm" variant="secondary" onClick={openProCss}>
          <Code size={14} aria-hidden="true" />
          {t('styleEditor.launchProCss')}
        </Button>
      </div>

      {/* Scope switcher + Undo/Redo + Modified count */}
      <section className="flex flex-col gap-2">
        <div className="flex items-center justify-between gap-2">
          <span className="text-xs font-semibold uppercase tracking-wider opacity-75">
            {t('styleEditor.scope.label')}
          </span>
          <div className="flex items-center gap-1">
            {modifiedCount > 0 ? (
              <Badge tone="primary" size="sm">
                {t('styleEditor.modifiedCount', { count: modifiedCount })}
              </Badge>
            ) : null}
            <IconButton
              size="sm"
              variant="ghost"
              aria-label={t('styleEditor.undo')}
              disabled={pastCount === 0}
              onClick={handleUndo}
            >
              <ArrowCounterClockwise size={13} aria-hidden="true" />
            </IconButton>
            <IconButton
              size="sm"
              variant="ghost"
              aria-label={t('styleEditor.redo')}
              disabled={futureCount === 0}
              onClick={handleRedo}
            >
              <ArrowClockwise size={13} aria-hidden="true" />
            </IconButton>
          </div>
        </div>

        <SegmentedControl
          options={scopeOptions}
          value={activeScope}
          onChange={setActiveScope}
          ariaLabel={t('styleEditor.scope.label')}
          size="sm"
          fullWidth
        />
      </section>

      {/* Quick Style Recipes */}
      <section className="flex flex-col gap-2">
        <div className="flex items-center justify-between">
          <span className="flex items-center gap-1 text-xs font-semibold uppercase tracking-wider opacity-75">
            <Sparkle size={12} aria-hidden="true" />
            {t('styleEditor.recipes.title')}
          </span>
          {modifiedCount > 0 ? (
            <Button size="sm" variant="ghost" onClick={handleResetAll}>
              {t('styleEditor.resetAll')}
            </Button>
          ) : null}
        </div>
        <div className="grid grid-cols-2 gap-1.5">
          {STYLE_RECIPES.map((recipe) => (
            <button
              key={recipe.id}
              type="button"
              onClick={() => handleApplyRecipe(recipe)}
              className="omt-btn omt-btn-secondary flex-col items-start gap-0.5 px-2.5 py-2 text-left"
            >
              <span className="text-xs font-semibold">
                {t(recipe.nameKey as NoParamMessageKey<'style-editor'>)}
              </span>
              <span className="line-clamp-1 text-[10px] font-normal opacity-75">
                {t(recipe.descKey as NoParamMessageKey<'style-editor'>)}
              </span>
            </button>
          ))}
        </div>
      </section>

      {/* 5 Collapsible Control Groups */}
      <div className="flex flex-col gap-2.5">
        {STYLE_CONTROL_GROUPS.map((group) => {
          const isOpen = expanded[group.id];
          const groupTokens = group.controls.map((c) => c.token);
          const groupModCount = group.controls.reduce((acc, ctrl) => {
            const scopedKey = encodeScopedTokenKey(ctrl.token, activeScope);
            return acc + (tokenOverrides[scopedKey] !== undefined ? 1 : 0);
          }, 0);

          return (
            <section
              key={group.id}
              className="rounded-xl border"
              style={{
                borderColor: 'var(--omt-outline-variant)',
                backgroundColor: 'var(--omt-surface-low)',
              }}
            >
              <div className="flex items-center justify-between px-3 py-2">
                <button
                  type="button"
                  onClick={() =>
                    setExpanded((prev) => ({ ...prev, [group.id]: !prev[group.id] }))
                  }
                  aria-expanded={isOpen}
                  className="flex flex-1 items-center gap-1.5 text-left text-xs font-semibold"
                >
                  {isOpen ? (
                    <CaretDown size={13} aria-hidden="true" />
                  ) : (
                    <CaretRight size={13} aria-hidden="true" />
                  )}
                  <span>{t(group.titleKey as NoParamMessageKey<'style-editor'>)}</span>
                  {groupModCount > 0 ? (
                    <Badge tone="primary" size="sm">
                      {groupModCount}
                    </Badge>
                  ) : null}
                </button>
                {groupModCount > 0 ? (
                  <Button
                    size="sm"
                    variant="ghost"
                    onClick={() => handleGroupReset(groupTokens)}
                  >
                    {t('styleEditor.resetGroup')}
                  </Button>
                ) : null}
              </div>

              {isOpen ? (
                <div className="flex flex-col gap-2 px-2.5 pb-2.5">
                  {group.controls.map((ctrl) => {
                    const scopedKey = encodeScopedTokenKey(ctrl.token, activeScope);
                    const directVal = tokenOverrides[scopedKey];
                    const fallbackAllVal =
                      activeScope !== 'all' ? tokenOverrides[ctrl.token] : undefined;
                    const resolvedVal = directVal ?? fallbackAllVal;
                    const parsedHasAny = Object.keys(tokenOverrides).some((k) => {
                      const parsed = parseScopedTokenKey(k);
                      return (
                        parsed?.token === ctrl.token && parsed.scope === activeScope
                      );
                    });

                    return (
                      <TokenControlRow
                        key={`${group.id}-${ctrl.token}-${activeScope}`}
                        control={ctrl}
                        value={resolvedVal}
                        isModified={parsedHasAny}
                        onCommit={handleTokenCommit}
                      />
                    );
                  })}
                </div>
              ) : null}
            </section>
          );
        })}
      </div>
    </div>
  );
}

export default CustomizeTab;
