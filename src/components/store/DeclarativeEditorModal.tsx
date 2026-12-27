import {
  ArrowSquareOut,
  Check,
  Code,
  Plus,
  WarningCircle,
  X,
} from '@phosphor-icons/react';
import { useEffect, useId, useState } from 'react';
import { useI18n } from '@/i18n/use-i18n';
import { buildBlueprintIssueUrl } from '@/marketplace/registry-share';
import type { WidgetTileSize } from '@/schemas/dotfiles-defaults';
import { Badge, Button, Dialog, IconButton, SegmentedControl } from '@/ui';
import { saveCustomDeclarativeSpec } from '@/widgets/declarative/core-blueprints';
import { DeclarativeWidgetHost } from '@/widgets/declarative/DeclarativeWidgetHost';
import {
  type DeclarativeWidgetSpec,
  validateDeclarativeWidgetSpec,
} from '@/widgets/declarative/schema';

const STARTER_SPEC: DeclarativeWidgetSpec = {
  schemaVersion: 1,
  id: 'custom-status-card',
  version: '1.0.0',
  name: { en: 'Custom Status Card', zh: '自定义状态卡片' },
  description: { en: 'My declarative widget', zh: '我的声明式组件' },
  author: 'Me',
  category: 'productivity',
  icon: 'ph:Sparkle',
  defaultSize: '2x2',
  supportedSizes: ['2x1', '2x2', '4x2', '4x3'],
  surfaceStyle: 'card',
  permissions: { storage: false, domains: [], browser: [], lan: false },
  configSchema: [],
  sources: {
    stats: {
      type: 'static',
      data: { label: 'Focus Streak', value: 14, progress: 72 },
    },
  },
  actions: {},
  layout: {
    type: 'stack',
    direction: 'vertical',
    gap: 'sm',
    children: [
      { type: 'header', title: 'Status', icon: 'ph:Sparkle', badge: 'LIVE' },
      {
        type: 'metric',
        label: '{{data.stats.label}}',
        value: '{{data.stats.value}}',
        unit: 'days',
      },
      {
        type: 'progress',
        value: '{{data.stats.progress}}',
        max: 100,
        showPercent: true,
      },
    ],
  },
};

export interface DeclarativeEditorModalProps {
  open: boolean;
  initialSpec?: DeclarativeWidgetSpec;
  onClose: () => void;
  onSavedAndInstall?: (spec: DeclarativeWidgetSpec, size: WidgetTileSize) => void;
}

const PREVIEW_SIZES: WidgetTileSize[] = ['2x1', '2x2', '4x2', '4x3'];

