<div align="center">

<img src="./public/icon/128.png" alt="OhMyTab Logo" width="92" height="92" />

# OhMyTab

### 生来顺手，生而由你。

**Ready from tab one. Built to be yours.**

开源、零追踪、极致轻量的 Chrome & Edge 新标签页。<br />
Open-source, privacy-first New Tab for Chrome & Edge — ultra-lightweight, endlessly customizable.

<p>
  <a href="./README.md">English</a>
  &nbsp;·&nbsp;
  <a href="./README.zh-CN.md"><strong>简体中文</strong></a>
</p>

<p>
  <a href="./package.json"><img src="https://img.shields.io/badge/v0.3.0-111113?style=for-the-badge" alt="Version 0.3.0" /></a>
  <a href="./LICENSE"><img src="https://img.shields.io/badge/GPL--3.0-111113?style=for-the-badge" alt="License GPL-3.0" /></a>
  <img src="https://img.shields.io/badge/Chrome_%26_Edge-MV3-111113?style=for-the-badge" alt="Chrome and Edge MV3" />
  <img src="https://img.shields.io/badge/冷启动-%3C16ms_零白屏-2563eb?style=for-the-badge" alt="冷启动低于 16ms" />
  <img src="https://img.shields.io/badge/遥测追踪-Zero-059669?style=for-the-badge" alt="零遥测追踪" />
</p>

