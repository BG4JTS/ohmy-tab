---

title: CSS 语义令牌与部件选择器字典
description: OhMyTab 全量可视化可控 --omt-* 令牌、data-omt-part 稳定部件选择器与 CSS 净化安全白名单参考。
---

# CSS 语义令牌与部件选择器字典

本文档面向主题作者与 **Pro CSS** 创作者（Reference 字典），汇总三层样式工坊中可用的 `--omt-*` 语义变量、`data-omt-part` 稳定部件选择器与 CSS 安全净化规则。

> 如果你想直接套用现成配方或使用点选调样式，请阅读 [三大范式与样式工坊](../user/styling-and-css.md)。

---

## 1. 可视化令牌与稳定部件选择器（自动同步）

以下表格由 `pnpm docs:sync` 从 `src/themes/style-controls-catalog.ts` 与 `src/themes/omt-parts.ts` 自动提取，与扩展运行时保持 100% 一致：

<!-- AUTO-DOCS:START:css-tokens-and-parts:zh -->
### 可视化可控 CSS 令牌

| 令牌                         | 界面标签     | 类型     | 默认值                       | 取值范围     | 对比度配对令牌      |
| :--------------------------- | :----------- | :------- | :--------------------------- | :----------- | :------------------ |
| `--omt-omnibar-radius`       | 圆角半径     | `range`  | `12px`                       | 0–48px       | —                   |
| `--omt-omnibar-max-width`    | 最大宽度     | `range`  | `672px`                      | 360–960px    | —                   |
| `--omt-omnibar-blur`         | 背景模糊     | `range`  | `14px`                       | 0–40px       | —                   |
| `--omt-omnibar-border-width` | 边框宽度     | `range`  | `1px`                        | 0–4px        | —                   |
| `--omt-omnibar-font-size`    | 字体大小     | `range`  | `15px`                       | 12–24px      | —                   |
| `--omt-omnibar-bg`           | 背景色       | `color`  | `#232a30`                    | —            | `--omt-on-surface`  |
| `--omt-clock-size`           | 时间字号     | `range`  | `68px`                       | 36–128px     | —                   |
| `--omt-clock-weight`         | 字体粗细     | `select` | `300`                        | —            | —                   |
| `--omt-clock-letter-spacing` | 字间距       | `range`  | `-0.02em`                    | -0.08–0.16em | —                   |
| `--omt-clock-meta-size`      | 日期字号     | `range`  | `14px`                       | 11–24px      | —                   |
| `--omt-clock-color`          | 时钟颜色     | `color`  | `#f1f5f4`                    | —            | `--omt-bg`          |
| `--omt-card-radius`          | 卡片圆角     | `range`  | `16px`                       | 0–40px       | —                   |
| `--omt-card-blur`            | 卡片模糊     | `range`  | `14px`                       | 0–40px       | —                   |
| `--omt-card-border-width`    | 边框宽度     | `range`  | `1px`                        | 0–4px        | —                   |
| `--omt-card-padding`         | 内边距       | `range`  | `16px`                       | 8–32px       | —                   |
| `--omt-grid-gap`             | 网格间距     | `range`  | `16px`                       | 6–32px       | —                   |
| `--omt-grid-row-height`      | 网格行高     | `range`  | `120px`                      | 88–168px     | —                   |
| `--omt-app-icon-size`        | 图标大小     | `range`  | `56px`                       | 40–76px      | —                   |
| `--omt-app-icon-radius`      | 图标圆角     | `range`  | `24%`                        | 0–50%        | —                   |
| `--omt-dock-radius`          | 底栏圆角     | `range`  | `16px`                       | 0–48px       | —                   |
| `--omt-dock-blur`            | 底栏模糊     | `range`  | `18px`                       | 0–40px       | —                   |
| `--omt-dock-offset-bottom`   | 底部距离     | `range`  | `20px`                       | 4–56px       | —                   |
| `--omt-dock-scale`           | 底栏缩放     | `range`  | `1`                          | 0.8–1.25     | —                   |
| `--omt-duration`             | 动效时长     | `range`  | `180ms`                      | 0–500ms      | —                   |
| `--omt-ease`                 | 缓动曲线     | `select` | `cubic-bezier(0.2, 0, 0, 1)` | —            | —                   |
| `--omt-primary`              | 主题强调色   | `color`  | `#3b8f77`                    | —            | `--omt-on-primary`  |
| `--omt-bg`                   | 画布背景色   | `color`  | `#0f1214`                    | —            | `--omt-on-bg`       |
| `--omt-surface-low`          | 卡片表面色   | `color`  | `#161b1f`                    | —            | `--omt-on-surface`  |
| `--omt-on-surface`           | 主文字颜色   | `color`  | `#e6ecea`                    | —            | `--omt-surface-low` |
| `--omt-outline-variant`      | 细线边框色   | `color`  | `#4d5d58`                    | —            | —                   |
| `--omt-font-custom`          | 自定义字体栈 | `text`   | `system-ui, sans-serif`      | —            | —                   |

