import { Check, Globe, Plus, Trash, WarningCircle } from '@phosphor-icons/react';
import { type FormEvent, useId, useState } from 'react';
import { useI18n } from '@/i18n/use-i18n';
import type { WidgetTileSize } from '@/schemas/dotfiles-defaults';
import { useSettingsStore } from '@/stores/use-settings-store';
import { Badge, Button, IconButton, Input, SegmentedControl, Surface } from '@/ui';
import { adaptAdaptiveCardJson } from '@/widgets/declarative/adapters/adaptive-card-adapter';
import {
  adaptOpmlXml,
  buildFeedWidgetSpec,
} from '@/widgets/declarative/adapters/feed-and-opml-builder';
import { adaptGlanceYaml } from '@/widgets/declarative/adapters/glance-adapter';
import { adaptHomepageYaml } from '@/widgets/declarative/adapters/homepage-adapter';
import { saveCustomDeclarativeSpec } from '@/widgets/declarative/core-blueprints';
import {
  type DeclarativeWidgetSpec,
  resolveLocaleText,
} from '@/widgets/declarative/schema';

export interface EcosystemImportTabProps {
  onInstallDeclarative: (spec: DeclarativeWidgetSpec, size?: WidgetTileSize) => void;
}

type ImportKind = 'feed' | 'glance' | 'homepage' | 'adaptive' | 'opml';

