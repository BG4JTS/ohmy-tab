# OhMyTab v0.2.3 — 阶段性架构重构与视觉质量门禁计划

> **阶段定位**：预发布（Pre-release / Dev）阶段的结构性视觉与架构收敛版本。
> **核心目标**：彻底根治 v0.2 中的「元素割裂」「物理重叠与挤压」「动效生硬」以及「门禁漏检」四大问题，并建立 **Prompt-as-Code（提示词即契约）** 与 **真实浏览器渲染门禁**，同时利用预发布窗口彻底清理双轨历史数据模型（**不保留旧版 Dotfiles JSON 兼容包袱**）。

---

## 1. 现状诊断与问题台账 (Problem Ledger)

当前 `pnpm gate`（Biome + TypeScript + Vitest JSDOM + WXT Build + Bundle/Manifest Audit）虽然 100% 绿灯，但实际渲染界面仍存在以下 10 项结构性缺陷：

| 编号       | 类别       | 具体问题与代码锚点                                                                                                                                                                                                                         | 根因                                                          |
| :--------- | :--------- | :----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | :------------------------------------------------------------ |
| `ISSUE-01` | 视觉割裂   | `ThemeStudioDrawer.tsx`（1251 行）、`WidgetGalleryModal.tsx`（948 行）与 7 个 Widget 大量散落手写内联 `style`，多处按钮缺少 hover/active/focus 态                                                                                          | 缺少 `src/ui/` 统一基础控件原语层                             |
| `ISSUE-02` | 视觉割裂   | 多处硬编码错误色（`#ef4444` / `#f87171`）和高饱和渐变（`DesktopGrid.tsx`、`TileContextMenu.tsx`、`BgmPlayer.tsx`、`QuickLinksWidget.tsx`）                                                                                                 | 缺少 `--omt-danger` 等语义色阶与静态规范拦截                  |
| `ISSUE-03` | 范式冲突   | `AppIconTile`（iOS 渐变圆角方块）、`omt-card`（毛玻璃/无条件白线内高光）、`.omt-floating-dock`（写死 `9999px` 大圆胶囊）与默认彩色壁纸 `aurora-mist` 在同一画布混搭，切到 M3 或 Terminal Mono 时视觉打架                                   | 缺少范式级表面/几何/壁纸融合契约；M3 未确立主视觉地位         |
| `ISSUE-04` | 物理挤压   | `omt-desktop-grid` 行高锁死 `112px–120px`，`WidgetShell` 固定吃掉 `72px`（padding + gap），导致默认 `2x1` 的 `WeatherWidget` 仅剩 `48px` 硬塞三段布局；`ScratchpadWidget` 在 `2x2` 下双滚动条套娃；`QuickLinksWidget` 窄宽 Header 折行挤爆 | Widget 未基于容器宽高（`container-type: size`）做分级密度适配 |
| `ISSUE-05` | 层叠穿透   | `BgmPlayer` 弹窗挂在 `opacity: 0.72` + `backdrop-filter` 的 `.omt-floating-dock` 内，出现半透明闪烁与毛玻璃失效；`OmniBarWidget` 引擎菜单被锁在 `backdrop-filter` 层叠上下文内，易被后方 `transform` 卡片遮挡                              | 浮层未走 `Portal` 且缺少全局唯一 Z-Index 阶梯                 |
| `ISSUE-06` | 编辑态碰撞 | `DesktopGrid` 编辑态删除按钮（`-top-2 -left-2`）与尺寸徽章（`-top-2 -right-2`）各探出 `8px`，而网格间距仅 `14px–16px`，相邻卡片角标直接顶撞重叠                                                                                            | 控制角标越界溢出 tile 安全边界                                |
| `ISSUE-07` | 多实例冲突 | 支持添加多个同类 Widget，但 `TodoWidget`、`ScratchpadWidget`、`PomodoroWidget` 等写死静态 DOM `id="omt-..."`                                                                                                                               | 未使用 React `useId()` 隔离实例                               |
| `ISSUE-08` | 动效粗糙   | 所有 Drawer / Modal / Popover / 右键菜单均为零动画瞬移；拖拽使用原生 HTML5 DnD 鬼影且松手后 `dense` 瞬移；编辑态同频同步抖动；Zen Mode 切换时钟一帧跳变；`LiveCanvasBackdrop` 未适配 `devicePixelRatio`；多处滥用 `transition-all`         | 缺少统一 Motion 架构与硬件合成规范                            |
| `ISSUE-09` | 双轨债务   | `layout.widgets` 与 `layout.desktopItems` 并存，`quickLinks` 与桌面 `app` 图标数据割裂，OmniBar 搜索未消费桌面应用列表                                                                                                                     | v0.1 → v0.2 半迁移残留                                        |
| `ISSUE-10` | 门禁盲区   | 现有 5 道门禁全为静态或 JSDOM 逻辑检查，无真实排版引擎、无碰撞检测、无真实对比度数学校验、无视觉回归截图                                                                                                                                   | 缺少 Gate 6–9 视觉与布局质量门禁                              |