function DeclarativeEditorModal({
  open,
  initialSpec,
  onClose,
  onSavedAndInstall,
}: DeclarativeEditorModalProps) {
  const { resolvedLocale } = useI18n('store');
  const isZh = resolvedLocale === 'zh-CN';
  const titleId = useId();
  const editorId = useId();

  const [format, setFormat] = useState<'yaml' | 'json'>('yaml');
  const [sourceText, setSourceText] = useState('');
  const [previewSize, setPreviewSize] = useState<WidgetTileSize>('2x2');
  const [parsedSpec, setParsedSpec] = useState<DeclarativeWidgetSpec | null>(
    initialSpec ?? STARTER_SPEC,
  );
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!open) return;
    const base = initialSpec ?? STARTER_SPEC;
    setParsedSpec(base);
    setPreviewSize(base.defaultSize);
    setError(null);
    if (format === 'json') {
      setSourceText(JSON.stringify(base, null, 2));
    } else {
      void import('@/widgets/declarative/yaml-codec').then((m) => {
        setSourceText(m.stringifyYaml(base));
      });
    }
  }, [open, initialSpec, format]);

  const validateSource = async (text: string, mode: 'yaml' | 'json') => {
    let rawObj: unknown;
    if (mode === 'json') {
      try {
        rawObj = JSON.parse(text);
      } catch (err) {
        setError(err instanceof Error ? err.message : 'Invalid JSON');
        return;
      }
    } else {
      const codec = await import('@/widgets/declarative/yaml-codec');
      const res = codec.parseYaml(text);
      if (!res.ok) {
        setError(res.error);
        return;
      }
      rawObj = res.data;
    }

    const validated = validateDeclarativeWidgetSpec(rawObj);
    if (!validated.ok) {
      setError(validated.error);
      return;
    }
    setError(null);
    setParsedSpec(validated.data);
  };

  const handleFormatSwitch = async (nextFormat: 'yaml' | 'json') => {
    if (nextFormat === format) return;
    setFormat(nextFormat);
    if (!parsedSpec) return;
    if (nextFormat === 'json') {
      setSourceText(JSON.stringify(parsedSpec, null, 2));
    } else {
      const codec = await import('@/widgets/declarative/yaml-codec');
      setSourceText(codec.stringifyYaml(parsedSpec));
    }
  };

  const handleSave = () => {
    if (!parsedSpec || error) return;
    const saved = saveCustomDeclarativeSpec(parsedSpec);
    if (!saved.ok) {
      setError(saved.error ?? 'Failed to save blueprint');
      return;
    }
    onSavedAndInstall?.(parsedSpec, previewSize);
    onClose();
  };

  const [sharedCopied, setSharedCopied] = useState(false);

  const handleShareToRegistry = async () => {
    if (!parsedSpec || error) return;
    const url = buildBlueprintIssueUrl(parsedSpec, sourceText, format);
    try {
      await navigator.clipboard?.writeText(sourceText);
      setSharedCopied(true);
      setTimeout(() => setSharedCopied(false), 1800);
    } catch {
      // Clipboard may be restricted; still open the pre-filled issue link.
    }
    window.open(url, '_blank', 'noopener,noreferrer');
  };

  return (
    <Dialog
      open={open}
      onClose={onClose}
      ariaLabelledBy={titleId}
      maxWidthClassName="max-w-5xl"
      className="h-[min(86dvh,720px)]"
    >
      <header
        className="flex shrink-0 items-center justify-between gap-3 px-5 py-4"
        style={{ borderBottom: '1px solid var(--omt-outline-variant)' }}
      >
        <div className="flex items-center gap-2">
          <Code size={18} weight="duotone" style={{ color: 'var(--omt-primary)' }} />
          <h2 id={titleId} className="text-base font-semibold">
            {isZh ? '声明式组件编辑器 (YAML / JSON)' : 'Declarative Blueprint Editor'}
          </h2>
          {error ? (
            <Badge tone="danger">{isZh ? '校验错误' : 'Invalid'}</Badge>
          ) : (
            <Badge tone="primary">{isZh ? '校验通过' : 'Valid'}</Badge>
          )}
        </div>

        <div className="flex items-center gap-2">
          <SegmentedControl
            options={[
              { value: 'yaml' as const, label: 'YAML' },
              { value: 'json' as const, label: 'JSON' },
            ]}
            value={format}
            onChange={(v) => void handleFormatSwitch(v)}
            ariaLabel="Blueprint format"
            size="sm"
          />
          <IconButton size="sm" pill aria-label="Close editor" onClick={onClose}>
            <X size={16} weight="bold" aria-hidden="true" />
          </IconButton>
        </div>
      </header>

      <div className="grid min-h-0 flex-1 grid-cols-1 gap-4 overflow-hidden p-4 md:grid-cols-2">
        <div className="flex min-h-0 flex-col gap-2">
          <label
            htmlFor={editorId}
            className="text-xs font-semibold"
            style={{ color: 'var(--omt-on-surface-variant)' }}
          >
            {format.toUpperCase()} Blueprint Source
          </label>
          <textarea
            id={editorId}
            value={sourceText}
            onChange={(e) => {
              const next = e.target.value;
              setSourceText(next);
              void validateSource(next, format);
            }}
            spellCheck={false}
            className="omt-scroll min-h-0 flex-1 resize-none rounded-xl p-3 font-mono text-xs leading-relaxed outline-none"
            style={{
              backgroundColor: 'var(--omt-surface-low)',
              color: 'var(--omt-on-surface)',
              border: error
                ? '1px solid var(--omt-danger)'
                : '1px solid var(--omt-outline-variant)',
            }}
          />
          {error ? (
            <div
              className="flex items-start gap-1.5 rounded-lg p-2 text-xs"
              style={{
                backgroundColor: 'var(--omt-surface-high)',
                color: 'var(--omt-danger)',
              }}
            >
              <WarningCircle size={14} className="mt-0.5 shrink-0" aria-hidden="true" />
              <span>{error}</span>
            </div>
          ) : null}
        </div>

        <div className="flex min-h-0 flex-col gap-3">
          <div className="flex items-center justify-between gap-2">
            <span
              className="text-xs font-semibold"
              style={{ color: 'var(--omt-on-surface-variant)' }}
            >
              {isZh ? '实时四尺寸预览' : 'Live 4-Size Preview'}
            </span>
            <div className="flex items-center gap-1">
              {PREVIEW_SIZES.map((sz) => (
                <button
                  key={sz}
                  type="button"
                  onClick={() => setPreviewSize(sz)}
                  className={`omt-btn tabular-nums px-2 py-0.5 text-[11px] font-semibold ${
                    previewSize === sz ? 'omt-btn-primary' : 'omt-btn-secondary'
                  }`}
                >
                  {sz}
                </button>
              ))}
            </div>
          </div>

          <div
            className="flex min-h-0 flex-1 items-center justify-center rounded-xl p-4"
            style={{ backgroundColor: 'var(--omt-surface-low)' }}
          >
            {parsedSpec ? (
              <div
                className="omt-widget-slot"
                data-tile-size={previewSize}
                style={{
                  width: previewSize.startsWith('4') ? '340px' : '190px',
                  height:
                    previewSize === '2x1'
                      ? '120px'
                      : previewSize === '4x3'
                        ? '290px'
                        : '190px',
                }}
              >
                <DeclarativeWidgetHost
                  itemId="preview-editor"
                  widgetId={parsedSpec.id}
                  size={previewSize}
                  specOverride={parsedSpec}
                  previewMode
                />
              </div>
            ) : null}
          </div>
        </div>
      </div>

      <footer
        className="flex shrink-0 items-center justify-between gap-2 px-5 py-3"
        style={{ borderTop: '1px solid var(--omt-outline-variant)' }}
      >
        <Button
          size="sm"
          variant="ghost"
          pill
          disabled={Boolean(error) || !parsedSpec}
          onClick={() => void handleShareToRegistry()}
        >
          {sharedCopied ? (
            <Check size={13} weight="bold" aria-hidden="true" />
          ) : (
            <ArrowSquareOut size={13} weight="bold" aria-hidden="true" />
          )}
          {sharedCopied
            ? isZh
              ? '已复制并打开投稿'
              : 'Copied & Opening'
            : isZh
              ? '分享给社区'
              : 'Share to Registry'}
        </Button>
        <div className="flex items-center gap-2">
          <Button size="sm" variant="secondary" pill onClick={onClose}>
            {isZh ? '取消' : 'Cancel'}
          </Button>
          <Button
            size="sm"
            variant="primary"
            pill
            disabled={Boolean(error) || !parsedSpec}
            onClick={handleSave}
          >
            {onSavedAndInstall ? (
              <Plus size={13} weight="bold" aria-hidden="true" />
            ) : (
              <Check size={13} weight="bold" aria-hidden="true" />
            )}
            {isZh ? '保存并添加到桌面' : 'Save & Add to Desktop'}
          </Button>
        </div>
      </footer>
    </Dialog>
  );
}

export default DeclarativeEditorModal;
