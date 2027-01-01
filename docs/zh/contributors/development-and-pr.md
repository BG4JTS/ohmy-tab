---

title: 本地开发、UI 规范与首个 PR 实战
description: 启动 Chrome / Edge 开发环境，掌握 5 条 UI 工程红线、DebugInspector 调试与 pnpm gate:smart 门禁报错速查。
---

# 本地开发、UI 规范与首个 PR 实战

如果你准备为 OhMyTab 贡献代码（**L2 开发者**），本文帮助你快速搭起开发环境，并避开冷启动预算、主题令牌与门禁校验的常见陷阱。

> 架构与安全设计原理见 [架构与零信任安全设计原理](./architecture-and-security.md)；改动具体模块前建议先查阅 [docs/wiki/INDEX.md](../../wiki/INDEX.md)。

---

## 1. 启动本地开发环境

前置要求：`Node.js >= 20` 与 `pnpm`。

```bash
pnpm install
pnpm dev        # Chrome Manifest V3 开发模式
pnpm dev:edge   # Microsoft Edge 开发模式
```

构建生产包：

```bash
pnpm build          # Chrome 生产包（Full）
pnpm build:edge     # Microsoft Edge 生产包（Full）
```

---

## 2. 写 UI 必守的 5 条红线

1. **复用 `src/ui/` 语义原语**：优先使用 `Button`、`IconButton`、`Badge`、`Input`、`Surface`、`SegmentedControl`、`Popover`、`ContextMenu`、`Dialog`、`Drawer`、`PortalOverlay`、`ErrorBoundary`。图标统一使用 `@phosphor-icons/react`，禁止在 UI 中使用 emoji。
2. **只用 `--omt-*` 语义令牌**：在 `src/components/` 和 `src/widgets/` 中**禁止硬编码 hex/rgb 色值**，禁止使用 `transition-all`。需同时兼容 `zen-bento`、`material-you-m3` 与 `terminal-mono` 三套范式的 Light/Dark 双模式（36 组 WCAG AA 对比度矩阵测试）。
3. **Portal Z-index 阶梯**：所有浮层必须通过 `src/ui/PortalOverlay.tsx` 挂载到 `document.body`，避免被 `backdrop-filter` 或 `opacity < 1` 祖先裁剪。层级常量定义在 `src/styles/globals.css`：
   - `--omt-z-backdrop: 0` / `--omt-z-canvas: 10` / `--omt-z-dock: 20` / `--omt-z-omnibar: 30`
   - `--omt-z-showcase-hud: 35` / `--omt-z-popover: 40` / `--omt-z-modal: 50` / `--omt-z-inspector: 60`
4. **双轴容器查询与多实例安全**：小组件通过 `@container omt-widget`（`container-type: size`）响应 `2x1` / `2x2` / `4x2` / `4x3`；DOM ID 使用 React `useId()`；单个组件文件保持 `<= 400` 行。
5. **原子 Zustand 订阅**：永远使用窄切片选择器，禁止无选择器订阅整个 store。

```tsx
// 正确：仅订阅所需切片
const paradigm = useSettingsStore((s) => s.theme.paradigm);

// 错误：无关状态变更会触发整树重渲染
const settings = useSettingsStore();
```

---

## 3. 本地调试面板：`DebugInspector`

`src/components/debug/DebugInspector.tsx` 是一个懒加载运行时诊断面板（启用 Debug Mode 后挂载，并暴露 `window.__OMT_DEBUG__`），包含 5 个标签页：

| 标签页       | 能力                                                                             |
| :----------- | :------------------------------------------------------------------------------- |
| **Overview** | 实时 FPS、视口宽高/DPR、当前主题范式、网格叠加层开关（`toggleGridOverlay`）      |
| **Tokens**   | 检查当前生效的 `--omt-*` 计算令牌快照                                            |
| **Storage**  | 查看 L1/L2 存储占用与浏览器可选权限状态                                          |
| **Sandbox**  | 调试沙箱小组件、RPC 调用与违规拦截日志                                           |
| **Logs**     | 捕获运行期错误、未处理 Promise Rejection 及顶层 Store 变更，支持导出脱敏诊断报告 |

---

## 4. 提交 PR 与风险分级门禁流程

完成代码修改后，先运行自动修复与索引同步：

```bash
pnpm fix
```

`pnpm fix` 会依次执行 `biome check --write .`、`pnpm wiki:sync` 与 `pnpm docs:sync`。随后运行风险分级门禁（按改动路径自动选择 T0–T3 检查）：

```bash
pnpm gate:smart
```

提交 PR 前，或改动涉及核心入口 / Store / 主题时，建议跑完整 10 道门禁：

```bash
pnpm gate
```

涉及 UI / CSS / 布局改动时，加跑 Playwright 视觉与无障碍门禁：

```bash
pnpm gate:visual
```

---

## 5. 常见门禁报错速查表

| 门禁命令                 | 常见报错原因                                              | 快速修复方式                                               |
| :----------------------- | :-------------------------------------------------------- | :--------------------------------------------------------- |
| `pnpm check`             | Biome 格式、导入顺序或 a11y 规则失败                      | 运行 `pnpm fix` 自动修复，再补齐 `aria-label` 等语义属性   |
| `pnpm typecheck`         | TypeScript strict 类型报错                                | 修正类型收窄或补充字段，避免使用 `any`                     |
| `pnpm audit:hygiene`     | 硬编码色值、`transition-all`、超 400 行文件或任意 z-index | 改用 `--omt-*` 令牌、显式过渡属性、拆分大文件              |
| `pnpm audit:i18n`        | 缺失语言键、死 key 或 `core` 体积超限                     | 运行 `pnpm audit:i18n --fix`，非首屏文案移入懒加载命名空间 |
| `pnpm audit:wiki`        | Wiki 覆盖不全、索引过期、死链、文档 CSS/YAML 校验失败     | 运行 `pnpm fix` 刷新索引，并按提示修复报错行               |
| `pnpm validate:registry` | 市场目录 Schema 或 URL 安全规则校验失败                   | 修正字段格式或改用合规 `https://` 地址                     |
| `pnpm audit:budget`      | 首屏冷启动包体超预算或权限越界                            | 将重型模块从 `NewTabApp.tsx` 改为 `React.lazy()`           |

> 完整脚本列表与预算数值请见 [gates-and-scripts.md](../../wiki/_generated/gates-and-scripts.md)。

---

## 6. 下一步

- 浏览可认领的新手任务：[分级新手任务池](../good-first-issues.md)
- 了解多语言架构：[国际化（i18n）与新增语种指南](./i18n-guide.md)
- 查看贡献指南与提交规范：[CONTRIBUTING.md](../../../CONTRIBUTING.md)
