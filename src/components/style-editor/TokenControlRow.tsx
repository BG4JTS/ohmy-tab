import { ArrowCounterClockwise, Sparkle } from '@phosphor-icons/react';
import { useEffect, useId, useMemo, useRef, useState } from 'react';
import type { NoParamMessageKey } from '@/i18n/types';
import { useI18n } from '@/i18n/use-i18n';
import {
  evaluateContrast,
  parseCssColor,
  suggestAccessibleColor,
} from '@/themes/contrast-advisor';
import type { StyleControlDescriptor } from '@/themes/style-controls-catalog';
import { previewRootTokenOverride } from '@/themes/theme-bridge';
import type { StyleTokenVar } from '@/themes/types';
import { Badge, IconButton, Input } from '@/ui';

export interface TokenControlRowProps {
  control: StyleControlDescriptor;
  value: string | undefined;
  isModified: boolean;
  onCommit: (token: StyleTokenVar, value: string | null) => void;
}

function extractNumeric(raw: string, fallback: number): number {
  const num = Number.parseFloat(raw);
  return Number.isFinite(num) ? num : fallback;
}

function toPickerHex(raw: string, fallback: string): string {
  const parsed = parseCssColor(raw);
  if (!parsed) return fallback;
  const hex = (n: number) => Math.round(n).toString(16).padStart(2, '0');
  return `#${hex(parsed.r)}${hex(parsed.g)}${hex(parsed.b)}`;
}

function readRootToken(token: string): string {
  if (typeof document === 'undefined') return '';
  const root = document.documentElement;
  const inlineVal = root.style.getPropertyValue(token).trim();
  if (inlineVal) return inlineVal;
  if (typeof getComputedStyle === 'function') {
    return getComputedStyle(root).getPropertyValue(token).trim();
  }
  return '';
}

