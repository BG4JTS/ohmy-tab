import {
  Code,
  DownloadSimple,
  Globe,
  Layout,
  MagnifyingGlass,
  Sparkle,
  Storefront,
  X,
} from '@phosphor-icons/react';
import { Badge, Button, IconButton, SegmentedControl } from '@/ui';

export type GalleryTab = 'widgets' | 'online' | 'import' | 'app';

interface WidgetGalleryHeaderProps {
  titleId: string;
  title: string;
  subtitle: string;
  installedLabel: string;
  closeLabel: string;
  tabWidgetsLabel: string;
  tabAppLabel: string;
  searchPlaceholder: string;
  isZh: boolean;
  tab: GalleryTab;
  search: string;
  onChangeTab: (next: GalleryTab) => void;
  onChangeSearch: (next: string) => void;
  onOpenEditor: () => void;
  onClose: () => void;
}

export function WidgetGalleryHeader({
  titleId,
  title,
  subtitle,
  installedLabel,
  closeLabel,
  tabWidgetsLabel,
  tabAppLabel,
  searchPlaceholder,
  isZh,
  tab,
  search,
  onChangeTab,
  onChangeSearch,
  onOpenEditor,
  onClose,
}: WidgetGalleryHeaderProps) {
  const tabOptions = [
    {
      value: 'widgets' as const,
      label: (
        <span className="inline-flex items-center gap-1">
          <Layout size={13} weight="duotone" aria-hidden="true" />
          {tabWidgetsLabel}
        </span>
      ),
    },
    {
      value: 'online' as const,
      label: (
        <span className="inline-flex items-center gap-1">
          <Globe size={13} weight="duotone" aria-hidden="true" />
          {isZh ? '生态市场' : 'Market'}
        </span>
      ),
    },
    {
      value: 'import' as const,
      label: (
        <span className="inline-flex items-center gap-1">
          <DownloadSimple size={13} weight="duotone" aria-hidden="true" />
          {isZh ? '外部导入' : 'Import'}
        </span>
      ),
    },
    {
      value: 'app' as const,
      label: (
        <span className="inline-flex items-center gap-1">
          <Sparkle size={13} weight="duotone" aria-hidden="true" />
          {tabAppLabel}
        </span>
      ),
    },
  ];

  return (
    <header
      className="flex shrink-0 flex-col gap-3 px-5 pt-5 pb-4 sm:px-6"
      style={{ borderBottom: '1px solid var(--omt-outline-variant)' }}
    >
      <div className="flex items-start justify-between gap-3">
        <div className="flex items-center gap-3">
          <span
            aria-hidden="true"
            className="flex h-10 w-10 shrink-0 items-center justify-center"
            style={{
              backgroundColor: 'var(--omt-primary-container)',
              color: 'var(--omt-on-primary-container)',
              borderRadius: 'var(--omt-radius-control)',
            }}
          >
            <Storefront size={20} weight="duotone" />
          </span>
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <h2 id={titleId} className="text-base font-semibold sm:text-lg">
                {title}
              </h2>
              <Badge tone="secondary" className="tabular-nums">
                {installedLabel}
              </Badge>
            </div>
            <p className="text-xs" style={{ color: 'var(--omt-on-surface-variant)' }}>
              {subtitle}
            </p>
          </div>
        </div>
        <div className="flex items-center gap-2">
          <Button size="sm" variant="tonal" pill onClick={onOpenEditor}>
            <Code size={13} aria-hidden="true" />
            {isZh ? '新建蓝图' : 'New Blueprint'}
          </Button>
          <IconButton onClick={onClose} aria-label={closeLabel} size="sm" pill>
            <X size={16} weight="bold" aria-hidden="true" />
          </IconButton>
        </div>
      </div>

      <div className="flex flex-col gap-2.5 sm:flex-row sm:items-center">
        <SegmentedControl
          options={tabOptions}
          value={tab}
          onChange={onChangeTab}
          ariaLabel={title}
          size="md"
          className="shrink-0"
        />
        <div
          className="flex min-w-0 flex-1 items-center gap-2 px-3 py-1.5"
          style={{
            backgroundColor: 'var(--omt-surface)',
            borderRadius: 'var(--omt-radius-pill)',
            border: '1px solid var(--omt-outline-variant)',
          }}
        >
          <MagnifyingGlass
            size={15}
            aria-hidden="true"
            style={{ color: 'var(--omt-on-surface-variant)' }}
          />
          <input
            type="search"
            value={search}
            onChange={(e) => onChangeSearch(e.target.value)}
            placeholder={searchPlaceholder}
            aria-label={searchPlaceholder}
            className="min-w-0 flex-1 bg-transparent text-xs outline-none placeholder:opacity-60"
            style={{ color: 'var(--omt-on-surface)' }}
          />
        </div>
      </div>
    </header>
  );
}
