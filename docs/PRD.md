# OhMyTab — 产品需求文档 (PRD v0.2)

> **项目愿景**：打造一款 **GPL-3.0 开源、零遥测、毫秒级瞬开** 的现代浏览器新标签页扩展。默认呈现克制优雅的 `Zen Bento` 现代美学，内置 **Google Material Design 3 (Material You)** 完整设计语言级定制主题作为标志性亮点，并提供 `Oh My Zsh` 式的 Dotfiles 客制化能力。

## 1. 核心定位与红线指标

1. **目标平台**：
   - **P0（当前阶段）**：Google Chrome & Microsoft Edge（基于 Chromium Manifest V3）。
   - **P2（远期规划）**：Mozilla Firefox（底层通过 `wxt/browser` 解耦保留跨端能力，暂不纳入首阶段交付）。
2. **性能与资源红线**：
   - **零白屏闪烁（Zero-FOUC）**：通过 `<head>` 同步 L1 快照脚本在首帧（`< 16ms`）注入主题 CSS 变量，彻底消灭异步存储导致的白屏。
   - **包体与内存预算**：首屏核心 JS Gzipped 包体严格受门禁脚本监控（`< 80KB`，含 React 19 运行时）；单标签页静默内存控制在 `~25MB` 以内；重型设置面板（如主题工坊、导入导出面板）采用 `React.lazy` 按需加载。
   - **零后台轮询**：无常驻后台定时轮询任务，时钟等高频状态严格限制在独立叶子组件内部更新。
3. **开源与隐私红线**：
   - 协议：**GNU GPL v3.0**。
   - 零广告、零联盟返利链接（No Affiliate Links）、零遥测统计代码。
   - **最小权限原则**：默认仅声明 `storage` 与 `unlimitedStorage`；严禁默认申请 `<all_urls>`、`tabs`、`history`、`bookmarks` 等敏感权限。

## 2. 标志性亮点：多范式完整主题引擎 (Multi-Paradigm Theme Engine)

OhMyTab 的主题系统并非简单的“换肤/换色”，而是**设计语言范式（Paradigm）级别的完整切换**，涵盖色彩空间、表面层级、几何圆角、边框质感与动效物理曲线：

### 2.1 默认范式：`Zen Bento`（非 M3，开箱默认）

- **定位**：克制、通透、低视觉干扰的现代效率美学。
- **特征**：矿石中性色系、微透毛玻璃表面（支持 `prefers-reduced-transparency` 纯色降级）、`1px` 细腻边线、`16px` 均衡圆角与精准等宽数字时钟。

### 2.2 旗舰定制范式：`Material You (Google M3 Expressive)`

- **定位**：非默认、用户可一键开启并深度定制的核心视觉亮点。
- **色彩引擎**：基于 Google 官方 `@material/material-color-utilities`（HCT 色彩空间），支持从任意种子色（或壁纸主色）实时推演完整的 M3 动态调色板（含 `TonalSpot`、`Vibrant`、`Expressive`、`Monochrome` 四种变体及 Light/Dark 双模式）。
- **色调表面高度（Tonal Elevation）**：关闭毛玻璃模糊，严格遵循 M3 规范采用 `surfaceContainerLowest` 至 `surfaceContainerHighest` 五级色调表面区分层级。
- **有机几何与状态层**：采用 M3 标志性 `28px` 大容器圆角、全胶囊（Full Pill）搜索栏与操作按钮、标准 `8% / 12%` 状态交互层（State Layer）与 `Emphasized Decelerate` 物理缓动曲线。

## 3. MVP (v0.1) 核心功能模块

1. **L1/L2/L3 三级存储底座**：`localStorage`（L1 零闪烁主题快照）+ `browser.storage.local`（L2 结构化配置）+ `IndexedDB`（L3 本地媒体预留）。
2. **OmniBar 多源搜索**：支持关键词前缀秒切搜索引擎（如 `g ` Google、`b ` Bing、`gh ` GitHub、`ddg ` DuckDuckGo）与自定义搜索模板。
3. **Bento 核心微组件**：
   - **时钟与日期 (`ClockWidget`)**：独立叶子节点每秒刷新、`tabular-nums` 等宽防抖动排版、24h/12h 与秒针开关。
   - **快捷导航 (`QuickLinksWidget`)**：干净无推广的自定义快捷入口，支持添加/删除与键盘直达。
   - **灵感速记 (`ScratchpadWidget`)**：本地即时自动保存的轻量便签。
4. **Theme Studio（主题工坊懒加载抽屉）**：
   - 一键切换 `Zen Bento` 与 `Material You (M3)` 设计范式；
   - M3 种子色拾取器、变体风格（TonalSpot / Vibrant / Expressive / Monochrome）切换、亮/暗/跟随系统模式切换；
   - **Dotfiles JSON 导入导出**（经 Valibot Schema 严格校验与防 XSS URL 清洗）与 **Custom CSS** 实时注入。