---

## 2. v0.2.3 目标架构蓝图

**架构策略**：保留已验证高效的底层骨架（WXT MV3、L1 `boot.js` Zero-FOUC + L2 `browser.storage.local` + L3 `IndexedDB`、Zustand 原子订阅、M3 HCT 懒加载、最小权限边界），**集中重构 UI 表现层、浮层 Portal 层、响应式布局层、Motion 动效层，并彻底清理旧版双轨 Schema**。

```mermaid
flowchart TB
    subgraph Governance["Prompt-as-Code 治理层 (prompts/ & AGENTS.md)"]
        P1["design.ui-primitives-and-motion"]
        P2["design.layout-and-responsive-grid"]
        P3["design.theme-m3-specification v1.1"]
        P4["workflows.ui-visual-quality-gate"]
    end

    subgraph UIArch["UI 表现与布局重构层 (src/)"]
        U1["src/ui/ 原语层<br/>Surface · Button · Input · SegmentedControl · PortalOverlay"]
        U2["全局 Overlay & Z-Index 阶梯<br/>backdrop(-10) < canvas(0) < dock(20) < omnibar(30) < popover(40) < modal(50)"]
        U3["Adaptive Widgets (container-type: size)<br/>2x1 Compact · 2x2 Square · 4x2 Wide · 4x3 Tall"]
        U4["Unified Motion System<br/>@starting-style · Pointer+FLIP DnD · DPR Canvas"]
        U5["Single-Source Dotfiles Schema (Dev 断代升级)<br/>移除 layout.widgets 双轨与旧版 JSON 兼容层"]
    end

    subgraph Gates["9 层质量门禁体系"]
        G1["Gate 1–5 (既有)<br/>Biome · TS · Vitest · Build · Budget/Manifest"]
        G2["Gate 6–7 (本地快速 <1s)<br/>Design Hygiene 静态检查 · 36 组 WCAG AA 对比度矩阵"]
        G3["Gate 8–9 (Chromium 真实渲染)<br/>零重叠/零挤压/Hit-Test · 视觉回归截图 · Axe A11y"]
    end

    Governance --> UIArch --> Gates
```

### 核心架构决策（已锁定）

1. **M3 作为主视觉原则（Paradigm Cohesion）**：
   - `zen-bento` 维持开箱默认（遵循 `AGENTS.md`），但在切换到 `material-you-m3` 旗舰范式时，**M3 HCT Tonal Surface（五级色调表面阶梯）为绝对主视觉**，壁纸自动退居低干扰氛围层或切为纯 HCT 色调底，绝不被高饱和壁纸盖住；`terminal-mono` 下默认隐藏彩色渐变壁纸，仅呈现低对比度网格或纯色底。
   - `.omt-floating-dock`、`AppIconTile`、卡片内高光、边框与圆角全部受当前范式 Token 驱动，彻底消除三拼盘割裂感。
2. **Dev 阶段不兼容旧版 Dotfiles JSON**：
   - 本项目处于开发阶段尚未正式发布，v0.2.3 直接升级为干净的单一事实来源 Schema：移除 `layout.widgets` 历史兼容字段与冗余迁移代码，统一以 `layout.desktopItems` 驱动桌面与 OmniBar 快捷检索。
3. **包体与冷启动红线不放松**：
   - 保持 `boot.js <= 1.5 KB` raw、冷启动 `entry JS <= 35 KB` gzip、总包体 `<= 215 KB` gzip；动效优先使用 Chromium 原生 `@starting-style` + `transition-behavior: allow-discrete` 与轻量 Pointer FLIP（严禁引入 Framer Motion 等重型动画库）。

---

## 3. 提示词管理与阶段绑定矩阵 (Prompt-to-Phase Governance)

为确保后续每个阶段由人类或 AI Agent 执行时都严格遵循同一套工程与设计契约，每个阶段开工前**必须先阅读对应提示词文件**，完工后**必须通过对应门禁命令**：

