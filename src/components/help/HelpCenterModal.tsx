import {
  ArrowSquareOut,
  BookOpen,
  ChatCircleText,
  Compass,
  Keyboard,
  Question,
  ShieldCheck,
  X,
} from '@phosphor-icons/react';
import { lazy, Suspense, useEffect, useId, useState } from 'react';
import { getExtensionVersion } from '@/components/debug/debug-diagnostics';
import { useI18n } from '@/i18n/use-i18n';
import { Badge, Button, Dialog, IconButton } from '@/ui';
import { markWhatsNewSeen } from '@/utils/onboarding-storage';
import { QuickStartTab } from './QuickStartTab';

const LazyShortcutsTab = lazy(() =>
  import('./ShortcutsTab').then((m) => ({ default: m.ShortcutsTab })),
);
const LazyFaqPrivacyTab = lazy(() =>
  import('./FaqPrivacyTab').then((m) => ({ default: m.FaqPrivacyTab })),
);
const LazyFeedbackAboutTab = lazy(() =>
  import('./FeedbackAboutTab').then((m) => ({ default: m.FeedbackAboutTab })),
);

export type HelpTabId = 'quickstart' | 'shortcuts' | 'faq' | 'feedback';

export interface HelpCenterModalProps {
  initialTab?: HelpTabId;
  hasWhatsNew?: boolean;
  onClose: () => void;
  onStartOnboarding?: () => void;
  onStartTour?: () => void;
}

const HELP_TABS: readonly {
  id: HelpTabId;
  labelKey:
    | 'help.tab.quickstart'
    | 'help.tab.shortcuts'
    | 'help.tab.faq'
    | 'help.tab.feedback';
}[] = [
  { id: 'quickstart', labelKey: 'help.tab.quickstart' },
  { id: 'shortcuts', labelKey: 'help.tab.shortcuts' },
  { id: 'faq', labelKey: 'help.tab.faq' },
  { id: 'feedback', labelKey: 'help.tab.feedback' },
];

export default function HelpCenterModal({
  initialTab = 'quickstart',
  hasWhatsNew = false,
  onClose,
  onStartOnboarding,
  onStartTour,
}: HelpCenterModalProps) {
  const { t, resolvedLocale } = useI18n(['help', 'desktop']);
  const titleId = useId();
  const [activeTab, setActiveTab] = useState<HelpTabId>(initialTab);
  const version = getExtensionVersion();
  const docsUrl = resolvedLocale.startsWith('zh')
    ? 'https://docs.bg4jts.cn/zh/ohmytab/'
    : 'https://docs.bg4jts.cn/ohmytab/';

  useEffect(() => {
    setActiveTab(initialTab);
  }, [initialTab]);

  useEffect(() => {
    if (hasWhatsNew) {
      markWhatsNewSeen(version);
    }
  }, [hasWhatsNew, version]);

  const handleStartOnboarding = () => {
    onClose();
    if (onStartOnboarding) {
      onStartOnboarding();
    } else {
      window.dispatchEvent(new CustomEvent('omt:start-onboarding'));
    }
  };

  const handleStartTour = () => {
    onClose();
    if (onStartTour) {
      onStartTour();
    } else {
      window.dispatchEvent(new CustomEvent('omt:start-tour'));
    }
  };

  const renderTabIcon = (id: HelpTabId) => {
    switch (id) {
      case 'quickstart':
        return <Compass size={14} aria-hidden="true" />;
      case 'shortcuts':
        return <Keyboard size={14} aria-hidden="true" />;
      case 'faq':
        return <ShieldCheck size={14} aria-hidden="true" />;
      case 'feedback':
        return <ChatCircleText size={14} aria-hidden="true" />;
    }
  };

  return (
    <Dialog
      open
      onClose={onClose}
      ariaLabelledBy={titleId}
      maxWidthClassName="max-w-2xl"
      className="gap-4 p-6"
    >
      <div className="flex items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <Question
            size={20}
            weight="duotone"
            aria-hidden="true"
            style={{ color: 'var(--omt-primary)' }}
          />
          <h2 id={titleId} className="text-base font-semibold">
            {t('help.title')}
          </h2>
          {hasWhatsNew ? (
            <Badge tone="primary" size="sm">
              {t('help.whatsNewBanner', { version })}
            </Badge>
          ) : null}
        </div>
        <IconButton onClick={onClose} aria-label={t('help.close')} size="sm" pill>
          <X size={16} weight="bold" aria-hidden="true" />
        </IconButton>
      </div>

      <div
        role="tablist"
        aria-label={t('help.title')}
        className="flex flex-wrap gap-1.5"
      >
        {HELP_TABS.map((tab) => {
          const active = activeTab === tab.id;
          return (
            <Button
              key={tab.id}
              role="tab"
              aria-selected={active}
              variant={active ? 'primary' : 'secondary'}
              size="sm"
              pill
              onClick={() => setActiveTab(tab.id)}
            >
              {renderTabIcon(tab.id)}
              <span>{t(tab.labelKey)}</span>
            </Button>
          );
        })}
      </div>

      <div role="tabpanel">
        {activeTab === 'quickstart' ? (
          <QuickStartTab
            onStartOnboarding={handleStartOnboarding}
            onStartTour={handleStartTour}
          />
        ) : null}
        {activeTab === 'shortcuts' ? (
          <Suspense fallback={null}>
            <LazyShortcutsTab />
          </Suspense>
        ) : null}
        {activeTab === 'faq' ? (
          <Suspense fallback={null}>
            <LazyFaqPrivacyTab />
          </Suspense>
        ) : null}
        {activeTab === 'feedback' ? (
          <Suspense fallback={null}>
            <LazyFeedbackAboutTab hasWhatsNew={hasWhatsNew} />
          </Suspense>
        ) : null}
      </div>

      <div
        className="flex flex-wrap items-center justify-between gap-2 border-t pt-3"
        style={{ borderColor: 'var(--omt-outline-variant)' }}
      >
        <span className="text-xs" style={{ color: 'var(--omt-on-surface-variant)' }}>
          {t('help.footer.docsHint')}
        </span>
        <a
          href={docsUrl}
          target="_blank"
          rel="noopener noreferrer"
          className="omt-focus-ring inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 text-xs font-medium no-underline transition-colors"
          style={{
            backgroundColor: 'var(--omt-surface-high)',
            color: 'var(--omt-on-surface)',
          }}
        >
          <BookOpen size={14} aria-hidden="true" />
          <span>{t('help.footer.docsLink')}</span>
          <ArrowSquareOut size={12} aria-hidden="true" />
        </a>
      </div>
    </Dialog>
  );
}