[为什么做 OhMyTab](#为什么做-ohmytab) · [多范式主题](#三套完整设计范式不止换个主题色) · [壁纸引擎](#壁纸引擎静可赏画动可交互) · [桌面与沙箱](#bento-工作台与开放沙箱) · [硬核底线](#写进-ci-的工程底线) · [快速上手](#快速上手)

</div>

---

## 为什么做 OhMyTab？

你每天打开新标签页 **50 次以上**，但市面上几乎所有新标签页扩展都在逼你做糟糕的二选一：

- **臃肿的商业门户** —— 启动拖泥带水、广告与暗箱劫持泛滥、强绑云账号、权限越界、暗藏统计追踪。
- **冰冷的极简空白页** —— 是很快，但也毫无生气，用三天就腻，想折腾却无处下手。

**OhMyTab 拒绝这种妥协。**

> **1. 开箱即用，可用即好用。** `< 16ms` 零白屏首帧直出，克制耐看的默认审美，从第一个标签页就顺手。<br />
> **2. 极强的客制化能力。** 完整的多范式设计系统、Wallpaper Engine 风格本地动态壁纸、自适应 Bento 网格、Dotfiles JSON 与自定义 CSS。<br />
> **3. 让你打心底想客制化。** 每一种材质、配色与交互都经得起细看，让你调校新标签页像调校一件趁手的乐器，而不是在丑陋的表单里受罪。

---

## 三套完整设计范式，不止换个主题色

大多数扩展把“换个强调色”叫做主题。OhMyTab 内置的是**三套从色彩科学、圆角几何到动效曲线完全自洽的设计范式**，全部基于 `--omt-*` 语义变量驱动，并经过 **36 组（`范式 × 明暗模式 × 种子色`）WCAG AA 对比度自动化校验**。

| 设计范式                       | 色彩基因                                                                                                                                          | 视觉哲学与工艺                                                                                                                                                                                                                                                                             |
| :----------------------------- | :------------------------------------------------------------------------------------------------------------------------------------------------ | :----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| **Zen Bento** _(默认)_         | ![#f4f4f0](https://img.shields.io/badge/Mineral-f4f4f0?style=flat-square) ![#18181b](https://img.shields.io/badge/Ink-18181b?style=flat-square)   | **克制的矿物中性美学。** 锐利 `1px` 边缘高光、`16px` 均衡圆角、`tabular-nums` 等宽数字，浅色与深色模式皆沉静耐看。                                                                                                                                                                         |
| **Material You (M3)** _(旗舰)_ | ![#6750a4](https://img.shields.io/badge/HCT-6750a4?style=flat-square) ![#eaddff](https://img.shields.io/badge/Tonal-eaddff?style=flat-square)     | **原汁原味的 Google Material Design 3。** 基于 `@material/material-color-utilities`（HCT 色彩空间），动态生成完整色调容器层级（`Lowest` → `Highest`）、`28px` 有机圆角、全胶囊 OmniBar、`8% / 12%` M3 状态层与 `Emphasized Decelerate` 动效，支持从本地壁纸自动取色（`QuantizerCelebi`）。 |
| **Terminal Mono**              | ![#09090b](https://img.shields.io/badge/Void-09090b?style=flat-square) ![#22c55e](https://img.shields.io/badge/Phosphor-22c55e?style=flat-square) | **极客等宽网格。** 利落 `4px` 切角、等宽字体节奏、高对比度信息反馈，零冗余装饰。                                                                                                                                                                                                           |

---

## 壁纸引擎：静可赏画，动可交互

内置 **7 种壁纸渲染引擎**，搭配本地 L3（IndexedDB / OPFS）离线媒体存储，兼顾表现力与极低资源占用：

- **本地动态壁纸包 _(兼容 Wallpaper Engine 风格)_** —— 导入本地 HTML / WebGL / 视频动态壁纸包，运行在严格的零源 MV3 沙箱（`pack-sandbox.html`）中，支持 `project.json` 参数实时调节与 BGM 音频频谱（FFT）联动。
- **程序化动态画布** —— DPR 高分屏适配的原生 Canvas 动态背景：`aurora`、`starfield`、`rain`、`waves`、`constellation`、`mesh-flow`、`matrix`。
- **在线精选图源与自动轮换** —— 接入每日必应（Bing）、Unsplash、Wallhaven、NASA / Wikimedia、Pexels 及自定义 HTTPS 图链，支持按标签页 / 每小时 / 每日自动切换。
- **离线 4K 本地媒体** —— 本地存储超清图片与循环视频，支持模糊度、暗化遮罩与一键 M3 取色联动。

---

## Bento 工作台与开放沙箱

- **自适应 Bento 桌面网格** —— Pointer + FLIP 丝滑拖拽重排，基于双轴容器查询（`@container omt-widget`）适配 `2x1` / `2x2` / `4x2` / `4x3` 多种尺寸，支持一键 **Zen 专注模式**（`Alt+Z`）。
- **OmniBar 2.0 命令搜索栏** —— 秒切自定义搜索引擎、实时检索本地快捷链接、`>` 快捷命令面板，以及 CSP 安全的 `=` 内联计算器。
- **8 个按需懒加载内置组件** —— 时钟与世界时钟、QuickLinks 2.0（分组、拖拽排序、可选图标与书签导入）、Scratchpad 2.0（多便签与可交互 Markdown 清单）、每日待办、番茄钟、倒计时、可选 Open-Meteo 天气、可选书签浏览器。
- **零源 MV3 组件沙箱与 SDK** —— 第三方及商店组件运行在隔离沙箱（`widget-sandbox.html`）内，通过 Valibot 校验的 `omt:*` RPC 桥接通信，按组件严格隔离存储与域名权限，配套 [`@ohmytab/widget-sdk`](./docs/WIDGET-SDK.md)。
- **极客友好的 Dotfiles** —— 单一真相源 JSON 导入导出、紧凑 `omt2:` Base64URL 分享码、工作区预设、自定义 CSS，以及完整的 **简体中文 / English** 双语支持。

---

## 架构一览

```mermaid
flowchart LR
    Boot["public/boot.js<br/>同步 L1 &lt; 16ms"] --> App["NewTabApp<br/>React 19 + Tailwind v4"]
    App --> Store["Zustand 状态 + Valibot<br/>L2 Dotfiles"]
    App --> Theme["多范式主题引擎<br/>Zen · M3 HCT · Mono"]
    App --> Wall["壁纸引擎<br/>7 大壁纸源 + L3 IDB/OPFS"]
    Wall -.-> Pack["pack-sandbox.html<br/>零源 MV3 沙箱"]
    App --> Grid["Bento 网格 + OmniBar 2.0"]
    Grid --> Builtin["8 个懒加载内置组件"]
    Grid -.-> Sandbox["widget-sandbox.html<br/>omt:* RPC + SDK"]
```

---

## 写进 CI 的工程底线

“轻量、隐私、不白屏”不是宣传口号，而是每次提交必须通过 `pnpm gate` 自动化门禁的硬约束：

| 维度               | 强制门禁标准                                                                                                          |
| :----------------- | :-------------------------------------------------------------------------------------------------------------------- |
| **零白屏冷启动**   | 同步脚本 `public/boot.js`（原始体积 `<= 1.5 KB`）在 React 挂载前首帧注入主题变量（`< 16ms`）                          |
| **严苛包体预算**   | 入口 JS `<= 32 KB` gzip · 总代码 `<= 300 KB` gzip · 总产物 `<= 315 KB` gzip（构建期自动裁剪未用 Phosphor 图标字重）   |
| **次级模块懒加载** | M3 色彩引擎、壁纸库、调试面板与沙箱宿主**严禁**进入冷启动预加载列表                                                   |
| **最小权限原则**   | 默认 Manifest **仅申请** `storage` 与 `unlimitedStorage`；`bookmarks`、`topSites`、`favicon` 全部按需授权             |
| **自动化视觉质检** | 36 组合 WCAG AA 对比度矩阵 + 静态设计卫生审计（单组件 `<= 400` 行、零硬编码色值）+ Playwright 零重叠与 Axe 无障碍检测 |

<details>
<summary><strong>OhMyTab 永远拒绝加入的东西</strong></summary>

- **零遥测、零埋点、零行为上报** —— 你的数据永远留在本地浏览器。
- **零侵入式广告与暗箱劫持** —— 若未来引入用于支持开源维护的搜索引擎返现合作，必将公开透明，且始终提供一键彻底关闭的开关。
- **零强制登录与云端绑架** —— 你的全部配置就是一份干净、可随身带走的 Dotfiles JSON。
- **零运行时 CSS-in-JS 负担** —— 纯 Tailwind CSS v4 原子样式直连 `--omt-*` 语义变量。

</details>

---

## 快速上手

> 环境要求：**Node.js `>= 20.0.0`** 与 **`pnpm`**。

```bash
# 1. 安装依赖
pnpm install

# 2. 启动开发模式（Chrome / Edge）
pnpm dev        # Chrome
pnpm dev:edge   # Microsoft Edge

# 3. 构建生产版 MV3 扩展
pnpm build

# 4. 运行全量质量门禁（Lint、类型检查、设计卫生、Wiki 审计、Registry、单测、构建、包体预算）
pnpm gate
```

### 在 Chrome / Microsoft Edge 中本地加载

1. 执行 `pnpm build`（Edge 可执行 `pnpm build:edge`）。
2. 打开 `chrome://extensions` 或 `edge://extensions`。
3. 开启右上角 **开发者模式**，点击 **加载已解压的扩展程序**，选择 `.output/chrome-mv3` 目录即可。

---

## 技术栈与文档

**技术栈**：[WXT](https://wxt.dev/) (MV3) · React 19 · TypeScript (Strict) · Zustand · Tailwind CSS v4 · `@material/material-color-utilities` · Valibot · `@phosphor-icons/react` · Biome · Vitest · Playwright

- **[LLM Repo Wiki](./docs/wiki/INDEX.md)** —— 子系统架构、运行时契约与自动生成的代码索引
- **[Widget SDK 开发指南](./docs/WIDGET-SDK.md)** —— 开发与打包沙箱小组件
- **[工程与设计宪法](./AGENTS.md)** —— 性能红线、UI 原语规范与质量门禁说明
- **[Prompt 规范库](./prompts/README.md)** —— 版本化的架构、主题与工作流蓝图

---

<div align="center">

基于 **[GNU General Public License v3.0](./LICENSE)** 开源发布。

**OhMyTab** —— _生来顺手，生而由你。_

</div>
