<div align="center">

<img src="../../public/icon/128.png" alt="OhMyTab Logo" width="84" height="84" />

# OhMyTab（纯文字版）

### 生来顺手，生而由你。

**Ready from tab one. Built to be yours.**

开源、零追踪、极致轻量的 Chrome & Edge 新标签页。

<p>
  <a href="../../README.zh-CN.md"><strong>切换到 M3 视觉版 README</strong></a>
  &nbsp;·&nbsp;
  <a href="../../README.md">English</a>
  &nbsp;·&nbsp;
  <a href="https://docs.bg4jts.cn/ohmytab">在线文档 (docs.bg4jts.cn/ohmytab)</a>
</p>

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

OhMyTab 内置**三套从色彩科学、圆角几何到动效曲线完全自洽的设计范式**，全部基于 `--omt-*` 语义变量驱动，并经过 **36 组（`范式 × 明暗模式 × 种子色`）WCAG AA 对比度自动化校验**：

- **Zen Bento（默认）**：克制的矿物中性美学，锐利 `1px` 边缘高光、`16px` 均衡圆角、`tabular-nums` 等宽数字。
- **Material You (M3)（旗舰）**：基于 `@material/material-color-utilities`（HCT 色彩空间），动态生成完整色调容器层级（`Lowest` → `Highest`）、`28px` 有机圆角、全胶囊 OmniBar、`8% / 12%` M3 状态层与 `Emphasized Decelerate` 动效，支持从壁纸自动取色（`QuantizerCelebi`）。
- **Terminal Mono**：极客等宽网格，利落 `4px` 切角、等宽字体节奏、高对比度信息反馈。

### 渐进式三层视觉自定义引擎

按需深入调校，随时可通过 **安全样式模式（Safe Style Mode）** 一键回退：

- **L1 · 样式实验室（Style Lab）** —— 一键套用风格配方，直观调节毛玻璃模糊、圆角、透明度与语义 Token。
- **L2 · 点选即改（Click-to-Style Inspector）** —— 基于 `data-omt-part` 部件契约，在桌面上直接点选任意界面元素实时微调。
- **L3 · Pro CSS Studio** —— 完整自定义 CSS 编辑器，提供 `--omt-*` 变量与选择器自动补全、属性提示与实时预览。

---

## 壁纸引擎 3.0：静可赏画，动可交互

内置 **7 种壁纸渲染引擎**，搭配本地 L3（IndexedDB / OPFS）离线媒体存储：

- **原生 `.pkg` 2D 场景 WebGL2 渲染器** —— 将 Wallpaper Engine `PKGV` 流式解压至 OPFS，解码 `TEXV/TEXI/TEXB/TEXS` 纹理（PNG/WebP/MP4、S3TC DXT/BC7 与精灵图），支持正交图层、12 种 GLSL 特效、2D 粒子、鼠标视差与 BGM FFT 音频联动；隐藏标签页自动暂停至 **0% GPU 占用**。
- **本地 Web / 视频动态壁纸包** —— 运行在零源 MV3 沙箱（`pack-sandbox.html`），支持 `project.json` 参数滑块调节。
- **明暗模式壁纸联动与 Showcase 赏画模式** —— 浅/深色可绑定独立壁纸并可选同步 M3 种子色；长按空格、双击空白处或闲置进入纯净赏画模式。
- **程序化画布与在线图源** —— 7 种 DPR 画布（`aurora / starfield / rain / waves / constellation / mesh-flow / matrix`）、Bing / Unsplash / Wallhaven / NASA / Pexels / 自定义 HTTPS（支持自动轮换）及离线 4K 本地媒体。

---

## Bento 工作台、声明式组件与开放沙箱

