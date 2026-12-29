---

title: 架构导览与首个 PR 实战
description: 10 分钟读懂 OhMyTab 的 <16ms 冷启动、三层存储、UI 令牌规范、DebugInspector 调试与首个 L2 PR 完整流程。
---

# 架构导览与首个 PR 实战

如果你准备为 OhMyTab 贡献代码（**L2 开发者**），本文帮助你快速建立核心心智模型，避免踩到冷启动预算、主题令牌与门禁校验的常见坑。

> 深入修改某个子系统前，建议先打开 [LLM Repo Wiki 总索引（docs/wiki/INDEX.md）](../../wiki/INDEX.md) 按模块路由查阅。

---

## 1. 架构鸟瞰图：新标签页打开的 `< 16ms` 发生了什么

OhMyTab 是一套 Chrome & Edge 通用的 Manifest V3 扩展，首屏设计目标是 **Zero-FOUC（零闪烁）与极低冷启动开销**。

```mermaid
flowchart LR
    Boot["public/boot.js<br/>同步读取 L1 快照"] --> HTML["设置 data-paradigm / data-mode<br/>注入 --omt-* 与自定义 CSS"]
    HTML --> Entry["NewTabApp.tsx<br/>首屏核心骨架"]
    Entry --> Core["首屏直出: WallpaperBackdrop<br/>Hero Clock + OmniBar"]
    Entry -. "React.lazy()" .-> Lazy["懒加载岛屿: DesktopGrid / FloatingDock<br/>ThemeStudio / Gallery / DebugInspector"]
```

### 冷启动路径 vs 懒加载岛屿

- **同步首帧（`< 16ms`）**：`public/boot.js` 作为 classic `<script>` 在 `<head>` 中同步执行，读取 `localStorage['omt:l1:theme-snapshot']`，在 React 挂载前就写入 `data-paradigm`、`data-mode`、`--omt-*` 变量以及（非 Safe Style Mode 下的）`compiledCss`。
- **Safe Style Mode 急救开关**：URL 带 `?safe-style=1` 时，`public/boot.js` 会写入 `sessionStorage['omt:safe-style'] = '1'`，并跳过自定义 CSS 与 token 覆盖，确保界面随时可恢复。
- **主入口 (`src/entrypoints/newtab/NewTabApp.tsx`)**：仅直接挂载 `WallpaperBackdrop`、`ClockWidget`（高频每秒计时器隔离在叶子组件内）、`OmniBarWidget`。其余重型界面（`DesktopGrid`、`FloatingDock`、`ThemeStudioDrawer`、`WallpaperGalleryModal`、`WidgetGalleryModal`、`DebugInspector`、`ProCssStudio` 等）全部通过 `React.lazy()` 按需拆分。

---

## 2. 三层存储心智模型

OhMyTab 按“读写延迟 + 数据体积”划分三层存储：

| 层级   | 底层介质                          | 职责与代表键                                                                                            |
| :----- | :-------------------------------- | :------------------------------------------------------------------------------------------------------ |
| **L1** | `localStorage`                    | 同步冷启动快照（`< 1ms` 读取），如 `omt:l1:theme-snapshot`                                              |
| **L2** | `browser.storage.local` + Zustand | 结构化用户配置（`omt:l2:settings`，经 Valibot 校验、300ms 防抖落盘并跨标签页同步）、声明式小组件隔离 KV |
| **L3** | IndexedDB (`omt-media-db`) + OPFS | 大体积本地媒体与动态壁纸包文件；媒体超过 `2 MB` 时自动卸载到 OPFS，避免拖慢 IndexedDB                   |

> 完整、机器自动提取的存储键清单（`omt:*`）与 Store Actions 列表，请直接查阅 [runtime-contracts.md](../../wiki/_generated/runtime-contracts.md)（不要在文档中手动抄写全表）。

### Zustand 订阅铁律

在组件中**永远使用细粒度原子选择器**：

```tsx
// 正确：仅订阅需要的切片
const paradigm = useSettingsStore((s) => s.theme.paradigm);

// 错误：禁止无选择器订阅整个 store（会导致无关状态变更引发整树重渲染）
const settings = useSettingsStore();
```

---

## 3. 写 UI 必知的 4 件事

1. **复用 `src/ui/` 语义原语**：
   - 优先使用 `Button`、`IconButton`、`Badge`、`Input`、`Surface`、`SegmentedControl`、`Popover`、`ContextMenu`、`Dialog`、`Drawer`、`PortalOverlay`、`ErrorBoundary`（位于 `src/ui/`）。
   - 图标统一使用 `@phosphor-icons/react`，禁止在 UI 标记中使用 emoji。
2. **只用 `--omt-*` 语义令牌**：
   - 在 `src/components/` 和 `src/widgets/` 中**禁止硬编码 hex/rgb 颜色**，禁止使用 `transition-all`。
   - 基础令牌与回退值定义在 `src/styles/globals.css`，需同时兼容 `zen-bento`（默认）、`material-you-m3`（HCT tonal surfaces，0px 模糊、28px 圆角）与 `terminal-mono` 三套范式，并保持 Light / Dark 双模式 WCAG AA 对比度。
