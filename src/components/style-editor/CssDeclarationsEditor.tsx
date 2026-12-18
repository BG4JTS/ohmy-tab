import {
  CaretDown,
  CaretRight,
  CheckCircle,
  Code,
  Plus,
  Trash,
  WarningCircle,
} from '@phosphor-icons/react';
import { useId, useMemo, useState } from 'react';
import { useI18n } from '@/i18n/use-i18n';
import {
  CSS_PROPERTY_CATALOG,
  getPropertyKeywordCompletions,
} from '@/themes/css-property-catalog';
import { isSafeCssValue, isValidCssPropertyName } from '@/themes/css-sanitizer';
import { Button, IconButton, Input } from '@/ui';

export interface CssDeclarationsEditorProps {
  declarations: Record<string, string>;
  computedSample?: Record<string, string>;
  onChange: (next: Record<string, string>) => void;
  onJumpToProCss: () => void;
}

function checkDeclarationSupport(prop: string, val: string): boolean {
  if (!isValidCssPropertyName(prop) || !isSafeCssValue(val)) return false;
  if (typeof CSS !== 'undefined' && typeof CSS.supports === 'function') {
    try {
      return CSS.supports(prop.trim(), val.trim());
    } catch {
      return false;
    }
  }
  return true;
}

export function CssDeclarationsEditor({
  declarations,
  computedSample,
  onChange,
  onJumpToProCss,
}: CssDeclarationsEditorProps) {
  const { t } = useI18n('style-editor');
  const propListId = useId();
  const valListId = useId();

  const [newProp, setNewProp] = useState('');
  const [newVal, setNewVal] = useState('');
  const [showComputed, setShowComputed] = useState(false);

  const entries = useMemo(() => Object.entries(declarations), [declarations]);
  const valueSuggestions = useMemo(
    () => getPropertyKeywordCompletions(newProp),
    [newProp],
  );
  const newIsValid =
    newProp.trim().length > 0 &&
    newVal.trim().length > 0 &&
    checkDeclarationSupport(newProp, newVal);

  const handleAdd = () => {
    const p = newProp.trim();
    const v = newVal.trim();
    if (!isValidCssPropertyName(p) || !isSafeCssValue(v)) return;
    onChange({ ...declarations, [p]: v });
    setNewProp('');
    setNewVal('');
  };

  const handleEditValue = (prop: string, val: string) => {
    onChange({ ...declarations, [prop]: val });
  };

  const handleDelete = (prop: string) => {
    const next = { ...declarations };
    delete next[prop];
    onChange(next);
  };

  const computedEntries = useMemo(
    () => Object.entries(computedSample ?? {}),
    [computedSample],
  );

  return (
    <div className="flex flex-col gap-2">
      <div className="flex items-center justify-between">
        <span className="text-[11px] font-semibold uppercase tracking-wider opacity-75">
          {t('styleEditor.decl.title')}
        </span>
        <Button size="sm" variant="ghost" onClick={onJumpToProCss}>
          <Code size={12} aria-hidden="true" />
          {t('styleEditor.decl.jumpToProCss')}
        </Button>
      </div>

      {/* Existing declarations list */}
      {entries.length === 0 ? (
        <p className="text-xs opacity-65">{t('styleEditor.decl.empty')}</p>
      ) : (
        <div className="flex flex-col gap-1.5">
          {entries.map(([prop, val]) => {
            const valid = checkDeclarationSupport(prop, val);
            return (
              <div
                key={prop}
                className="flex items-center gap-1.5 rounded-lg border px-2 py-1"
                style={{
                  backgroundColor: 'var(--omt-surface-lowest)',
                  borderColor: valid
                    ? 'var(--omt-outline-variant)'
                    : 'var(--omt-danger)',
                }}
              >
                {valid ? (
                  <CheckCircle
                    size={13}
                    style={{ color: 'var(--omt-primary)' }}
                    aria-hidden="true"
                  />
                ) : (
                  <WarningCircle
                    size={13}
                    style={{ color: 'var(--omt-danger)' }}
                    aria-hidden="true"
                  />
                )}
                <span className="max-w-[110px] truncate font-mono text-[11px] font-semibold">
                  {prop}
                </span>
                <span className="text-[11px] opacity-60">:</span>
                <input
                  type="text"
                  value={val}
                  aria-label={prop}
                  onChange={(e) => handleEditValue(prop, e.target.value)}
                  className="omt-input min-w-0 flex-1 px-1.5 py-0.5 font-mono text-[11px]"
                />
                <IconButton
                  size="sm"
                  variant="ghost"
                  aria-label={`Delete ${prop}`}
                  onClick={() => handleDelete(prop)}
                >
                  <Trash size={12} aria-hidden="true" />
                </IconButton>
              </div>
            );
          })}
        </div>
      )}

      {/* Add new declaration row */}
      <div className="flex items-center gap-1">
        <Input
          size="sm"
          list={propListId}
          value={newProp}
          placeholder={t('styleEditor.decl.propPlaceholder')}
          onChange={(e) => setNewProp(e.target.value)}
          className="w-32 font-mono text-[11px]"
        />
        <Input
          size="sm"
          list={valListId}
          value={newVal}
          placeholder={t('styleEditor.decl.valPlaceholder')}
          onChange={(e) => setNewVal(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === 'Enter' && newIsValid) {
              e.preventDefault();
              handleAdd();
            }
          }}
          className="min-w-0 flex-1 font-mono text-[11px]"
        />
        <Button
          size="sm"
          variant="tonal"
          disabled={!newIsValid}
          onClick={handleAdd}
          aria-label={t('styleEditor.decl.add')}
        >
          <Plus size={12} aria-hidden="true" />
        </Button>
      </div>

      <datalist id={propListId}>
        {CSS_PROPERTY_CATALOG.map((entry) => (
          <option key={entry.name} value={entry.name} />
        ))}
      </datalist>
      <datalist id={valListId}>
        {valueSuggestions.map((val) => (
          <option key={val} value={val} />
        ))}
      </datalist>

      {/* Collapsible getComputedStyle reference */}
      {computedEntries.length > 0 ? (
        <div
          className="rounded-lg border px-2 py-1.5"
          style={{
            borderColor: 'var(--omt-outline-variant)',
            backgroundColor: 'var(--omt-surface-lowest)',
          }}
        >
          <button
            type="button"
            onClick={() => setShowComputed((v) => !v)}
            aria-expanded={showComputed}
            className="flex w-full items-center gap-1 text-left text-[11px] font-medium opacity-80"
          >
            {showComputed ? (
              <CaretDown size={11} aria-hidden="true" />
            ) : (
              <CaretRight size={11} aria-hidden="true" />
            )}
            <span>{t('styleEditor.decl.computedRef')}</span>
          </button>
          {showComputed ? (
            <dl className="mt-1.5 grid grid-cols-2 gap-x-2 gap-y-1 font-mono text-[10px]">
              {computedEntries.map(([k, v]) => (
                <div key={k} className="contents">
                  <dt className="truncate opacity-70">{k}</dt>
                  <dd className="truncate text-right">{v}</dd>
                </div>
              ))}
            </dl>
          ) : null}
        </div>
      ) : null}
    </div>
  );
}