| 执行阶段                           | 必读提示词 ID                                                         | 对应提示词文件                                                                                                                                                                              | 目标门禁指令                    |
| :--------------------------------- | :-------------------------------------------------------------------- | :------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ | :------------------------------ |
| **全局必读**                       | `system.architecture-guardrails`                                      | [`prompts/system/architecture-guardrails.md`](../prompts/system/architecture-guardrails.md)                                                                                                 | `pnpm gate`                     |
| **Phase 1：门禁先行**              | `workflows.ui-visual-quality-gate`                                    | [`prompts/workflows/ui-visual-quality-gate.md`](../prompts/workflows/ui-visual-quality-gate.md)                                                                                             | `pnpm gate && pnpm gate:visual` |
| **Phase 2：UI 原语与 Portal 浮层** | `design.ui-primitives-and-motion`<br/>`design.theme-m3-specification` | [`prompts/design/ui-primitives-and-motion.md`](../prompts/design/ui-primitives-and-motion.md)<br/>[`prompts/design/theme-m3-specification.md`](../prompts/design/theme-m3-specification.md) | `pnpm gate`                     |
| **Phase 3：视觉统一与自适应网格**  | `design.layout-and-responsive-grid`<br/>`workflows.create-widget`     | [`prompts/design/layout-and-responsive-grid.md`](../prompts/design/layout-and-responsive-grid.md)<br/>[`prompts/workflows/create-widget.md`](../prompts/workflows/create-widget.md)         | `pnpm gate && pnpm gate:visual` |
| **Phase 4：动效升级与视觉基线**    | `design.ui-primitives-and-motion`<br/>`workflows.pr-quality-gate`     | [`prompts/design/ui-primitives-and-motion.md`](../prompts/design/ui-primitives-and-motion.md)<br/>[`prompts/workflows/pr-quality-gate.md`](../prompts/workflows/pr-quality-gate.md)         | `pnpm gate && pnpm gate:visual` |

---

## 4. 四阶段实施清单 (Phased Execution Backlog)

### Phase 1 — 先立门禁（把视觉缺陷变成可复现的红灯用例）

> 状态：待启动（等待本提示词治理部署完成后单独开启）

- **`V023-P1-01` Gate 6（Design Hygiene 静态门禁）**：新增 `scripts/design-hygiene-gate.mjs` 并接入 `pnpm gate`，静态扫描并阻断：组件/Widget 内硬编码 hex/rgb 颜色、`transition-all`、Widget 静态 `id="omt-..."`、非语义 `z-[...]` 魔数、以及单组件文件行数超标告警（阈值 `400` 行）。
- **`V023-P1-02` Gate 7（36 组 WCAG AA 对比度矩阵）**：在 `tests/themes.test.ts` 中加入数学相对亮度计算断言，遍历 `3 范式 × 2 明暗 × 6 种子色`（36 组），强制所有核心前景/背景 Token 对满足 WCAG AA（正文 `>= 4.5:1`，大字/边框 `>= 3.0:1`）。
- **`V023-P1-03` Gate 8（Playwright 真实 Chromium 几何审计）**：新增 `pnpm gate:visual` 脚本与 `e2e/layout-audit.spec.ts`，在 `1440×900` / `1024×768` / `640×800` × 3 范式 × 默认/编辑/浮层态下执行：
  - 零碰撞断言（tile 间、角标间、Dock 与主内容区无非预期 `BoundingBox` 相交）；
  - 零挤压/零溢出断言（每个 Widget `body` 可见高度 ≥ 最小可用值、`scrollWidth <= clientWidth`、Popover 完整在视口内）；
  - Hit-Test 穿透断言（打开 OmniBar 引擎下拉、BGM 面板、右键菜单后，`document.elementFromPoint` 必须命中浮层自身）。
- **`V023-P1-04` CI 集成**：更新 `.github/workflows/ci.yml`，增加 Playwright 几何审计与视觉回归任务。

### Phase 2 — UI 原语库、Portal 浮层层与巨石组件拆分

- **`V023-P2-01` 语义 Token 扩充**：在 `src/themes/types.ts`、`presets.ts`、`m3-engine.ts` 与 `globals.css` 补齐 `--omt-danger`、`--omt-on-danger`、`--omt-card-inset-highlight`、`--omt-radius-dock`、`--omt-radius-app-icon` 等令牌。
- **`V023-P2-02` `src/ui/` 原语层落地**：沉淀 `Surface`、`Button`、`IconButton`、`Input`、`SegmentedControl`、`Badge`、`PortalOverlay`、`Dialog`、`Drawer`、`ContextMenu`，统一 hover / active / `focus-visible` 状态层。
- **`V023-P2-03` 浮层全面 Portal 化**：将 `BgmPlayer` 设置面板、`OmniBarWidget` 引擎菜单与建议下拉、`TileContextMenu`、`ThemeStudioDrawer`、`WidgetGalleryModal`、`ShortcutsModal` 全部迁移至 `PortalOverlay` + 全局 Z-Index 阶梯 + 视口防溢出定位，根治闪烁与遮挡。
- **`V023-P2-04` 巨石组件模块化拆分**：拆分 `ThemeStudioDrawer.tsx`（按 Appearance / Wallpaper / Layout / Dotfiles 4 个子面板）和 `WidgetGalleryModal.tsx`（按 WidgetStore / AppStore / CustomAppCreator 3 个子模块），单文件严格控制在 400 行以内。
- **`V023-P2-05` Schema 断代瘦身（不兼容旧版 JSON）**：清理 `layout.widgets` 双轨模型与旧版迁移兼容代码，升级 Dotfiles Schema 至单一事实来源（`desktopItems` 统一驱动桌面与 OmniBar 快捷检索）。

