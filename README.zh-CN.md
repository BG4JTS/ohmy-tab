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
  <a href="./package.json"><img src="https://img.shields.io/badge/v1.1.2-111113?style=for-the-badge" alt="Version 1.1.2" /></a>
  <a href="https://chromewebstore.google.com/detail/ohmytab/miikiiikflnppfcmegijpijmkefaogfe"><img src="https://img.shields.io/badge/Chrome_Web_Store-%E7%AB%8B%E5%8D%B3%E5%AE%89%E8%A3%85-4285F4?style=for-the-badge&logo=googlechrome&logoColor=white" alt="在 Chrome 应用商店安装" /></a>
  <a href="https://microsoftedge.microsoft.com/addons/detail/ohmytab/loificcpdpeijdiobkndeajbemeegkka"><img src="https://img.shields.io/badge/Edge_Add--ons-%E7%AB%8B%E5%8D%B3%E5%AE%89%E8%A3%85-0078D7?style=for-the-badge&logo=data%3Aimage%2Fsvg%2Bxml%3Bbase64%2CPHN2ZyB4bWxucz0iaHR0cDovL3d3dy53My5vcmcvMjAwMC9zdmciIHZpZXdCb3g9IjAgMCAyNCAyNCI%2BPHBhdGggZmlsbD0iI2ZmZiIgZD0iTTEzLjgxNyAyMS44MzVxLS4xNi4wMDUtLjMxNy4wMDVjLTEuMDczIDAtMi4zNzQtLjYyLTMuNDItMS43NThBNi43NSA2Ljc1IDAgMCAxIDguMyAxNS41YzAtMS40MTguNTE4LTIuNTY1IDEuMjAxLTMuNDA2QzkuNTU4IDE0LjU4IDExLjg2IDE3LjcgMTYuNSAxNy43YzEuNjc4IDAgMi43MTctLjQ1MiAzLjI4LS42OTdjLjIwOC0uMDkuMzUtLjE1My40MzYtLjE1M2MuMTg0IDAgLjI4NC4xLjI4NC4zYzAgLjE4Ny0uMTAxLjMyMS0uNDI2Ljc1MmwtLjA3My4wOThhMTAgMTAgMCAwIDEtNi4xODQgMy44MzVtLTMuMTE1LjA4MUM1Ljc5MiAyMS4yOCAyIDE3LjA4NCAyIDEyYzAtMS4yOC43NC0yLjMyOSAxLjg5Ny0zLjA4QzUuMDU4IDguMTY0IDYuNTg3IDcuNzUgOCA3Ljc1YzIuMjc2IDAgMy42MzUuNzY1IDQuNDI4IDEuNjQ3cS4wNzUuMDg0LjE0NC4xNjlBMi41IDIuNSAwIDAgMCAxMiA5LjVoLS4wMDRhMi41IDIuNSAwIDAgMC0xLjIuMzA5YTUgNSAwIDAgMC0uMjM2LjExN2E2IDYgMCAwIDAtMS41MSAxLjE2OEE2LjM1IDYuMzUgMCAwIDAgNy4zIDE1LjVjMCAyLjEzNy44NTUgMy45NjUgMi4wNDQgNS4yNThjLjQxNC40NS44NzQuODQxIDEuMzU4IDEuMTU5bTMuMTUtOC4zMmMuMjY2LS4yOC42NDgtLjY4NC42NDgtMS41OTZjMC0uODYtLjMzOC0yLjE3MS0xLjMyOC0zLjI3MkMxMi4xNjUgNy42MSAxMC41MjQgNi43NSA4IDYuNzVjLTEuNTg3IDAtMy4zMDguNDYtNC42NDcgMS4zM3EtLjQyMi4yNzQtLjc5LjYwNUExMCAxMCAwIDAgMSAxMiAyYzUuNTIzIDAgMTAgNCAxMCA4LjVjMCAyLjgtMi4yIDQuODUtNSA0Ljg1Yy0yIDAtMy40LS42NS0zLjQtMS4zNWMwLS4xNC4xMS0uMjU0LjI1Mi0uNDA0Ii8%2BPC9zdmc%2B" alt="在 Microsoft Edge 加载项商店安装" /></a>
  <a href="./LICENSE"><img src="https://img.shields.io/badge/GPL--3.0-111113?style=for-the-badge" alt="License GPL-3.0" /></a>
  <img src="https://img.shields.io/badge/Chrome_%26_Edge-MV3-111113?style=for-the-badge" alt="Chrome and Edge MV3" />
  <img src="https://img.shields.io/badge/冷启动-%3C16ms_零白屏-2563eb?style=for-the-badge" alt="冷启动低于 16ms" />
  <img src="https://img.shields.io/badge/遥测追踪-Zero-059669?style=for-the-badge" alt="零遥测追踪" />
