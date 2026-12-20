import catalogJson from '@registry/catalog.json';
import otaManifestJson from '@registry/ota-manifest.json';
import { useMemo, useState } from 'react';
import { useReveal } from '@/hooks/useReveal';
import { COPY, type SiteLocale } from '@/i18n/copy';

interface WidgetRow {
  id: string;
  name: { zh: string; en: string };
  description: { zh: string; en: string };
  category: string;
  supportedSizes: string[];
  channel: 'core' | 'ota';
  version?: string;
}

const CORE_OFFLINE_WIDGETS: readonly WidgetRow[] = [
  {
    id: 'clock',
    name: { zh: '极简时钟', en: 'Clock' },
    description: {
      zh: '独立叶子组件高频刷新，支持 12/24 小时制与问候语，零全局重渲染。',
      en: 'Isolated leaf timer with 12/24h formats and greetings, zero global re-renders.',
    },
    category: 'core',
    supportedSizes: ['2x1', '2x2', '4x2'],
    channel: 'core',
  },
  {
    id: 'quicklinks',
    name: { zh: '快捷导航', en: 'QuickLinks' },
    description: {
      zh: '本地零追踪快捷入口网格，支持拖拽排序与自定义字母/站点图标。',
      en: 'Zero-tracking local shortcut grid with drag sorting and clean letter/favicon icons.',
    },
    category: 'core',
    supportedSizes: ['2x2', '4x2', '4x3'],
    channel: 'core',
  },
  {
    id: 'daily-todo',
    name: { zh: '今日待办', en: 'Daily Todo' },
    description: {
      zh: '轻量离线任务清单，开新标签即见今日焦点，支持即时勾选与本地持久化。',
      en: 'Lightweight offline daily checklist persisted locally in L2 storage.',
    },
    category: 'core',
    supportedSizes: ['2x2', '4x2', '4x3'],
    channel: 'core',
  },
  {
    id: 'scratchpad',
    name: { zh: '灵感速记', en: 'Scratchpad' },
    description: {
      zh: '随手记录的零摩擦草稿本，自动保存至本地存储，随开随写。',
      en: 'Zero-friction local scratchpad with automatic local persistence.',
    },
    category: 'core',
    supportedSizes: ['2x2', '4x2', '4x3'],
    channel: 'core',
  },
  {
    id: 'pomodoro',
    name: { zh: '番茄专注', en: 'Pomodoro' },
    description: {
      zh: '纯离线专注计时器，配合 Zen 模式（Alt+Z）打造无干扰工作流。',
      en: 'Offline focus timer paired seamlessly with Zen Focus Mode (Alt+Z).',
    },
    category: 'core',
    supportedSizes: ['2x1', '2x2'],
    channel: 'core',
  },
  {
    id: 'countdowns',
    name: { zh: '事件倒计时', en: 'Countdowns' },
    description: {
      zh: '自定义重要里程碑与截止日期倒计时，支持多尺寸容器自适应。',
      en: 'Track key milestones and deadlines across adaptive container sizes.',
    },
    category: 'core',
    supportedSizes: ['2x1', '2x2', '4x2'],
    channel: 'core',
  },
  {
    id: 'year-progress',
    name: { zh: '年度进度', en: 'Year Progress' },
    description: {
      zh: '以精确百分比可视化当年、当月与当日的时间流逝。',
      en: 'Visualizes exact year, month, and day progress in clean tabular numerals.',
    },
    category: 'core',
    supportedSizes: ['2x1', '2x2'],
    channel: 'core',
  },
  {
    id: 'habit-heatmap',
    name: { zh: '习惯热力图', en: 'Habit Heatmap' },
    description: {
      zh: '类似提交热力图的每日打卡记录，纯本地保存，支持多主题色阶。',
      en: 'Contribution-style daily habit tracker stored locally with theme-aware tones.',
    },
    category: 'core',
    supportedSizes: ['2x2', '4x2'],
    channel: 'core',
  },
  {
    id: 'bookmarks-explorer',
    name: { zh: '书签浏览器', en: 'Bookmarks Explorer' },
    description: {
      zh: '按需申请可选 bookmarks 权限的本地书签目录浏览组件。',
      en: 'Local folder-tree bookmark browser using opt-in browser permission only.',
    },
    category: 'core',
    supportedSizes: ['2x2', '4x2', '4x3'],
    channel: 'core',
  },
];

const FUN_IDS = new Set([
  'daily-fortune',
  'meal-decider',
  'holiday-countdown',
  'daily-fun-fact',
  'hitokoto-poetry',
  'water-intake-tracker',
]);
const DEV_CATS = new Set(['developer', 'system']);
const INFO_CATS = new Set(['news', 'social', 'finance', 'media']);

