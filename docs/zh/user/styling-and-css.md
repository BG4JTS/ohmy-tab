---

title: 主题与自定义 CSS 手册
description: 深入了解三套设计范式、渐进三层自定义工作流、高频 --omt-* 语义变量、实用 CSS 配方、安全净化规则与 Safe Style Mode 急救指南。
---

# 主题与自定义 CSS 手册

OhMyTab 的视觉系统完全基于原生 CSS 自定义属性（`--omt-*`）与零运行时开销的语义令牌，既能让新手通过预设一键换肤，也支持重度玩家像配置 dotfiles 一样精细雕琢每个部件。

---

## 1. 三套设计范式与切换

你随时可以在 **Theme Studio**、OmniBar 命令面板（`> zen` / `> m3` / `> terminal`）或快捷键 `Alt+M`（在 Zen Bento 与 M3 之间切换）中切换范式：

| 范式 (`paradigm`)             | 设计风格                 | 圆角与材质                                                                     | 动效节奏              | 适用场景                       |
| :---------------------------- | :----------------------- | :----------------------------------------------------------------------------- | :-------------------- | :----------------------------- |
| **`zen-bento`**（默认）       | 冷静矿物风               | `16px` 卡片圆角、`14px` 毛玻璃模糊、`1px` 精致内高光边缘                       | `180ms`               | 日常耐看、零视觉干扰           |
| **`material-you-m3`**（旗舰） | Google Material Design 3 | `28px` 容器圆角、`9999px` 胶囊控件、`0px` 无模糊纯色调表面（HCT 色彩空间计算） | Emphasized Decelerate | 搭配多彩壁纸、体验完整 M3 色阶 |
| **`terminal-mono`**           | 极客终端等宽风           | `4px` 硬朗直角、`0px` 无模糊、`1px` 线框、默认等宽字体栈                       | `90ms` 干脆反馈       | 开发者、喜欢高对比线框质感     |

### Material You M3 本地壁纸取色

在 **Material You M3** 模式下开启 `autoExtractM3` 后，OhMyTab 会在**浏览器本地**使用 `@material/material-color-utilities`（HCT 色彩空间）从当前壁纸中量化提取种子色，并即时生成浅/深色两套高对比度 tonal surface 色阶（含 `surfaceContainerLowest` 至 `surfaceContainerHighest`、`primaryContainer`、`secondaryContainer`、`tertiaryContainer` 等）。整个过程完全离线计算，无任何图片上传。

---

## 2. 渐进三层自定义工作流

OhMyTab 将样式定制划分为由浅入深的三层，你可以随时停留在自己觉得舒服的层级：

### L1 · 样式实验室（Style Recipes）

内置 **6 套零追踪、自包含的一键样式配方**：

- `vision-glass` — 大圆角高模糊玻璃质感
- `spotlight-bar` — 突出居中搜索栏与大号时钟
- `swiss-sharp` — 瑞士平面风（`2px` 锐利直角、零模糊）
- `soft-clay` — 柔和粘土风（`28px` 圆角、无边框与深邃柔影）
- `cyber-outline` — 主题色描边线框风
- `ghost-minimal` — 极简幽灵风（去边框、超轻字重时钟）

### L2 · 点选即改（`Alt+E`）

按下 `Alt+E` 启动可视化元素选择器，鼠标悬停即可高亮所有遵循公开契约 **`data-omt-part`** 的稳定部件，点击即可在浮层面板中通过滑块与选择器修改样式规则：

> **公开稳定选择器契约（`src/themes/omt-parts.ts`）**：  
> `canvas`、`hero-clock`、`hero-clock-time`、`hero-clock-meta`、`omnibar-wrap`、`omnibar`、`omnibar-engine`、`omnibar-input`、`omnibar-submit`、`omnibar-dropdown`、`desktop-grid`、`widget-slot`、`widget-card`、`widget-header`、`app-tile`、`app-icon`、`app-label`、`dock`、`footer`、`overlay-surface`。

### L3 · Pro CSS Studio（`Alt+Shift+C`）

适合熟悉 CSS 的重度玩家：

- 支持对 `data-omt-part` 与 `--omt-*` 令牌进行**自动补全**。
- 内置实时静态安全诊断（标出行号提示被拦截的规则、未闭合花括号或超限警告）。
- 支持将当前样式独立导出或导入为 **`omt-style1:`** 样式包分享码，方便与朋友交换主题而无需覆盖对方的快捷链接、待办或便签。

---

## 3. 高频 `--omt-*` 语义变量速查表

完整符号与令牌索引可查阅 [`docs/wiki/_generated/symbols.md`](../../wiki/_generated/symbols.md)，以下为最常覆盖的核心变量：