### 稳定部件选择器（`data-omt-part`）

`[data-omt-part="canvas"]`、`[data-omt-part="hero-clock"]`、`[data-omt-part="hero-clock-time"]`、`[data-omt-part="hero-clock-meta"]`、`[data-omt-part="omnibar-wrap"]`、`[data-omt-part="omnibar"]`、`[data-omt-part="omnibar-engine"]`、`[data-omt-part="omnibar-input"]`、`[data-omt-part="omnibar-submit"]`、`[data-omt-part="omnibar-dropdown"]`、`[data-omt-part="desktop-grid"]`、`[data-omt-part="widget-slot"]`、`[data-omt-part="widget-card"]`、`[data-omt-part="widget-header"]`、`[data-omt-part="app-tile"]`、`[data-omt-part="app-icon"]`、`[data-omt-part="app-label"]`、`[data-omt-part="dock"]`、`[data-omt-part="footer"]`、`[data-omt-part="overlay-surface"]`
<!-- AUTO-DOCS:END:css-tokens-and-parts:zh -->

---

## 2. `data-omt-part` DOM 结构层级示意

你可以在 Pro CSS 或 L2 元素规则中通过 `[data-omt-part="..."]` 精准选中页面各区域，无需依赖可能随重构变化的 Tailwind 内部类名：

```text
html[data-paradigm="zen-bento|material-you-m3|terminal-mono"][data-mode="light|dark"]
├── [data-omt-part="wallpaper-backdrop"]   # 壁纸与动态场景底层
├── [data-omt-part="clock-hero"]           # 主时钟容器
│   ├── [data-omt-part="clock-time"]       # 时间数字
│   ├── [data-omt-part="clock-date"]       # 日期与农历
│   └── [data-omt-part="clock-greeting"]   # 问候语
├── [data-omt-part="omnibar"]              # OmniBar 搜索与命令栏
├── [data-omt-part="desktop-grid"]         # Bento 桌面网格
│   └── [data-omt-part="widget-card"]      # 单张小组件卡片（可搭配 data-widget-id）
│       ├── [data-omt-part="widget-header"]
│       └── [data-omt-part="widget-body"]
└── [data-omt-part="dock"]                 # 底部悬浮工具栏
```

### 作用域写法示例

- **全部小组件卡片**：`[data-omt-part="widget-card"] { ... }`
- **仅作用于某一范式**：`html[data-paradigm="material-you-m3"] [data-omt-part="omnibar"] { ... }`
- **仅作用于深色模式**：`html[data-mode="dark"] [data-omt-part="clock-time"] { ... }`

```css
/* 示例：为全部卡片增加更柔和的边框与圆角 */
[data-omt-part="widget-card"] {
  border-radius: var(--omt-radius-card);
  border-color: var(--omt-outline-variant);
}
```

---

## 3. CSS 净化器安全白名单规范

所有自定义 CSS（L1 令牌覆盖、L2 元素规则、L3 Pro CSS）在写入 `<style id="omt-custom-css">` 之前，均会经过 `src/themes/css-sanitizer.ts` 的严格净化与静态诊断：

| 规则维度                    | 允许                                                                                  | 拦截 / 限制                                                                                       |
| :-------------------------- | :------------------------------------------------------------------------------------ | :------------------------------------------------------------------------------------------------ |
| **总体积配额**              | `<= 32,768` 字符（32 KB）                                                             | 超出部分会被截断并在编辑器报错 `size-limit`                                                       |
| **单条声明值长度**          | `<= 256` 字符（L1/L2 单值）                                                           | 超出返回 `null` 并拒绝生效                                                                        |
| **`@` 规则**                | `@media`、`@supports`、`@keyframes`、`@container`                                     | 拦截 `@import`、`@charset`、`@namespace`（含反斜杠转义）                                          |
| **`url()` / `image-set()`** | 本地 SVG 片段 `#id`、Base64 位图 `data:image/(png\|jpeg\|gif\|webp\|avif);base64,...` | 拦截 `http://`、`https://`、`//`、`file:`、`chrome-extension:`、SVG/HTML Data URI                 |
| **高危语法与遗留属性**      | 现代标准 CSS 属性                                                                     | 拦截 `</style` 闭合逃逸、`expression()`、`javascript:`、`vbscript:`、`behavior:`、`-moz-binding:` |
| **花括号配对**              | 平衡的 `{ ... }` 块                                                                   | 多余 `}` 报告 `error`，未闭合 `{` 报告 `warning`                                                  |

---

## 4. 相关文档

- [三大范式与样式工坊](../user/styling-and-css.md) — 面向用户的调色与样式配方手册
- [架构与零信任安全设计原理](../contributors/architecture-and-security.md) — 了解 CSS 净化器与 L1 零白屏注入机制