type TabKey = 'all' | 'fun' | 'productivity' | 'developer' | 'info' | 'core';

const FORTUNE_ROLLS_ZH = [
  '大吉 · 宜：重构旧代码、提交 PR · 忌：周五下午直接上线',
  '上吉 · 宜：早起清零收件箱、补单测 · 忌：不看 Diff 直接 Force Push',
  '中吉 · 宜：调校桌面壁纸、喝杯美式 · 忌：在生产环境手改配置',
  '小吉 · 宜：准点下班、散步半小时 · 忌：凌晨两点开新坑',
];
const FORTUNE_ROLLS_EN = [
  'Great Luck · Do: Refactor & ship PR · Avoid: Friday 5PM deploys',
  'High Luck · Do: Clear inbox & write tests · Avoid: Blind force push',
  'Steady Luck · Do: Tune wallpaper & pour-over · Avoid: Live prod edits',
  'Calm Luck · Do: Log off on time · Avoid: 2AM new repo impulses',
];
const MEAL_ROLLS_ZH = [
  '今日钦定：猪骨浓汤拉面（再点重抽）',
  '今日钦定：番茄牛腩盖饭（再点重抽）',
  '今日钦定：香煎三文鱼波奇碗（再点重抽）',
  '今日钦定：脆皮烧鸭双拼饭（再点重抽）',
  '今日钦定：潮汕牛肉粿条（再点重抽）',
];
const MEAL_ROLLS_EN = [
  'Picked: Tonkotsu Ramen (click to reroll)',
  'Picked: Seared Salmon Poke (click to reroll)',
  'Picked: Crispy Duck Rice (click to reroll)',
  'Picked: Sourdough Melt & Oat Latte (click to reroll)',
];
const FACT_ROLLS_ZH = [
  '冷知识：人眨一次眼约 300ms，足够 OhMyTab 完整冷启动 18 次。',
  '冷知识：16.67ms 是 60Hz 显示器单帧时长，也是 OhMyTab 的零白屏红线。',
  '冷知识：Wallpaper Engine .pkg 中的 TEX 文件本质上封装了 GPU 压缩纹理或精灵表。',
];
const FACT_ROLLS_EN = [
  'Fun fact: A human blink (~300ms) is 18× longer than OhMyTab’s cold start.',
  'Fun fact: 16.67ms is a single 60Hz frame — OhMyTab’s zero-FOUC ceiling.',
  'Fun fact: Wallpaper Engine .pkg TEX files pack GPU-compressed textures and sprite sheets.',
];

function getHolidayWhisper(locale: SiteLocale): string {
  const now = new Date();
  const minsLeft = Math.max(0, 18 * 60 - (now.getHours() * 60 + now.getMinutes()));
  const day = now.getDay();
  const toWeekend = day === 0 || day === 6 ? 0 : 6 - day;
  if (locale === 'zh') {
    const offStr =
      minsLeft === 0
        ? '今日已下班'
        : `距 18:00 下班还有 ${Math.floor(minsLeft / 60)} 小时 ${minsLeft % 60} 分钟`;
    return `${offStr} · 距周末 ${toWeekend} 天`;
  }
  const offStr =
    minsLeft === 0
      ? 'Already off work'
      : `${Math.floor(minsLeft / 60)}h ${minsLeft % 60}m until 18:00`;
  return `${offStr} · ${toWeekend}d to weekend`;
}

interface WidgetAtlasProps {
  locale: SiteLocale;
}