export function TokenControlRow({
  control,
  value,
  isModified,
  onCommit,
}: TokenControlRowProps) {
  const { t } = useI18n('style-editor');
  const inputId = useId();
  const effectiveValue = value ?? control.defaultValue;
  const labelText = t(control.labelKey as NoParamMessageKey<'style-editor'>);
  const [draft, setDraft] = useState(effectiveValue);

  const rafRef = useRef<number | null>(null);
  const timerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    setDraft(effectiveValue);
  }, [effectiveValue]);

  useEffect(() => {
    return () => {
      if (rafRef.current !== null && typeof cancelAnimationFrame === 'function') {
        cancelAnimationFrame(rafRef.current);
      }
      if (timerRef.current !== null) {
        clearTimeout(timerRef.current);
      }
    };
  }, []);

  const schedulePreviewAndCommit = (nextVal: string) => {
    setDraft(nextVal);
    if (typeof requestAnimationFrame === 'function') {
      if (rafRef.current !== null) cancelAnimationFrame(rafRef.current);
      rafRef.current = requestAnimationFrame(() => {
        previewRootTokenOverride(control.token, nextVal);
        rafRef.current = null;
      });
    } else {
      previewRootTokenOverride(control.token, nextVal);
    }

    if (timerRef.current !== null) clearTimeout(timerRef.current);
    timerRef.current = setTimeout(() => {
      timerRef.current = null;
      onCommit(control.token, nextVal);
    }, 150);
  };

  const handleReset = () => {
    if (timerRef.current !== null) {
      clearTimeout(timerRef.current);
      timerRef.current = null;
    }
    setDraft(control.defaultValue);
    onCommit(control.token, null);
  };

  const contrast = useMemo(() => {
    if (control.kind !== 'color' || !control.contrastAgainstToken) return null;
    const paired = readRootToken(control.contrastAgainstToken);
    if (!paired) return null;
    return evaluateContrast(draft, paired, { largeText: control.largeText });
  }, [control.kind, control.contrastAgainstToken, control.largeText, draft]);

  const handleAutoNudge = () => {
    if (!control.contrastAgainstToken) return;
    const paired = readRootToken(control.contrastAgainstToken);
    if (!paired) return;
    const targetRatio = control.largeText ? 3.0 : 4.5;
    const nudged = suggestAccessibleColor(draft, paired, targetRatio);
    if (nudged) {
      schedulePreviewAndCommit(nudged);
    }
  };

  const numFallback = extractNumeric(control.defaultValue, control.min ?? 0);
  const numericVal = extractNumeric(draft, numFallback);
  const unit = control.unit ?? '';

  return (
    <div
      className="flex flex-col gap-1.5 rounded-xl border px-2.5 py-2"
      style={{
        backgroundColor: 'var(--omt-surface-lowest)',
        borderColor: isModified ? 'var(--omt-primary)' : 'var(--omt-outline-variant)',
      }}
    >
      <div className="flex items-center justify-between gap-2">
        <label
          htmlFor={inputId}
          className="flex min-w-0 items-center gap-1.5 text-xs font-medium"
        >
          {isModified ? (
            <span
              className="h-1.5 w-1.5 shrink-0 rounded-full"
              style={{ backgroundColor: 'var(--omt-primary)' }}
              aria-hidden="true"
            />
          ) : null}
          <span className="truncate">{labelText}</span>
        </label>

        <div className="flex items-center gap-1">
          {contrast ? (
            <>
              <Badge tone={contrast.passesAA ? 'primary' : 'danger'} size="sm">
                {contrast.passesAA
                  ? t('styleEditor.wcagPass', { ratio: contrast.ratio.toFixed(1) })
                  : t('styleEditor.wcagFail', { ratio: contrast.ratio.toFixed(1) })}
              </Badge>
              {!contrast.passesAA ? (
                <IconButton
                  size="sm"
                  variant="tonal"
                  aria-label={t('styleEditor.wcagNudge')}
                  onClick={handleAutoNudge}
                >
                  <Sparkle size={12} aria-hidden="true" />
                </IconButton>
              ) : null}
            </>
          ) : null}

          {isModified ? (
            <IconButton
              size="sm"
              variant="ghost"
              aria-label={t('styleEditor.resetToken')}
              onClick={handleReset}
            >
              <ArrowCounterClockwise size={12} aria-hidden="true" />
            </IconButton>
          ) : null}
        </div>
      </div>

      {control.kind === 'range' ? (
        <div className="flex items-center gap-2">
          <input
            id={inputId}
            type="range"
            min={control.min ?? 0}
            max={control.max ?? 100}
            step={control.step ?? 1}
            value={numericVal}
            onChange={(e) => schedulePreviewAndCommit(`${e.target.value}${unit}`)}
            className="h-1.5 flex-1 cursor-pointer accent-[var(--omt-primary)]"
          />
          <div className="flex items-center gap-1">
            <input
              type="number"
              aria-label={labelText}
              min={control.min}
              max={control.max}
              step={control.step ?? 1}
              value={numericVal}
              onChange={(e) => {
                const n = Number.parseFloat(e.target.value);
                if (Number.isFinite(n)) {
                  schedulePreviewAndCommit(`${n}${unit}`);
                }
              }}
              className="omt-input w-16 px-1.5 py-0.5 text-right text-xs tabular-nums"
            />
            {unit ? <span className="w-5 text-[11px] opacity-65">{unit}</span> : null}
          </div>
        </div>
      ) : null}

      {control.kind === 'color' ? (
        <div className="flex items-center gap-2">
          <input
            id={inputId}
            type="color"
            value={toPickerHex(draft, control.defaultValue)}
            onChange={(e) => schedulePreviewAndCommit(e.target.value)}
            className="h-7 w-9 cursor-pointer rounded-md border bg-transparent p-0.5"
            style={{ borderColor: 'var(--omt-outline-variant)' }}
          />
          <Input
            size="sm"
            value={draft}
            onChange={(e) => schedulePreviewAndCommit(e.target.value)}
            className="flex-1 font-mono text-xs"
            aria-label={labelText}
          />
        </div>
      ) : null}

      {control.kind === 'select' && control.options ? (
        <select
          id={inputId}
          value={draft}
          onChange={(e) => schedulePreviewAndCommit(e.target.value)}
          className="omt-input w-full px-2 py-1 text-xs"
        >
          {control.options.map((opt) => (
            <option key={opt.value} value={opt.value}>
              {opt.label}
            </option>
          ))}
        </select>
      ) : null}

      {control.kind === 'text' ? (
        <Input
          id={inputId}
          size="sm"
          value={draft}
          placeholder={control.placeholder}
          onChange={(e) => schedulePreviewAndCommit(e.target.value)}
          className="font-mono text-xs"
        />
      ) : null}
    </div>
  );
}