3. **Portal Z-index 阶梯**：
   - 所有浮层（Popover、菜单、Modal、抽屉、调试面板）必须通过 `src/ui/PortalOverlay.tsx` 挂载到 `document.body`，避免被 `backdrop-filter` 或 `opacity < 1` 祖先截断。
   - 全局层级常量定义在 `src/styles/globals.css`：
     - `--omt-z-backdrop: 0`
     - `--omt-z-canvas: 10`
     - `--omt-z-dock: 20`
     - `--omt-z-omnibar: 30`
     - `--omt-z-showcase-hud: 35`
     - `--omt-z-popover: 40`
     - `--omt-z-modal: 50`
     - `--omt-z-inspector: 60`
4. **双轴容器查询与多实例安全**：
   - 小组件通过 `@container omt-widget`（`container-type: size`）响应 `2x1` / `2x2` / `4x2` / `4x3` 尺寸变化。
   - 涉及 `id` / `htmlFor` / `aria-*` 时使用 React `useId()`，防止同一小组件多实例冲突。
   - 单个组件文件建议保持 `<= 400` 行（受静态设计卫生门禁检查）。

---

## 4. 本地调试武器库：`DebugInspector`

`src/components/debug/DebugInspector.tsx` 是一个懒加载的运行时诊断面板，仅在启用 Debug Mode 时挂载（同时暴露 `window.__OMT_DEBUG__` 句柄供控制台调用）。

包含 5 个标签页：

| 标签页       | 能力                                                                                   |
| :----------- | :------------------------------------------------------------------------------------- |
| **Overview** | 实时 FPS、视口宽高/DPR、当前主题范式、网格叠加层开关（`toggleGridOverlay`）            |
| **Tokens**   | 检查当前生效的 `--omt-*` 计算令牌快照                                                  |
| **Storage**  | 查看 L1/L2 存储占用与浏览器可选权限状态                                                |
| **Sandbox**  | 调试沙箱小组件与运行时行为                                                             |
| **Logs**     | 捕获运行期错误、未处理的 Promise Rejection 及顶层 Store 变更日志，支持导出脱敏诊断报告 |

---

## 5. 一次完整的 L2 PR 演练

### 第 1 步：启动开发环境

```bash
pnpm dev        # Chrome Manifest V3 开发模式
pnpm dev:edge   # Microsoft Edge 开发模式
```

### 第 2 步：修改代码并按风险运行门禁

完成修改后，先执行格式化与 Wiki 索引同步：

```bash
pnpm fix
```

再运行风险分级门禁 `pnpm gate:smart`（按改动路径自动选择 T0–T3 检查级别）：

```bash
pnpm gate:smart
```

提交 PR 前或涉及核心入口 / Store / 主题改动时，推荐运行完整门禁：

```bash
pnpm gate
```

### 第 3 步：常见门禁报错速查

| 门禁命令             | 常见报错                                                  | 快速修复方式                                                            |
| :------------------- | :-------------------------------------------------------- | :---------------------------------------------------------------------- |
| `pnpm check`         | Biome 格式、导入顺序或 a11y 静态规则失败                  | 运行 `pnpm fix` 自动修复，再按提示补齐 `aria-label` 等语义属性          |
| `pnpm typecheck`     | TypeScript strict 类型报错                                | 修正类型收窄或补充缺失字段，避免使用 `any`                              |
| `pnpm audit:hygiene` | 硬编码色值、`transition-all`、超 400 行文件或任意 z-index | 改用 `--omt-*` 令牌、显式过渡属性、拆分大文件                           |
| `pnpm audit:i18n`    | 缺失语言键、死 key 或 `core` 体积超限                     | 运行 `pnpm audit:i18n --fix` 补占位并翻译，非首屏文案移入懒加载命名空间 |
| `pnpm audit:wiki`    | 索引过期、死链或幻影路径                                  | 运行 `pnpm wiki:sync` 刷新自动索引并修正路径                            |
| `pnpm audit:budget`  | 首屏冷启动包体超预算或权限越界                            | 检查是否把重型组件误导入 `NewTabApp.tsx` 首屏，改为 `React.lazy()`      |

> 完整脚本列表与预算数值请见 [gates-and-scripts.md](../../wiki/_generated/gates-and-scripts.md)。

---

## 6. 下一步

- 浏览新手友好任务：[good-first-issues.md](../../good-first-issues.md)
- 阅读贡献流程与提交规范：[CONTRIBUTING.md](../../../CONTRIBUTING.md)
- 使用声明式 YAML 创建小组件：[declarative-widgets.md](./declarative-widgets.md)
- 参与配色、壁纸与多语言翻译：[registry-and-i18n.md](./registry-and-i18n.md)
- 深入某模块源码架构：[docs/wiki/INDEX.md](../../wiki/INDEX.md)