### Phase 3 — 范式视觉统一与响应式 Widget 密度重构

- **`V023-P3-01` 范式视觉一体性改造**：
  - M3 激活时以 HCT Tonal Surface 为绝对主视觉，自动协调/收敛彩色壁纸干扰，关闭毛玻璃与白色内高光；
  - `Terminal Mono` 自动切换纯色/极淡网格底与 `3px–4px` 硬朗几何（包含 Dock、AppIcon、按钮与弹窗）；
  - `AppIconTile` 接入范式几何与色调体系，消除与 Widget 卡片的割裂感。
- **`V023-P3-02` 容器查询双轴自适应（`container-type: size`）**：升级 `.omt-widget-slot` 与 `WidgetShell`，支持根据宽+高自动切换 `compact (2x1)` / `square (2x2)` / `wide (4x2)` / `tall (4x3)` 四档布局密度与内边距。
- **`V023-P3-03` 7 个 Widget 逐一重构**：
  - `WeatherWidget` 在 `2x1` 下改为紧凑单行横排，城市输入收纳至点击触发浮层；
  - `ScratchpadWidget` 消除 `WidgetShell` + `textarea` 双滚动条；
  - `QuickLinksWidget` / `PomodoroWidget` / `CountdownWidget` / `TodoWidget` / `BookmarksWidget` 全部在 `2x2` 窄宽下精简 Header 动作区并消费 `src/ui/` 原语。
- **`V023-P3-04` 多实例安全**：所有 Widget 全面替换静态 `id="omt-..."` 为 React `useId()`。
- **`V023-P3-05` 编辑态角标安全区重构**：将删除/缩放控制内收至 tile 内部安全角或顶部悬浮胶囊栏，彻底消除相邻卡片角标碰撞。

### Phase 4 — 统一 Motion 系统与视觉回归固化

- **`V023-P4-01` 零包体开销浮层与模式过渡**：基于 Chromium 原生 `@starting-style` + `transition-behavior: allow-discrete` 为 Drawer 滑入、Dialog 缩放淡入、Popover 锚点展开与 Zen Mode 呼吸过渡补齐入场/退场动效，清除所有 `transition-all`。
- **`V023-P4-02` Pointer + FLIP 拖拽重排**：替换原生 HTML5 DnD 鬼影与瞬移，升级编辑态动效为克制的错峰微交互或选中态边框反馈。
- **`V023-P4-03` 高分屏 Canvas 修复**：为 `LiveCanvasBackdrop` 增加 `window.devicePixelRatio` 缩放适配。
- **`V023-P4-04` Gate 9 视觉回归与无障碍基线**：固化 3 范式 × 明/暗的 Playwright 截图基线（`toHaveScreenshot`）并接入 `@axe-core/playwright` 扫描与 `prefers-reduced-motion` 校验。

---

## 5. v0.2.3 里程碑验收标准 (Exit Criteria)

只有同时满足以下 6 项量化指标，v0.2.3 才算验收完成：

1. **Gate 1–7 全绿**：`pnpm gate` 在本地 < 10 秒内 0 错误通过（含静态规范检查与 36 组 WCAG AA 对比度矩阵）。
2. **Gate 8 零重叠/零挤压/零穿透**：`pnpm gate:visual` 在 3 个视口 × 3 套范式 × 默认/编辑/浮层态下几何断言 100% 通过。
3. **Gate 9 视觉与无障碍零违规**：Axe-core 扫描 0 Critical/Serious 违规，6 套主题视觉回归基线建立并通过。
4. **零双轨历史包袱**：代码中不再存在 `layout.widgets` 残留与旧版 Dotfiles 兼容补丁，所有 Widget 均支持无冲突多实例。
5. **M3 主视觉达标**：切换到 `material-you-m3` 后，HCT Tonal Surface 阶梯清晰可读，无杂乱壁纸/毛玻璃白线干扰，Dock/图标/卡片/浮层几何语言 100% 统一。
6. **包体与冷启动红线守恒**：`boot.js <= 1.5 KB` raw、冷启动 `entry JS <= 35 KB` gzip、总包体 `<= 215 KB` gzip、`manifest.permissions` 仅含 `["storage", "unlimitedStorage"]`。
