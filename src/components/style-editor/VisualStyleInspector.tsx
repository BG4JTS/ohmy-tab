import { Crosshair, DotsSixVertical, Trash, X } from '@phosphor-icons/react';
import { useCallback, useMemo } from 'react';
import { createPortal } from 'react-dom';
import type { NoParamMessageKey } from '@/i18n/types';
import { useI18n } from '@/i18n/use-i18n';
import { useSettingsStore } from '@/stores/use-settings-store';
import { useStyleEditorStore } from '@/stores/use-style-editor-store';
import type { OmtPartId } from '@/themes/omt-parts';
import {
  buildElementRuleSelector,
  type ElementPseudoState,
  type ElementStyleScope,
} from '@/themes/style-compiler';
import type { TokenOverrideScope } from '@/themes/types';
import { Button, IconButton, SegmentedControl } from '@/ui';
import { CssDeclarationsEditor } from './CssDeclarationsEditor';
import { InspectorQuickSliders } from './InspectorQuickSliders';
import { SlotContentEditor } from './SlotContentEditor';
import { useFloatingDrag } from './use-floating-drag';

const PSEUDO_OPTIONS: readonly ElementPseudoState[] = [
  'default',
  ':hover',
  ':focus-within',
  ':active',
];
const MODE_OPTIONS: readonly TokenOverrideScope[] = ['all', 'light', 'dark'];
const COMPUTED_SAMPLE_PROPS = [
  'border-radius',
  'opacity',
  'padding',
  'backdrop-filter',
  'background-color',
  'color',
] as const;