- **自适应 Bento 网格与悬浮 Dock** —— Pointer + FLIP 丝滑拖拽，`@container omt-widget` 适配 `2x1 / 2x2 / 4x2 / 4x3`，自定义悬浮 Dock、全局快捷键与一键 **Zen 专注模式（`Alt+Z`）**。
- **OmniBar 2.0** —— 秒切搜索引擎、检索快捷链接、`>` 命令面板、CSP 安全 `=` 内联计算器。
- **嵌入式声明式组件引擎（9 个核心离线蓝图）** —— 时钟、快捷链接、每日待办、便签、番茄钟、倒计时、年度进度、习惯热力图、可选书签；零 `eval` 运行时，支持 7 种数据管线（`static / http-json / rss-atom / ical / local-kv / browser / system`）与内置 YAML/JSON 编辑器。
- **4+1 生态适配器与 Registry v3 商店** —— 一键导入 **Glance / Homepage / Adaptive Cards / RSS-OPML** 及自定义 YAML 蓝图，配套零后端静态在线商店与离线兜底目录。
- **零源 MV3 沙箱与 4 级开发者选项** —— 第三方 `.omtw / .js` 运行在 `widget-sandbox.html`，经 Valibot 校验的 `omt:*` RPC 通信，配套 [`@ohmytab/widget-sdk`](../WIDGET-SDK.md)；支持 4 级安全分级（`disabled / strict-local / allowlisted / experimental`）与全局 Kill Switch。
- **极客 Dotfiles 与按需双语 i18n** —— 领域切片 JSON 导入导出、`omt2:` Base64URL 分享码、工作区预设，以及拆分为 8 个懒加载命名空间的 **简体中文 / English** 双语。

---

## 写进 CI 的工程底线

| 维度               | 强制门禁标准                                                                                                           |
| :----------------- | :--------------------------------------------------------------------------------------------------------------------- |
| **零白屏冷启动**   | 同步脚本 `public/boot.js`（`<= 1.5 KB`）在 React 挂载前首帧注入主题变量（`< 16ms`）                                    |
| **严苛包体预算**   | 冷启动预加载 `<= 125 KB` gz（实测 `113.16 KB`）· 入口 JS `<= 32 KB` gz · 总代码 `<= 428 KB` gz · 总产物 `<= 442 KB` gz |
| **次级模块懒加载** | M3 引擎、`.pkg` WebGL2、样式工作室、YAML 编辑器、壁纸库、调试面板与沙箱宿主**严禁**进入冷启动预加载                    |
| **最小权限原则**   | 默认 Manifest **仅申请** `storage` 与 `unlimitedStorage`；`bookmarks`、`topSites`、`favicon` 全部按需授权              |
| **自动化质量质检** | 36 组合 WCAG AA 对比度 + 静态设计卫生（`<= 400` 行/组件、零硬编码色）+ 5 项 i18n + Playwright 零重叠与 Axe             |

- **拒绝清单**：零遥测、零埋点、零强制登录、零运行时 CSS-in-JS；若未来引入可选搜索返现支持开源，必透明且 100% 可一键关闭。

---

## 快速上手

| 浏览器     | 版本    | 扩展 ID                            | 商店地址                                                                                                                      |
| :--------- | :------ | :--------------------------------- | :---------------------------------------------------------------------------------------------------------------------------- |
| **Chrome** | Full 版 | `miikiiikflnppfcmegijpijmkefaogfe` | [Chrome 应用商店](https://chromewebstore.google.com/detail/ohmytab/miikiiikflnppfcmegijpijmkefaogfe)                          |
| **Edge**   | Full 版 | `loificcpdpeijdiobkndeajbemeegkka` | [Microsoft Edge 加载项](https://microsoftedge.microsoft.com/addons/detail/ohmytab/loificcpdpeijdiobkndeajbemeegkka)（审核中） |

```bash
pnpm install        # 安装依赖（Node >= 20）
pnpm dev            # Chrome 开发模式（Edge: pnpm dev:edge）
pnpm build          # 构建生产版 MV3 扩展（Edge: pnpm build:edge）
pnpm gate           # 运行全量质量门禁
```

本地加载：执行 `pnpm build` 后打开 `chrome://extensions`（或 `edge://extensions`），开启**开发者模式**，点击**加载已解压的扩展程序**，选择 `.output/chrome-mv3`（或 `.output/edge-mv3`）。

---

## 技术栈与文档

**技术栈**：[WXT](https://wxt.dev/) (MV3) · React 19 · TypeScript (Strict) · Zustand · Tailwind CSS v4 · `@material/material-color-utilities` · Valibot · `@phosphor-icons/react` · Biome · Vitest · Playwright

- **[在线文档站点](https://docs.bg4jts.cn/ohmytab)** —— 完整在线使用手册、壁纸与样式指南
- **[M3 视觉版 README](../../README.zh-CN.md)** —— 动态取色 + 实机截图版主页
- **[仓库文档目录](./README.md)** · **[贡献指南](../../CONTRIBUTING.md)** · **[LLM Repo Wiki](../wiki/INDEX.md)** · **[Widget SDK](../WIDGET-SDK.md)** · **[工程宪法](../../AGENTS.md)**