| 分类           | 变量名                                                                                   | 用途                                             |
| :------------- | :--------------------------------------------------------------------------------------- | :----------------------------------------------- |
| **背景与表面** | `--omt-bg`                                                                               | 页面主背景色                                     |
|                | `--omt-surface-lowest` ~ `--omt-surface-highest`                                         | 分层容器表面色（M3 中为 HCT tonal surface）      |
|                | `--omt-surface`                                                                          | 默认卡片/面板表面色                              |
| **文字与强调** | `--omt-on-bg` / `--omt-on-surface`                                                       | 主文本色                                         |
|                | `--omt-on-surface-variant`                                                               | 次要说明文本色                                   |
|                | `--omt-primary` / `--omt-on-primary`                                                     | 主题主色与前景色                                 |
|                | `--omt-primary-container` / `--omt-on-primary-container`                                 | 主色容器背景与前景                               |
|                | `--omt-danger` / `--omt-on-danger`                                                       | 危险/错误提示色                                  |
| **边框与交互** | `--omt-outline` / `--omt-outline-variant`                                                | 描边与分隔线颜色                                 |
|                | `--omt-card-border-width`                                                                | 卡片边框粗细                                     |
|                | `--omt-state-hover` / `--omt-state-press`                                                | 悬停与按下状态层颜色                             |
| **圆角与材质** | `--omt-radius-card` / `--omt-radius-control` / `--omt-radius-pill` / `--omt-radius-dock` | 全局圆角体系                                     |
|                | `--omt-surface-blur`                                                                     | 全局毛玻璃模糊强度（如 `0px`、`14px`、`24px`）   |
|                | `--omt-card-inset-highlight` / `--omt-shadow-card`                                       | 卡片内高光与投影                                 |
| **字体与动效** | `--omt-font-family`                                                                      | 全局字体栈（`sans` / `serif` / `mono` 或自定义） |
|                | `--omt-duration` / `--omt-ease`                                                          | 过渡时长与缓动曲线                               |

---

## 4. 可直接复制粘贴的 CSS 配方

在 **Pro CSS Studio**（`Alt+Shift+C`）或 **Theme Studio → Dotfiles → 自定义 CSS** 中粘贴即可实时生效：

### 配方 1：隐藏页脚或英雄时钟

```css
/* 隐藏底部页脚 */
[data-omt-part="footer"] {
  display: none;
}

/* 如果只想隐藏时钟副标题（日期/星期） */
[data-omt-part="hero-clock-meta"] {
  display: none;
}
```

### 配方 2：强力毛玻璃卡片（类似 Vision Glass）

```css
:root {
  --omt-card-radius: 24px;
  --omt-card-border-width: 1px;
}

[data-omt-part="widget-card"],
[data-omt-part="omnibar"],
[data-omt-part="dock"] {
  backdrop-filter: blur(24px) saturate(145%);
}
```

### 配方 3：极简无边框幽灵风

```css
:root {
  --omt-card-border-width: 0px;
}

[data-omt-part="widget-card"] {
  box-shadow: none;
}
```

### 配方 4：自定义字体栈

```css
:root {
  --omt-font-family: "Inter", "PingFang SC", "Microsoft YaHei", system-ui, sans-serif;
}

[data-omt-part="hero-clock-time"] {
  font-variant-numeric: tabular-nums;
  letter-spacing: -0.04em;
}
```

### 配方 5：加宽搜索栏并提升层次感

```css
[data-omt-part="omnibar-wrap"] {
  max-width: 760px;
}

[data-omt-part="omnibar"] {
  box-shadow: 0 22px 48px -18px rgba(0, 0, 0, 0.48);
}
```

### 配方 6：隐藏桌面应用图标文字（仅保留纯净图标）

```css
[data-omt-part="app-label"] {
  display: none;
}
```

---

## 5. CSS 安全净化规则 & Safe Style Mode 一键急救

### 安全净化限制（`src/themes/css-sanitizer.ts`）

为了确保**零追踪、零外部资源泄露、零 XSS 注入**，所有注入 `<style id="omt-custom-css">` 的自定义 CSS 都会经过严格净化：

- **长度上限**：单份自定义 CSS 最多 **32 KB（32,768 字符）**。
- **拦截的规则**：`@import`、`@charset`、`@namespace`（含反斜杠转义混淆写法）。
- **拦截的危险语法**：`</style>` 闭合逃逸、`expression()`、`behavior:`、`-moz-binding:`。
- **`url()` / `image-set()` 白名单**：
  - 仅允许 **本地 SVG 片段引用**（如 `#mask-id`）以及 **安全的 Base64 位图 Data URI**（`data:image/(png|jpeg|gif|webp|avif);base64,...`）。
  - 拦截所有 `http://`、`https://`、`//`、`file:`、`chrome-extension:`、SVG/HTML Data URI 等外链引用，防止通过 CSS 发起追踪请求。

### 改乱界面后的 Safe Style Mode 一键急救

如果你不小心写了 `display: none` 隐藏了关键按钮、或者背景与文字同色导致看不清界面：

1. 直接按下全局急救快捷键 **`Alt+Shift+0`**。
2. OhMyTab 会立即激活 **Safe Style Mode**——临时屏蔽全部 L1 令牌覆盖、L2 点选样式规则与 L3 自定义 CSS（**不会删除**你写的代码），并恢复干净的默认界面。
3. 界面底部/编辑器内会显示 Safe Style 提示横幅。此时你可以从容打开 **Pro CSS Studio**（`Alt+Shift+C`）修正或清空问题规则，再按一次 **`Alt+Shift+0`** 即可恢复生效。

---

## 延伸阅读

- [5 分钟快速上手](./getting-started.md) — 范式切换与常用快捷键
- [Dotfiles 备份与隐私 FAQ](./dotfiles-and-privacy.md) — 导出 `omt-style1:` 样式包与完整 Dotfiles 备份