</p>

[为什么做 OhMyTab](#为什么做-ohmytab) · [主题与样式工作室](#三套完整设计范式与三层样式工作室) · [壁纸引擎 3.0](#壁纸引擎-30静可赏画动可交互) · [工作台与沙箱](#bento-工作台声明式组件与开放沙箱) · [硬核底线](#写进-ci-的工程底线) · [快速上手](#快速上手)

</div>

---

## 为什么做 OhMyTab？

你每天打开新标签页 **50 次以上**，但市面上几乎所有新标签页扩展都在逼你做糟糕的二选一：

- **臃肿的商业门户** —— 启动拖泥带水、广告与暗箱劫持泛滥、强绑云账号、权限越界、暗藏统计追踪。
- **冰冷的极简空白页** —— 是很快，但也毫无生气，用三天就腻，想折腾却无处下手。

**OhMyTab 拒绝这种妥协。**

> **1. 开箱即用，可用即好用。** `< 16ms` 零白屏首帧直出，克制耐看的默认审美，从第一个标签页就顺手。<br />
> **2. 极强的客制化能力。** 完整的多范式设计系统、三层可视化样式编辑器、原生 `.pkg` WebGL2 动态壁纸、声明式 YAML 小组件与可迁移 Dotfiles JSON。<br />
> **3. 让你打心底想客制化。** 每一种材质、配色与交互都经得起细看，让你调校新标签页像调校一件趁手的乐器，而不是在丑陋的表单里受罪。

---

## 三套完整设计范式与三层样式工作室

大多数扩展把“换个强调色”叫做主题。OhMyTab 内置的是**三套从色彩科学、圆角几何到动效曲线完全自洽的设计范式**，全部基于 `--omt-*` 语义变量驱动，并经过 **36 组（`范式 × 明暗模式 × 种子色`）WCAG AA 对比度自动化校验**。

| 设计范式                       | 色彩基因                                                                                                                                          | 视觉哲学与工艺                                                                                                                                                                                                                                                                             |
| :----------------------------- | :------------------------------------------------------------------------------------------------------------------------------------------------ | :----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| **Zen Bento** _(默认)_         | ![#f4f4f0](https://img.shields.io/badge/Mineral-f4f4f0?style=flat-square) ![#18181b](https://img.shields.io/badge/Ink-18181b?style=flat-square)   | **克制的矿物中性美学。** 锐利 `1px` 边缘高光、`16px` 均衡圆角、`tabular-nums` 等宽数字，浅色与深色模式皆沉静耐看。                                                                                                                                                                         |
| **Material You (M3)** _(旗舰)_ | ![#6750a4](https://img.shields.io/badge/HCT-6750a4?style=flat-square) ![#eaddff](https://img.shields.io/badge/Tonal-eaddff?style=flat-square)     | **原汁原味的 Google Material Design 3。** 基于 `@material/material-color-utilities`（HCT 色彩空间），动态生成完整色调容器层级（`Lowest` → `Highest`）、`28px` 有机圆角、全胶囊 OmniBar、`8% / 12%` M3 状态层与 `Emphasized Decelerate` 动效，支持从本地壁纸自动取色（`QuantizerCelebi`）。 |
| **Terminal Mono**              | ![#09090b](https://img.shields.io/badge/Void-09090b?style=flat-square) ![#22c55e](https://img.shields.io/badge/Phosphor-22c55e?style=flat-square) | **极客等宽网格。** 利落 `4px` 切角、等宽字体节奏、高对比度信息反馈，零冗余装饰。                                                                                                                                                                                                           |

### 渐进式三层视觉自定义引擎

按需深入调校，无需离开新标签页，随时可通过 **安全样式模式（Safe Style Mode）** 一键回退：

- **L1 · 样式实验室（Style Lab）** —— 一键套用风格配方（Style Recipes），直观调节毛玻璃模糊、圆角、透明度与语义 Token。
- **L2 · 点选即改（Click-to-Style Inspector）** —— 基于 `data-omt-part` 部件契约，在桌面上直接点选任意界面元素，实时微调视觉参数与槽位内容。
- **L3 · Pro CSS Studio** —— 面向进阶用户的自定义 CSS 工作室，提供 `--omt-*` 变量与选择器自动补全、属性提示与实时预览。

---

## 壁纸引擎 3.0：静可赏画，动可交互

内置 **7 种壁纸渲染引擎**，搭配本地 L3（IndexedDB / OPFS）离线媒体存储，兼顾表现力与极低资源占用：

- **原生 `.pkg` 2D 场景 WebGL2 渲染器** —— 将 Wallpaper Engine `PKGV` 压缩包流式解压至 OPFS，原生解码 `TEXV/TEXI/TEXB/TEXS` 纹理（PNG/WebP/MP4、S3TC DXT/BC7 与精灵图），支持正交图层、12 种 GLSL 特效、2D 粒子发射器、鼠标视差与 BGM FFT 音频频谱联动；标签页隐藏时自动暂停至 **0% GPU 占用**。
- **本地 Web / 视频动态壁纸包** —— 导入 HTML / WebGL / 视频动态壁纸包，运行在严格的零源 MV3 沙箱（`pack-sandbox.html`）中，支持 `project.json` 参数实时滑块调节与音频联动。
- **明暗模式壁纸联动与 Showcase 赏画模式** —— 浅色与深色模式可分别绑定独立壁纸场景（随系统主题自动切换并可选同步 M3 种子色）；支持长按空格、双击空白处、快捷键或闲置自动进入 **Showcase 沉浸赏画模式**，隐去界面纯粹赏画。
- **程序化画布与在线图源** —— 7 种 DPR 高分屏适配画布（`aurora`、`starfield`、`rain`、`waves`、`constellation`、`mesh-flow`、`matrix`）、每日必应 / Unsplash / Wallhaven / NASA-Wikimedia / Pexels / 自定义 HTTPS 图链与自动轮换（关闭 / 每标签页 / 每小时 / 每日），以及离线 4K 本地图片与循环视频。

---

## Bento 工作台、声明式组件与开放沙箱

- **自适应 Bento 网格与悬浮 Dock** —— Pointer + FLIP 丝滑拖拽重排，基于双轴容器查询（`@container omt-widget`）适配 `2x1` / `2x2` / `4x2` / `4x3` 多种尺寸，支持自定义悬浮 Dock、自定义全局快捷键与一键 **Zen 专注模式**（`Alt+Z`）。
- **OmniBar 2.0 命令搜索栏** —— 秒切自定义搜索引擎、实时检索本地快捷链接、`>` 快捷命令面板，以及 CSP 安全的 `=` 内联计算器。
- **嵌入式声明式组件引擎（9 个核心离线蓝图）** —— 时钟、快捷链接、每日待办、便签、番茄钟、倒计时、年度进度、习惯热力图与可选书签浏览器；全部基于零 `eval` 声明式运行时驱动，支持 7 种数据管线（`static`、`http-json`、`rss-atom`、`ical`、`local-kv`、`browser`、`system`）与内置 YAML/JSON 蓝图编辑器。
- **4+1 外部生态适配器与 Registry v3 商店** —— 一键导入 **Glance**、**Homepage**、**Adaptive Cards**、**RSS/OPML** 订阅及自定义 YAML 蓝图，配套零后端静态在线商店与离线兜底目录。
- **零源 MV3 沙箱与 4 级开发者选项** —— 第三方 `.omtw` / `.js` 组件运行在隔离沙箱（`widget-sandbox.html`）内，经 Valibot 校验的 `omt:*` RPC 桥接通信，按组件严格授权存储与域名，配套 [`@ohmytab/widget-sdk`](./docs/WIDGET-SDK.md)；进阶用户可解锁 4 级安全分级（`disabled` / `strict-local` / `allowlisted` / `experimental`）与全局 Kill Switch。
- **极客友好的 Dotfiles 与按需双语 i18n** —— 领域切片 JSON 导入导出、安全净化的 `omt2:` Base64URL 分享码、工作区预设，以及拆分为 8 个懒加载命名空间的 **简体中文 / English** 双语支持。

---

## 架构一览

```mermaid
flowchart LR
    Boot["public/boot.js<br/>同步 L1 &lt; 16ms"] --> App["NewTabApp<br/>React 19 + Tailwind v4"]
    App --> Store["Zustand 切片 + Valibot<br/>L2 Dotfiles"]
    App --> Theme["主题引擎 + 样式工作室<br/>Zen · M3 HCT · Mono · L1/L2/L3"]
    App --> Wall["壁纸引擎 3.0<br/>7 大壁纸源 + L3 IDB/OPFS"]
    Wall -.-> Pack["pack-sandbox.html<br/>&amp; WebGL2 .pkg 场景"]
    App --> Grid["Bento 网格 + OmniBar 2.0"]
    Grid --> Decl["声明式组件引擎<br/>9 核心蓝图 + 4+1 生态适配"]
    Grid -.-> Sandbox["widget-sandbox.html<br/>omt:* RPC + SDK"]
```

---

## 写进 CI 的工程底线

“轻量、隐私、不白屏”不是宣传口号，而是每次提交必须通过 `pnpm gate` 自动化门禁的硬约束：

| 维度               | 强制门禁标准                                                                                                                                                             |
| :----------------- | :----------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| **零白屏冷启动**   | 同步脚本 `public/boot.js`（原始体积 `<= 1.5 KB`）在 React 挂载前首帧注入主题变量（`< 16ms`）                                                                             |
| **严苛包体预算**   | 冷启动预加载 `<= 125 KB` gzip · 入口 JS `<= 32 KB` gzip · 单分包 `<= 80 KB` gzip · 总代码 `<= 428 KB` gzip · 总产物 `<= 442 KB` gzip（构建期裁剪未用 Phosphor 图标字重） |
| **次级模块懒加载** | M3 色彩引擎、`.pkg` WebGL2 渲染器、三层样式编辑器、YAML 编辑器、壁纸库、调试面板与沙箱宿主**严禁**进入冷启动预加载                                                       |
| **最小权限原则**   | 默认 Manifest **仅申请** `storage` 与 `unlimitedStorage`；`bookmarks`、`topSites`、`favicon` 全部按需授权                                                                |
| **自动化质量质检** | 36 组合 WCAG AA 对比度矩阵 + 静态设计卫生（单组件 `<= 400` 行、零硬编码色值）+ 5 项 i18n 审计 + Playwright 零重叠与 Axe 无障碍检测                                       |

### 性能优化更新：_Swift & Still（轻羽静流）_（`c707295` → `3d94fca`）

本轮以 **Swift & Still（轻羽静流）** 为主题的 4 个连续提交（`4fd61e3` → `3d94fca`）在同步落地 AI 诊断反馈功能的同时，完成了冷启动瘦身、包体预算收紧、运行时帧率/能耗治理与全量 Playwright 门禁恢复绿灯：

| 指标                                   |      优化前 (`c707295`) |                   优化后 (`3d94fca`) | 变化                        |
| :------------------------------------- | ----------------------: | -----------------------------------: | :-------------------------- |
| 冷启动 JS 模块数（`newtab.html`）      |              `12` 个 JS |             **`7` 个 JS**（共 9 项） | `-5`（`-41.7%`）            |
| 冷启动总预加载（`boot.js`+JS+CSS）     |          `128.14 KB` gz |  **`113.16 KB` gz**（门禁 `<= 125`） | `-14.98 KB`（`-11.7%`）     |
| 首屏 CSS（`newtab-*.css`）             | `61.91 KB` / `11.80` gz |          **`51.38 KB` / `10.18` gz** | `-10.53 KB` raw             |
| `DeclarativeWidgetHost` 分包           | `58.51 KB` / `17.21` gz |           **`32.94 KB` / `9.92` gz** | `-43.7%` raw / `-42.4%` gz  |
| 全量 JS Chunk / Phosphor `.es` 碎包    |            `144` / `42` |    **`112` / `0`**（core+secondary） | `-32` Chunk / `-42` 碎包    |
| 总代码体积（JS/CSS/HTML，Chrome Full） |  `434.60 KB` / `435` gz | **`418.46 KB` / `428` gz**（已收紧） | `-16.14 KB`（余 `9.54 KB`） |
| 总产物包体（Chrome Full）              |  `448.88 KB` / `450` gz | **`432.74 KB` / `442` gz**（已收紧） | `-16.14 KB`（余 `9.26 KB`） |
| `mesh-flow` 每帧 `getComputedStyle`    |               `3` 次/帧 |                        **`0` 次/帧** | `-100%`                     |
| 后台隐藏标签页时钟唤醒                 |            `1s` / `15s` |                        **`0` 次/分** | 隐藏态暂停                  |
| 自动化测试（Vitest / Playwright）      |      `43` / `255` · E2E |      **`45` / `270` · `37/37` 通过** | 全量视觉 + 性能门禁绿灯     |

<sub>同步落地项：L1 主题快照去重（单次有效写入）、`data-pipeline.ts` 64 条有界 LRU 缓存 + 作用域隔离 `in-flight` 请求去重 + `local-kv` 内存读缓存、FLIP 拖拽 `DOMRect` 缓存与 `React.memo` 单磁贴隔离，以及新增 `e2e/perf-budget.spec.ts` 冷启动与拖拽长任务断言。</sub>

### 工程体检与加固快照（`5e62278` → `9bf6de6`）

与其等技术债越积越重，不如定期跑一套轻量化、可复现的硬指标快照（`pnpm gate`、`pnpm audit:knip`、`pnpm audit:slop` 与 Vitest v8 覆盖率）。以下是本轮安全加固与去冗余整理（4 个提交：`4f7bda8` → `9bf6de6`）的真实前后对比：

```mermaid
xychart-beta
    title "核心安全与解析模块分支覆盖率 (%) — 加固前后对比"
    x-axis ["host-bridge", "protocol", "desktop-slice", "yaml-codec", "tex-decoder", "lz4", "contrast", "pack-importer"]
    y-axis "分支覆盖率 (%)" 0 --> 100
    bar [27.08, 42.85, 41.79, 47.44, 47.65, 50.00, 48.21, 50.61]
    line [95.83, 95.23, 87.56, 92.33, 81.27, 85.71, 96.42, 73.15]
```

<sub>图例说明：**柱状图** = 加固前（`5e62278`）· **折线** = 加固后（`9bf6de6`）。所有数据均直接取自 Vitest v8 实测报告。</sub>

| 维度                 | 指标                                         |  加固前 (`5e62278`) |       加固后 (`9bf6de6`) | 变化                     |
| :------------------- | :------------------------------------------- | ------------------: | -----------------------: | :----------------------- |
| **门禁与测试**       | `pnpm gate`（9 项全量门禁）                  |                   — |             **PASS (0)** | 总代码 `429.28 / 435 KB` |
|                      | Vitest 测试文件 / 用例数                     |        `43` / `223` |         **`43` / `255`** | `+32` 用例（100% 通过）  |
|                      | 全局覆盖率（行 / 分支）                      | `58.71%` / `46.73%` |  **`65.36%` / `52.20%`** | `+6.65%` / `+5.47%`      |
| **核心安全边界覆盖** | `host-bridge.ts`（行 / 分支）                | `37.28%` / `27.08%` | **`100.00%` / `95.83%`** | `+62.72%` / `+68.75%`    |
|                      | `protocol.ts`（行 / 分支）                   | `68.75%` / `42.85%` | **`100.00%` / `95.23%`** | `+31.25%` / `+52.38%`    |
|                      | `css-sanitizer.ts`（行 / 分支）              | `85.22%` / `79.71%` |  **`90.61%` / `81.16%`** | `+5.39%` / `+1.45%`      |
|                      | `pack-importer.ts`（行 / 分支）              | `58.33%` / `50.61%` |  **`79.03%` / `73.15%`** | `+20.70%` / `+22.54%`    |
|                      | `safe-fetch.ts`（行 / 分支）                 | `91.70%` / `83.46%` |  **`93.17%` / `84.27%`** | `+1.47%` / `+0.81%`      |
| **静态卫生与逃逸**   | `as any` / `@ts-ignore` / 安全红线           |                 `0` |                  **`0`** | 维持零违规基线           |
|                      | `as unknown as` 双重断言                     |                `14` |                  **`0`** | `-100%`                  |
|                      | 高比例弱断言测试文件                         |                 `2` |                  **`0`** | `-100%`                  |
|                      | 自动化文档/命名漂移标记                      |                 `1` |                  **`0`** | `-100%`                  |
| **死代码（`knip`）** | 冗余文件 / 重复导出 / 未声明二进制（`vite`） |    `1` / `11` / `1` |      **`0` / `0` / `0`** | 全部清零                 |
|                      | 未引用导出 / 存在提示的文件数                |        `189` / `82` |         **`122` / `57`** | `-67` 导出（`-35.4%`）   |
|                      | 未使用的运行时依赖                           |                 `0` |                  **`0`** | 零冗余依赖               |

<sub>持续跟进项（如实记录）：保留 `3` 处合理 `biome-ignore`（WebGL2 `gl.useProgram` 与 FLIP 触发依赖）；Knip 中 `lefthook` 为 YAML 钩子误报；剩余 `122` 处未引用导出（多为 Schema 与对外接口）及 `22` 个超 400 行逻辑模块将在后续版本中按模块渐进拆分。</sub>

<details>
<summary><strong>OhMyTab 永远拒绝加入的东西</strong></summary>

- **零遥测、零埋点、零行为上报** —— 你的数据永远留在本地浏览器。
- **零侵入式广告与暗箱劫持** —— 若未来引入用于支持开源维护的搜索引擎返现合作，必将公开透明，且始终提供一键彻底关闭的开关。
- **零强制登录与云端绑架** —— 你的全部配置就是一份干净、可随身带走的 Dotfiles JSON。
- **零运行时 CSS-in-JS 负担** —— 纯 Tailwind CSS v4 原子样式直连 `--omt-*` 语义变量。

</details>

---

## 快速上手

### 从官方商店安装

| 浏览器     | 版本    | 扩展 ID                            | 商店地址                                                                                                            |
| :--------- | :------ | :--------------------------------- | :------------------------------------------------------------------------------------------------------------------ |
| **Chrome** | Full 版 | `miikiiikflnppfcmegijpijmkefaogfe` | [Chrome 应用商店](https://chromewebstore.google.com/detail/ohmytab/miikiiikflnppfcmegijpijmkefaogfe)                |
| **Edge**   | Full 版 | `loificcpdpeijdiobkndeajbemeegkka` | [Microsoft Edge 加载项](https://microsoftedge.microsoft.com/addons/detail/ohmytab/loificcpdpeijdiobkndeajbemeegkka) |

> 本地开发需要 **Node.js `>= 20.0.0`** 与 **`pnpm`**。

```bash
# 1. 安装依赖
pnpm install

# 2. 启动开发模式（Chrome / Edge）
pnpm dev        # Chrome
pnpm dev:edge   # Microsoft Edge

# 3. 构建生产版 MV3 扩展
pnpm build

# 4. 运行全量质量门禁（Lint、类型检查、设计卫生、i18n、Wiki 审计、Registry、单测、构建、包体预算）
pnpm gate
```

### 在 Chrome / Microsoft Edge 中本地加载

1. 执行 `pnpm build`（Edge 可执行 `pnpm build:edge`）。
2. 打开 `chrome://extensions` 或 `edge://extensions`。
3. 开启右上角 **开发者模式**，点击 **加载已解压的扩展程序**，选择 `.output/chrome-mv3`（Edge 为 `.output/edge-mv3`）目录即可。

---

## 技术栈与文档

**技术栈**：[WXT](https://wxt.dev/) (MV3) · React 19 · TypeScript (Strict) · Zustand · Tailwind CSS v4 · `@material/material-color-utilities` · Valibot · `@phosphor-icons/react` · Biome · Vitest · Playwright

- **[文档中心（简体中文）](./docs/zh/README.md)** —— 用户指南、壁纸与样式手册、声明式小组件文档（[English](./docs/README.md)）
- **[贡献指南（CONTRIBUTING）](./CONTRIBUTING.md)** —— 按门槛分级参与（`L0` 网页直提 → `L1` 小组件 → `L2` UI/修复 → `L3` 核心引擎）
- **[LLM Repo Wiki](./docs/wiki/INDEX.md)** —— 子系统架构、运行时契约与自动生成的代码索引
- **[Widget SDK 开发指南](./docs/WIDGET-SDK.md)** —— 开发与打包沙箱小组件
- **[工程与设计宪法](./AGENTS.md)** —— 性能红线、UI 原语规范与质量门禁说明
- **[Prompt 规范库](./prompts/README.md)** —— 版本化的架构、主题与工作流蓝图

---

<div align="center">

基于 **[GNU General Public License v3.0](./LICENSE)** 开源发布。

**OhMyTab** —— _生来顺手，生而由你。_

</div>