export function VisualStyleInspector() {
  const { t } = useI18n('style-editor');
  const inspectorOpen = useStyleEditorStore((s) => s.inspectorOpen);
  const selectedTarget = useStyleEditorStore((s) => s.selectedTarget);
  const inspectorScope = useStyleEditorStore((s) => s.inspectorScope);
  const inspectorPseudo = useStyleEditorStore((s) => s.inspectorPseudo);
  const inspectorMode = useStyleEditorStore((s) => s.inspectorMode);
  const inspectorTab = useStyleEditorStore((s) => s.inspectorTab);
  const inspectorPos = useStyleEditorStore((s) => s.inspectorPos);

  const selectPickedTarget = useStyleEditorStore((s) => s.selectPickedTarget);
  const setInspectorScope = useStyleEditorStore((s) => s.setInspectorScope);
  const setInspectorPseudo = useStyleEditorStore((s) => s.setInspectorPseudo);
  const setInspectorMode = useStyleEditorStore((s) => s.setInspectorMode);
  const setInspectorTab = useStyleEditorStore((s) => s.setInspectorTab);
  const setInspectorPos = useStyleEditorStore((s) => s.setInspectorPos);
  const closeInspector = useStyleEditorStore((s) => s.closeInspector);
  const startPicker = useStyleEditorStore((s) => s.startPicker);
  const openProCss = useStyleEditorStore((s) => s.openProCss);

  const elementStyles = useSettingsStore((s) => s.theme.elementStyles ?? []);
  const upsertElementStyle = useSettingsStore((s) => s.upsertElementStyle);
  const removeElementStyle = useSettingsStore((s) => s.removeElementStyle);

  const dragHandlers = useFloatingDrag(inspectorPos, setInspectorPos);

  const targetId =
    inspectorScope === 'item'
      ? selectedTarget?.itemId
      : inspectorScope === 'widget-type'
        ? selectedTarget?.widgetId
        : undefined;

  const activeSelector = selectedTarget
    ? buildElementRuleSelector({
        part: selectedTarget.part,
        scope: inspectorScope,
        targetId,
        pseudo: inspectorPseudo,
        mode: inspectorMode,
      })
    : '';

  const ruleId = selectedTarget
    ? `rule-${selectedTarget.part}-${inspectorScope}-${targetId ?? 'any'}-${inspectorPseudo}-${inspectorMode}`
        .replace(/[^a-zA-Z0-9_-]/g, '_')
        .slice(0, 64)
    : '';

  const currentRule = useMemo(
    () => elementStyles.find((r) => r.id === ruleId),
    [elementStyles, ruleId],
  );

  const declarations = currentRule?.styles ?? {};

  const commitDeclarations = useCallback(
    (nextStyles: Record<string, string>) => {
      if (!selectedTarget || !ruleId) return;
      if (Object.keys(nextStyles).length === 0) {
        removeElementStyle(ruleId);
        return;
      }
      upsertElementStyle({
        id: ruleId,
        part: selectedTarget.part,
        selector: activeSelector,
        enabled: true,
        styles: nextStyles,
      });
    },
    [activeSelector, removeElementStyle, ruleId, selectedTarget, upsertElementStyle],
  );

  const computedSample = useMemo(() => {
    if (!selectedTarget || typeof document === 'undefined') return {};
    const el = document.querySelector(`[data-omt-part="${selectedTarget.part}"]`);
    if (!el || typeof getComputedStyle !== 'function') return {};
    const cs = getComputedStyle(el);
    const out: Record<string, string> = {};
    for (const prop of COMPUTED_SAMPLE_PROPS) {
      const val = cs.getPropertyValue(prop).trim();
      if (val) out[prop] = val;
    }
    return out;
  }, [selectedTarget]);

  if (!inspectorOpen || !selectedTarget || typeof document === 'undefined') {
    return null;
  }

  const scopeOptions: Array<{ value: ElementStyleScope; label: string }> = [
    {
      value: 'part',
      label: t('styleEditor.inspector.scopePart', { part: selectedTarget.part }),
    },
  ];
  if (selectedTarget.widgetId) {
    scopeOptions.push({
      value: 'widget-type',
      label: t('styleEditor.inspector.scopeWidgetType'),
    });
  }
  if (selectedTarget.itemId) {
    scopeOptions.push({
      value: 'item',
      label: t('styleEditor.inspector.scopeItem'),
    });
  }

  const handleSelectBreadcrumbPart = (part: OmtPartId) => {
    selectPickedTarget({ ...selectedTarget, part });
  };

  return createPortal(
    <aside
      data-omt-chrome="true"
      aria-label={t('styleEditor.inspector.title')}
      className="omt-overlay-surface omt-z-inspector fixed flex max-h-[82dvh] w-[360px] max-w-[94vw] flex-col gap-3 rounded-2xl p-3.5 shadow-2xl"
      style={{ left: `${inspectorPos.x}px`, top: `${inspectorPos.y}px` }}
    >
      <div
        {...dragHandlers}
        className="flex cursor-grab items-center justify-between gap-2 select-none active:cursor-grabbing"
      >
        <div className="flex items-center gap-1.5">
          <DotsSixVertical size={15} className="opacity-60" aria-hidden="true" />
          <h3 className="text-xs font-semibold">{t('styleEditor.inspector.title')}</h3>
        </div>
        <div className="flex items-center gap-1">
          <IconButton
            size="sm"
            variant="ghost"
            aria-label={t('styleEditor.inspector.pickAnother')}
            onClick={startPicker}
          >
            <Crosshair size={13} aria-hidden="true" />
          </IconButton>
          <IconButton
            size="sm"
            variant="ghost"
            aria-label="Close"
            onClick={closeInspector}
          >
            <X size={13} aria-hidden="true" />
          </IconButton>
        </div>
      </div>

      <div className="flex flex-wrap items-center gap-1 text-[11px]">
        {selectedTarget.breadcrumb.map((part, idx) => (
          <span key={part} className="flex items-center gap-1">
            {idx > 0 ? <span className="opacity-45">/</span> : null}
            <button
              type="button"
              onClick={() => handleSelectBreadcrumbPart(part)}
              className="rounded px-1.5 py-0.5 font-mono transition-colors"
              style={{
                backgroundColor:
                  part === selectedTarget.part
                    ? 'var(--omt-primary-container)'
                    : 'var(--omt-surface-lowest)',
                color:
                  part === selectedTarget.part
                    ? 'var(--omt-on-primary-container)'
                    : 'var(--omt-on-surface)',
              }}
            >
              {part}
            </button>
          </span>
        ))}
      </div>

      <SegmentedControl
        options={[
          { value: 'content' as const, label: t('styleEditor.inspector.tabContent') },
          { value: 'style' as const, label: t('styleEditor.inspector.tabStyle') },
        ]}
        value={inspectorTab}
        onChange={setInspectorTab}
        ariaLabel={t('styleEditor.inspector.title')}
        size="sm"
        fullWidth
      />

      <div className="omt-scroll flex min-h-0 flex-1 flex-col gap-3 overflow-y-auto pr-0.5">
        {inspectorTab === 'content' ? (
          <SlotContentEditor target={selectedTarget} onClose={closeInspector} />
        ) : (
          <>
            <div className="flex flex-col gap-2">
              <SegmentedControl
                options={scopeOptions}
                value={inspectorScope}
                onChange={setInspectorScope}
                ariaLabel={t('styleEditor.inspector.targetScope')}
                size="sm"
                fullWidth
              />
              <div className="grid grid-cols-2 gap-1.5">
                <SegmentedControl
                  options={PSEUDO_OPTIONS.map((p) => ({
                    value: p,
                    label:
                      p === 'default' ? t('styleEditor.inspector.pseudoDefault') : p,
                  }))}
                  value={inspectorPseudo}
                  onChange={setInspectorPseudo}
                  ariaLabel={t('styleEditor.inspector.pseudoState')}
                  size="sm"
                />
                <SegmentedControl
                  options={MODE_OPTIONS.map((m) => ({
                    value: m,
                    label: t(
                      `styleEditor.scope.${m}` as NoParamMessageKey<'style-editor'>,
                    ),
                  }))}
                  value={inspectorMode}
                  onChange={setInspectorMode}
                  ariaLabel={t('styleEditor.scope.label')}
                  size="sm"
                />
              </div>
            </div>

            <InspectorQuickSliders
              declarations={declarations}
              onSetProp={(prop, val) =>
                commitDeclarations({ ...declarations, [prop]: val })
              }
            />

            <CssDeclarationsEditor
              declarations={declarations}
              computedSample={computedSample}
              onChange={commitDeclarations}
              onJumpToProCss={openProCss}
            />

            {currentRule ? (
              <div className="flex justify-end">
                <Button
                  size="sm"
                  variant="danger"
                  onClick={() => removeElementStyle(ruleId)}
                >
                  <Trash size={12} aria-hidden="true" />
                  {t('styleEditor.inspector.clearRule')}
                </Button>
              </div>
            ) : null}
          </>
        )}
      </div>
    </aside>,
    document.body,
  );
}
