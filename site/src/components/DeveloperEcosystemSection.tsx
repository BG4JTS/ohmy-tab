import { useReveal } from '@/hooks/useReveal';
import type { SiteLocale } from '@/i18n/copy';

interface DeveloperEcosystemSectionProps {
  locale: SiteLocale;
}

const CAPABILITIES_ZH = [
  {
    code: 'L3 · CSS',
    title: 'Pro CSS 工作室',
    punch: '改坏了也能一键秒回默认。',
    highlight: '--omt-* 令牌自动补全 + Safe Style Mode',
    rest: '，所写即所得，绝不锁死桌面。',
  },
  {
    code: 'NO-CODE · YAML',
    title: '内置组件蓝图编辑器',
    punch: '不写 React 也能造小组件。',
    highlight: '7 条数据管线 + 声明式交互动作',
    rest: '，支持 JSON/HTTP/RSS/iCal/本地 KV。',
  },
  {
    code: 'SANDBOX · JS',
    title: 'JS 开发者模式 & SDK',
    punch: '高自由度，零越权风险。',
    highlight: '4 档权限开关 + 全局 Kill Switch',
    rest: '，Null-Origin 沙箱与 @ohmytab/widget-sdk 隔离通信。',
  },
] as const;

const CAPABILITIES_EN = [
  {
    code: 'L3 · CSS',
    title: 'Pro CSS Studio',
    punch: 'Break nothing permanently.',
    highlight: '--omt-* autocomplete + Safe Style Mode',
    rest: ' with live preview and one-click clean rollback.',
  },
  {
    code: 'NO-CODE · YAML',
    title: 'Declarative Widget Editor',
    punch: 'Build widgets without React.',
    highlight: '7 data pipelines + zero-eval actions',
    rest: ' spanning HTTP JSON, RSS, iCal, and local KV.',
  },
  {
    code: 'SANDBOX · JS',
    title: 'JS Dev Mode & SDK',
    punch: 'Full power, hard boundaries.',
    highlight: '4-tier guardrails + global Kill Switch',
    rest: ' inside a Null-Origin sandbox over @ohmytab/widget-sdk.',
  },
] as const;

const TECH_STACK = [
  {
    name: 'WXT · MV3',
    roleZh: '跨 Chrome / Edge 现代扩展架构',
    roleEn: 'Cross-browser MV3 framework',
  },
  {
    name: 'React 19 + TS',
    roleZh: '严格模式叶子隔离渲染',
    roleEn: 'Strict-mode isolated rendering',
  },
  {
    name: 'Tailwind CSS v4',
    roleZh: '零运行时 CSS-in-JS',
    roleEn: 'Zero-runtime semantic tokens',
  },
  {
    name: 'Zustand + Valibot',
    roleZh: '原子切片与强 Schema 校验',
    roleEn: 'Atomic slices & schema guard',
  },
  {
    name: 'Material Color Utilities',
    roleZh: '原生 HCT 色彩空间与量化',
    roleEn: 'HCT color space & quantization',
  },
  {
    name: 'WebGL2 + OPFS',
    roleZh: 'WE .pkg 场景与本地流式缓存',
    roleEn: 'WE .pkg WebGL2 & local OPFS',
  },
  {
    name: 'Phosphor Icons',
    roleZh: '构建期按权重裁剪零冗余',
    roleEn: 'Build-time pruned icons',
  },
  {
    name: 'Vitest + Playwright + Axe',
    roleZh: '10 项 pnpm gate 自动化门禁',
    roleEn: '10-gate automated QA & A11y',
  },
] as const;

export function DeveloperEcosystemSection({ locale }: DeveloperEcosystemSectionProps) {
  const reveal = useReveal(0.12);
  const items = locale === 'zh' ? CAPABILITIES_ZH : CAPABILITIES_EN;

  return (
    <section
      id="developers"
      className="scroll-mt-16 mx-auto max-w-[1600px] px-5 py-24 sm:px-8 sm:py-36 lg:px-12 lg:py-44"
    >
      <div ref={reveal.ref} data-visible={reveal.visible} className="reveal">
        <div className="grid grid-cols-1 gap-8 lg:grid-cols-12 lg:items-end">
          <div className="lg:col-span-7">
            <h2
              className="text-3xl font-medium leading-[1.15] tracking-[-0.035em] sm:text-4xl lg:text-5xl"
              style={{ color: 'var(--ink)' }}
            >
              {locale === 'zh' ? (
                <>
                  为折腾而生：
                  <span className="key-sweep key-sweep-accent">自定义 CSS</span>、
                  <span className="key-sweep key-sweep-d1">组件编辑</span>与{' '}
                  <span className="key-sweep key-sweep-d2">JS 沙箱</span>。
                </>
              ) : (
                <>
                  Built for tinkerers:{' '}
                  <span className="key-sweep key-sweep-accent">Custom CSS</span>,{' '}
                  <span className="key-sweep key-sweep-d1">YAML Editor</span> &{' '}
                  <span className="key-sweep key-sweep-d2">JS Sandbox</span>.
                </>
              )}
            </h2>
          </div>
          <div className="lg:col-span-5">
            <p
              className="text-sm leading-relaxed sm:text-base"
              style={{ color: 'var(--ink-secondary)' }}
            >
              {locale === 'zh'
                ? '开箱顺手，下钻无上限——每一层定制都自带安全兜底。'
                : 'Effortless on day one, endlessly hackable when you want more — with hard safety rails at every layer.'}
            </p>
          </div>
        </div>

        {/* Spotlight 3-Column Capabilities (Hover Illuminates + Sweeps Top Accent Hairline) */}
        <div className="spotlight-list rule mt-14 grid grid-cols-1 gap-10 border-t pt-0 lg:grid-cols-3">
          {items.map((item) => (
            <div key={item.code} className="spotlight-item pt-8">
              <div className="mono text-xs" style={{ color: 'var(--accent)' }}>
                {item.code}
              </div>
              <h3
                className="mt-2 text-xl font-medium tracking-tight"
                style={{ color: 'var(--ink)' }}
              >
                {item.title}
              </h3>
              <p className="mt-2 text-sm font-medium" style={{ color: 'var(--ink)' }}>
                {item.punch}
              </p>
              <p
                className="mt-2.5 text-sm leading-relaxed"
                style={{ color: 'var(--ink-secondary)' }}
              >
                <span className="key-sweep">{item.highlight}</span>
                {item.rest}
              </p>
            </div>
          ))}
        </div>

        {/* Interactive Spotlight Tech Stack Matrix */}
        <div className="mt-20">
          <div
            className="mono mb-4 text-xs tracking-[0.14em] uppercase"
            style={{ color: 'var(--ink-dim)' }}
          >
            {locale === 'zh'
              ? '技术栈与工程底座（Zero Bloat · Zero Telemetry）'
              : 'TECHNOLOGY STACK & ENGINEERING FOUNDATION'}
          </div>
          <div className="spotlight-list rule grid grid-cols-1 border-t sm:grid-cols-2 lg:grid-cols-4">
            {TECH_STACK.map((tech) => (
              <div
                key={tech.name}
                className="spotlight-item rule border-b py-5 sm:pr-6"
              >
                <div
                  className="mono text-sm font-medium"
                  style={{ color: 'var(--ink)' }}
                >
                  {tech.name}
                </div>
                <div
                  className="mt-1.5 text-xs leading-relaxed"
                  style={{ color: 'var(--ink-secondary)' }}
                >
                  {locale === 'zh' ? tech.roleZh : tech.roleEn}
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}
