import { useReveal } from '@/hooks/useReveal';
import type { SiteLocale } from '@/i18n/copy';

interface DeveloperEcosystemSectionProps {
  locale: SiteLocale;
}

const CAPABILITIES_ZH = [
  {
    code: 'CSS',
    title: 'Pro CSS 工作室 & 安全逃生模式',
    summary:
      '内置完整 --omt-* 语义令牌与 data-omt-part 选择器自动补全，所写即所得。样式写坏导致界面错乱时，支持一键开启 Safe Style Mode 瞬间回退到纯净默认外观，绝不锁死页面。',
  },
  {
    code: 'YAML',
    title: '内置声明式组件编辑器',
    summary:
      '无需写一行 React 代码即可创作或改造组件。内置 YAML / JSON 蓝图编辑器，原生支持 7 条数据管线（static / http-json / rss-atom / ical / local-kv / browser / system）与零代码交互动作。',
  },
  {
    code: 'SDK',
    title: 'JS 开发者模式 & 四档安全护栏',
    summary:
      '面向高阶开发者提供 disabled / strict-local / allowlisted / experimental 四档权限阶梯与全局一键 Kill Switch。第三方 .omtw / .js 插件强制隔离在 Null-Origin 沙箱中，经 Valibot 校验的 omt:* RPC 桥与 @ohmytab/widget-sdk 通信。',
  },
] as const;

const CAPABILITIES_EN = [
  {
    code: 'CSS',
    title: 'Pro CSS Studio & Safe Style Recovery',
    summary:
      'Live custom CSS editor with --omt-* semantic token and data-omt-part selector autocomplete. If custom rules ever break your layout, one-click Safe Style Mode restores a clean canvas without losing your code.',
  },
  {
    code: 'YAML',
    title: 'Embedded Declarative Widget Editor',
    summary:
      'Author or remix widgets in YAML/JSON with zero React boilerplate. Powered by a zero-eval runtime spanning 7 data pipelines (static, http-json, rss-atom, ical, local-kv, browser, system) and declarative actions.',
  },
  {
    code: 'SDK',
    title: 'JS Developer Mode & 4-Tier Guardrails',
    summary:
      'Four-tier Developer Options (disabled, strict-local, allowlisted, experimental) paired with a global Kill Switch. Third-party .omtw/.js widgets run in a Null-Origin MV3 sandbox over a Valibot-validated omt:* RPC bridge and @ohmytab/widget-sdk.',
  },
] as const;

const TECH_STACK = [
  {
    name: 'WXT · MV3',
    roleZh: '跨 Chrome / Edge 构建框架',
    roleEn: 'Cross-browser MV3 framework',
  },
  {
    name: 'React 19 + TS',
    roleZh: '严格模式叶子隔离渲染',
    roleEn: 'Strict-mode isolated rendering',
  },
  {
    name: 'Tailwind CSS v4',
    roleZh: '零运行时 CSS-in-JS 语义令牌',
    roleEn: 'Zero-runtime semantic tokens',
  },
  {
    name: 'Zustand + Valibot',
    roleZh: '原子切片订阅与强 Schema 校验',
    roleEn: 'Atomic slices & schema validation',
  },
  {
    name: 'Material Color Utilities',
    roleZh: '原生 HCT 感知色阶与壁纸量化',
    roleEn: 'HCT color space & quantization',
  },
  {
    name: 'WebGL2 + OPFS',
    roleZh: 'WE .pkg 场景渲染与本地大文件缓存',
    roleEn: 'WE .pkg WebGL2 & local OPFS',
  },
  {
    name: 'Phosphor Icons',
    roleZh: '构建期权重裁剪零冗余图标',
    roleEn: 'Build-time pruned vector icons',
  },
  {
    name: 'Vitest + Playwright + Axe',
    roleZh: '10 项 pnpm gate 自动化质量门禁',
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
              className="text-3xl font-medium leading-[1.12] tracking-[-0.035em] sm:text-4xl lg:text-5xl"
              style={{ color: 'var(--ink)' }}
            >
              {locale === 'zh'
                ? '为折腾而生：自定义 CSS、蓝图编辑与 JS 沙箱。'
                : 'Built for tinkerers: Custom CSS, Blueprint Editor, and JS Sandbox.'}
            </h2>
          </div>
          <div className="lg:col-span-5">
            <p
              className="text-sm leading-relaxed sm:text-base"
              style={{ color: 'var(--ink-secondary)' }}
            >
              {locale === 'zh'
                ? '普通用户开箱即用；极客与开发者可以一路下钻到底层 CSS、声明式 YAML 蓝图乃至独立 JS 沙箱扩展，每一步都有安全兜底。'
                : 'Effortless on day one, endlessly hackable when you want more — from live CSS tokens to declarative YAML blueprints and isolated JS sandbox widgets.'}
            </p>
          </div>
        </div>

        {/* 3 Open Architectural Columns: Custom CSS / Widget Editor / JS Developer Sandbox */}
        <div className="rule mt-14 grid grid-cols-1 gap-10 border-t pt-10 lg:grid-cols-3">
          {items.map((item) => (
            <div key={item.code}>
              <div className="flex items-baseline gap-3">
                <span className="mono text-xs" style={{ color: 'var(--accent)' }}>
                  {item.code}
                </span>
                <h3
                  className="text-lg font-medium tracking-tight"
                  style={{ color: 'var(--ink)' }}
                >
                  {item.title}
                </h3>
              </div>
              <p
                className="mt-3.5 text-sm leading-relaxed"
                style={{ color: 'var(--ink-secondary)' }}
              >
                {item.summary}
              </p>
            </div>
          ))}
        </div>

        {/* Clean Hairlined Tech Stack Matrix */}
        <div className="mt-20">
          <div
            className="mono mb-4 text-xs tracking-[0.14em] uppercase"
            style={{ color: 'var(--ink-dim)' }}
          >
            {locale === 'zh'
              ? '技术栈与工程底座（Zero Bloat · Zero Telemetry）'
              : 'TECHNOLOGY STACK & ENGINEERING FOUNDATION'}
          </div>
          <div className="rule grid grid-cols-1 border-t sm:grid-cols-2 lg:grid-cols-4">
            {TECH_STACK.map((tech) => (
              <div key={tech.name} className="rule border-b py-5 sm:pr-6">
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