export function WidgetAtlas({ locale }: WidgetAtlasProps) {
  const t = COPY[locale].widgets;
  const reveal = useReveal(0.1);
  const [tab, setTab] = useState<TabKey>('all');
  const [eggCount, setEggCount] = useState<Record<string, number>>({});

  const triggerRowEgg = (id: string) => {
    setEggCount((prev) => ({ ...prev, [id]: (prev[id] ?? 0) + 1 }));
  };

  const getRowEggText = (id: string): string | null => {
    const n = eggCount[id];
    if (!n) return null;
    if (id === 'daily-fortune') {
      const list = locale === 'zh' ? FORTUNE_ROLLS_ZH : FORTUNE_ROLLS_EN;
      return list[(n - 1) % list.length] ?? null;
    }
    if (id === 'meal-decider') {
      const list = locale === 'zh' ? MEAL_ROLLS_ZH : MEAL_ROLLS_EN;
      return list[(n - 1) % list.length] ?? null;
    }
    if (id === 'holiday-countdown') {
      return getHolidayWhisper(locale);
    }
    if (id === 'daily-fun-fact') {
      const list = locale === 'zh' ? FACT_ROLLS_ZH : FACT_ROLLS_EN;
      return list[(n - 1) % list.length] ?? null;
    }
    return null;
  };

  const allWidgets = useMemo<WidgetRow[]>(() => {
    const ota = (catalogJson.declarativeWidgets ?? []).map((w) => ({
      id: w.id,
      name: w.name,
      description: w.description,
      category: w.category,
      supportedSizes: w.supportedSizes,
      channel: 'ota' as const,
      version: w.version,
    }));
    return [...ota, ...CORE_OFFLINE_WIDGETS];
  }, []);

  const visibleWidgets = useMemo(() => {
    return allWidgets.filter((w) => {
      if (tab === 'all') return true;
      if (tab === 'core') return w.channel === 'core';
      if (w.channel === 'core') return false;
      if (tab === 'fun') return FUN_IDS.has(w.id) || w.category === 'fun';
      if (tab === 'developer') return DEV_CATS.has(w.category);
      if (tab === 'info') return INFO_CATS.has(w.category);
      return (
        !FUN_IDS.has(w.id) && !DEV_CATS.has(w.category) && !INFO_CATS.has(w.category)
      );
    });
  }, [allWidgets, tab]);

  const tabOrder: readonly TabKey[] = [
    'all',
    'fun',
    'productivity',
    'developer',
    'info',
    'core',
  ];

  return (
    <section
      id="widgets"
      className="scroll-mt-16 mx-auto max-w-[1600px] px-5 py-24 sm:px-8 sm:py-40 lg:px-12 lg:py-48"
    >
      <div ref={reveal.ref} data-visible={reveal.visible} className="reveal">
        {/* Giant 30 + Editorial Intro */}
        <div className="grid grid-cols-1 gap-8 lg:grid-cols-12 lg:items-end">
          <div className="lg:col-span-4">
            <div
              className="mono type-giant-figure font-medium select-none"
              style={{ color: 'var(--ink)' }}
            >
              {allWidgets.length}
            </div>
          </div>
          <div className="lg:col-span-8">
            <h2
              className="text-3xl font-medium leading-[1.15] tracking-[-0.03em] sm:text-4xl lg:text-5xl"
              style={{ color: 'var(--ink)' }}
            >
              {locale === 'zh' ? (
                <>
                  30 款小组件，
                  <span className="key-sweep key-sweep-accent">声明式免审核 OTA</span>{' '}
                  热更新。
                </>
              ) : (
                <>
                  30 widgets,{' '}
                  <span className="key-sweep key-sweep-accent">store-safe OTA</span>{' '}
                  without review delays.
                </>
              )}
            </h2>
            <p
              className="mt-5 max-w-2xl text-sm leading-relaxed sm:text-base"
              style={{ color: 'var(--ink-secondary)' }}
            >
              {locale === 'zh' ? (
                <>
                  <span className="key-sweep">9 款离线核心</span> +{' '}
                  <span className="key-sweep key-sweep-d1">21 款声明式 OTA</span>
                  ，纯 JSON/YAML 双 CDN 分发，
                  <span className="key-sweep key-sweep-d2">
                    更新绝不覆盖你的本地配置
                  </span>
                  。
                </>
              ) : (
                <>
                  <span className="key-sweep">9 offline core</span> +{' '}
                  <span className="key-sweep key-sweep-d1">21 declarative OTA</span> —
                  pure JSON/YAML with{' '}
                  <span className="key-sweep key-sweep-d2">zero remote code</span>.
                </>
              )}
            </p>
            <div className="mono mt-4 text-xs" style={{ color: 'var(--ink-dim)' }}>
              {t.otaLabel}: rev #{otaManifestJson.revision} ·{' '}
              {otaManifestJson.updatedAt.slice(0, 10)} · jsDelivr + GitHub Pages
            </div>
          </div>
        </div>

        {/* Minimal Hairline Underline Tabs (Zero Pills) */}
        <div className="rule mt-16 flex flex-wrap gap-6 border-b pb-0">
          {tabOrder.map((key) => {
            const active = tab === key;
            return (
              <button
                key={key}
                type="button"
                onClick={() => setTab(key)}
                className="cursor-pointer pb-3.5 text-sm font-medium transition-colors"
                style={{
                  color: active ? 'var(--ink)' : 'var(--ink-secondary)',
                  borderBottom: active
                    ? '2px solid var(--ink)'
                    : '2px solid transparent',
                  marginBottom: '-1px',
                }}
              >
                {t.tabs[key]}
              </button>
            );
          })}
        </div>

        {/* Full-Width Swiss Specimen Table — Zero Cards */}
        <div className="mt-2">
          <div
            className="rule hidden grid-cols-12 gap-6 border-b py-3 text-[11px] tracking-wider uppercase md:grid"
            style={{ color: 'var(--ink-dim)' }}
          >
            <span className="mono col-span-1">#</span>
            <span className="col-span-3">{t.colName}</span>
            <span className="col-span-5">{t.colDesc}</span>
            <span className="col-span-2">{t.colSizes}</span>
            <span className="col-span-1 text-right">{t.colChannel}</span>
          </div>

          {visibleWidgets.map((w, idx) => {
            const isPlayable =
              w.id === 'daily-fortune' ||
              w.id === 'meal-decider' ||
              w.id === 'holiday-countdown' ||
              w.id === 'daily-fun-fact';
            const eggLine = isPlayable ? getRowEggText(w.id) : null;

            return (
              <div
                key={w.id}
                className="rule border-b transition-colors hover:bg-white/[0.025]"
              >
                <div className="grid grid-cols-1 gap-2 py-4 md:grid-cols-12 md:items-baseline md:gap-6">
                  <span
                    className="mono hidden text-xs md:col-span-1 md:block"
                    style={{ color: 'var(--ink-dim)' }}
                  >
                    {String(idx + 1).padStart(2, '0')}
                  </span>
                  <div className="flex items-baseline justify-between gap-2 md:col-span-3 md:block">
                    {isPlayable ? (
                      <button
                        type="button"
                        onClick={() => triggerRowEgg(w.id)}
                        className="group inline-flex cursor-pointer items-center gap-2 text-left text-sm font-medium sm:text-[15px]"
                        style={{ color: 'var(--ink)' }}
                      >
                        <span className="underline decoration-white/25 underline-offset-4 group-hover:decoration-white">
                          {w.name[locale]}
                        </span>
                        <span
                          className="mono text-[10px]"
                          style={{ color: 'var(--accent)' }}
                        >
                          {locale === 'zh' ? '点我试试' : 'try'}
                        </span>
                      </button>
                    ) : (
                      <span
                        className="text-sm font-medium sm:text-[15px]"
                        style={{ color: 'var(--ink)' }}
                      >
                        {w.name[locale]}
                      </span>
                    )}
                    <span
                      className="mono text-[11px] md:hidden"
                      style={{
                        color: w.channel === 'ota' ? 'var(--accent)' : 'var(--ink-dim)',
                      }}
                    >
                      {w.channel === 'ota' ? t.otaBadge : t.coreBadge}
                    </span>
                  </div>
                  <p
                    className="m-0 text-xs leading-relaxed sm:text-sm md:col-span-5"
                    style={{ color: 'var(--ink-secondary)' }}
                  >
                    {w.description[locale]}
                  </p>
                  <div
                    className="mono text-xs md:col-span-2"
                    style={{ color: 'var(--ink-dim)' }}
                  >
                    {w.supportedSizes.join(' · ')}
                  </div>
                  <div
                    className="mono hidden text-right text-xs md:col-span-1 md:block"
                    style={{
                      color: w.channel === 'ota' ? 'var(--accent)' : 'var(--ink-dim)',
                    }}
                  >
                    {w.channel === 'ota' ? 'OTA' : 'CORE'}
                  </div>
                </div>
                {eggLine && (
                  <div
                    className="mono pb-4 text-xs md:pl-[8.333%]"
                    style={{ color: 'var(--accent)' }}
                  >
                    ↳ {eggLine}
                  </div>
                )}
              </div>
            );
          })}
        </div>

        {/* 4+1 Adapters & Null-Origin Sandbox */}
        <div className="mt-20 grid grid-cols-1 gap-10 lg:grid-cols-12">
          <div className="lg:col-span-4">
            <h3
              className="text-xl font-medium tracking-tight sm:text-2xl"
              style={{ color: 'var(--ink)' }}
            >
              {t.adaptersTitle}
            </h3>
          </div>
          <div className="grid grid-cols-1 gap-8 sm:grid-cols-2 lg:col-span-8">
            {t.adapters.map((a) => (
              <div key={a.name} className="rule border-t pt-5">
                <div
                  className="mono text-xs font-medium"
                  style={{ color: 'var(--ink)' }}
                >
                  {a.name}
                </div>
                <p
                  className="mt-3 text-sm leading-relaxed"
                  style={{ color: 'var(--ink-secondary)' }}
                >
                  {a.desc}
                </p>
              </div>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}