export function EcosystemImportTab({ onInstallDeclarative }: EcosystemImportTabProps) {
  const { resolvedLocale } = useI18n('store');
  const isZh = resolvedLocale === 'zh-CN';
  const textId = useId();

  const federatedUrls = useSettingsStore((s) => s.ecosystem.federatedCatalogUrls);
  const addFederatedCatalogUrl = useSettingsStore((s) => s.addFederatedCatalogUrl);
  const removeFederatedCatalogUrl = useSettingsStore(
    (s) => s.removeFederatedCatalogUrl,
  );

  const [kind, setKind] = useState<ImportKind>('feed');
  const [rawInput, setRawInput] = useState('');
  const [feedTitle, setFeedTitle] = useState('');
  const [converted, setConverted] = useState<DeclarativeWidgetSpec[]>([]);
  const [warnings, setWarnings] = useState<string[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [catalogDraft, setCatalogDraft] = useState('');
  const [catalogError, setCatalogError] = useState<string | null>(null);

  const handleConvert = () => {
    setError(null);
    setWarnings([]);
    setConverted([]);

    if (kind === 'feed') {
      const res = buildFeedWidgetSpec(rawInput, feedTitle);
      if (!res.ok) {
        setError(res.error);
        return;
      }
      setConverted([res.spec]);
      return;
    }

    const res =
      kind === 'glance'
        ? adaptGlanceYaml(rawInput)
        : kind === 'homepage'
          ? adaptHomepageYaml(rawInput)
          : kind === 'adaptive'
            ? adaptAdaptiveCardJson(rawInput, feedTitle || 'Adaptive Card')
            : adaptOpmlXml(rawInput);

    if (!res.ok) {
      setError(res.error);
      return;
    }
    setConverted(res.specs);
    setWarnings(res.warnings);
  };

  const handleSaveAndPin = (spec: DeclarativeWidgetSpec) => {
    saveCustomDeclarativeSpec(spec);
    onInstallDeclarative(spec, spec.defaultSize);
  };

  const handleAddCatalog = (e: FormEvent) => {
    e.preventDefault();
    const res = addFederatedCatalogUrl(catalogDraft);
    if (!res.ok) {
      setCatalogError(res.error ?? 'Invalid catalog URL');
      return;
    }
    setCatalogDraft('');
    setCatalogError(null);
  };

  return (
    <div className="flex flex-col gap-5">
      <section className="flex flex-col gap-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h3 className="text-sm font-semibold">
            {isZh ? '4+1 开源生态一键导入' : '4+1 Open-Source Ecosystem Import'}
          </h3>
          <SegmentedControl
            options={[
              { value: 'feed' as const, label: 'RSS / RSSHub' },
              { value: 'glance' as const, label: 'Glance' },
              { value: 'homepage' as const, label: 'Homepage' },
              { value: 'adaptive' as const, label: 'Adaptive Card' },
              { value: 'opml' as const, label: 'OPML' },
            ]}
            value={kind}
            onChange={(v) => {
              setKind(v);
              setError(null);
              setConverted([]);
            }}
            ariaLabel="Import format"
            size="sm"
          />
        </div>

        {kind === 'feed' || kind === 'adaptive' ? (
          <Input
            size="sm"
            value={feedTitle}
            onChange={(e) => setFeedTitle(e.target.value)}
            placeholder={isZh ? '组件标题（可选）' : 'Widget title (optional)'}
          />
        ) : null}

        <textarea
          id={textId}
          rows={6}
          value={rawInput}
          onChange={(e) => setRawInput(e.target.value)}
          placeholder={
            kind === 'feed'
              ? 'https://hnrss.org/frontpage or rsshub://hackernews/best or dailyhot://zhihu'
              : kind === 'glance'
                ? 'Paste Glance YAML widget snippet...'
                : kind === 'homepage'
                  ? 'Paste Homepage services.yaml / bookmarks.yaml...'
                  : kind === 'adaptive'
                    ? 'Paste Microsoft Adaptive Card JSON...'
                    : 'Paste OPML XML subscription list...'
          }
          className="omt-scroll w-full resize-y rounded-xl p-3 font-mono text-xs outline-none"
          style={{
            backgroundColor: 'var(--omt-surface-low)',
            color: 'var(--omt-on-surface)',
            border: '1px solid var(--omt-outline-variant)',
          }}
        />

        <div className="flex items-center gap-2">
          <Button size="sm" variant="primary" pill onClick={handleConvert}>
            <Check size={13} weight="bold" aria-hidden="true" />
            {isZh ? '解析并安全转换' : 'Parse & Convert Safely'}
          </Button>
          <span
            className="text-[11px]"
            style={{ color: 'var(--omt-on-surface-variant)' }}
          >
            {isZh
              ? '纯数据映射，零原始 HTML / 脚本执行'
              : 'Pure declarative mapping — zero raw HTML or script execution'}
          </span>
        </div>

        {error ? (
          <div
            className="flex items-center gap-1.5 rounded-lg p-2.5 text-xs"
            style={{
              backgroundColor: 'var(--omt-surface-high)',
              color: 'var(--omt-danger)',
            }}
          >
            <WarningCircle size={14} aria-hidden="true" />
            <span>{error}</span>
          </div>
        ) : null}

        {warnings.length > 0 ? (
          <ul
            className="flex flex-col gap-1 text-[11px]"
            style={{ color: 'var(--omt-on-surface-variant)' }}
          >
            {warnings.map((w) => (
              <li key={w}>• {w}</li>
            ))}
          </ul>
        ) : null}

        {converted.length > 0 ? (
          <ul className="grid grid-cols-1 gap-2 sm:grid-cols-2">
            {converted.map((spec) => (
              <li key={spec.id}>
                <Surface
                  variant="default"
                  rounded="control"
                  className="flex items-center justify-between gap-2 p-3"
                >
                  <div className="min-w-0">
                    <p className="truncate text-xs font-semibold">
                      {resolveLocaleText(spec.name, resolvedLocale, spec.id)}
                    </p>
                    <p
                      className="truncate text-[11px]"
                      style={{ color: 'var(--omt-on-surface-variant)' }}
                    >
                      {spec.id} · {spec.defaultSize}
                    </p>
                  </div>
                  <Button
                    size="sm"
                    variant="tonal"
                    pill
                    onClick={() => handleSaveAndPin(spec)}
                  >
                    <Plus size={12} weight="bold" aria-hidden="true" />
                    {isZh ? '添加' : 'Add'}
                  </Button>
                </Surface>
              </li>
            ))}
          </ul>
        ) : null}
      </section>

      <section
        className="flex flex-col gap-2.5 pt-4"
        style={{ borderTop: '1px solid var(--omt-outline-variant)' }}
      >
        <div className="flex items-center gap-2">
          <Globe size={15} style={{ color: 'var(--omt-primary)' }} aria-hidden="true" />
          <h3 className="text-sm font-semibold">
            {isZh ? '联邦组件源订阅' : 'Federated Catalog Subscriptions'}
          </h3>
          <Badge tone="secondary">{federatedUrls.length}</Badge>
        </div>

        <form onSubmit={handleAddCatalog} className="flex items-center gap-2">
          <Input
            size="sm"
            value={catalogDraft}
            onChange={(e) => setCatalogDraft(e.target.value)}
            placeholder="https://example.com/ohmytab-catalog.json"
            className="min-w-0 flex-1"
          />
          <Button type="submit" size="sm" variant="tonal" pill>
            <Plus size={12} weight="bold" aria-hidden="true" />
            {isZh ? '订阅' : 'Subscribe'}
          </Button>
        </form>
        {catalogError ? (
          <p className="text-xs" style={{ color: 'var(--omt-danger)' }}>
            {catalogError}
          </p>
        ) : null}

        {federatedUrls.length > 0 ? (
          <ul className="flex flex-col gap-1.5">
            {federatedUrls.map((url) => (
              <li
                key={url}
                className="flex items-center justify-between gap-2 rounded-lg px-3 py-1.5 text-xs"
                style={{ backgroundColor: 'var(--omt-surface-low)' }}
              >
                <span className="truncate font-mono">{url}</span>
                <IconButton
                  size="sm"
                  aria-label={`Remove ${url}`}
                  onClick={() => removeFederatedCatalogUrl(url)}
                >
                  <Trash size={12} aria-hidden="true" />
                </IconButton>
              </li>
            ))}
          </ul>
        ) : null}
      </section>
    </div>
  );
}

export default EcosystemImportTab;
