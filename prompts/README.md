# OhMyTab — 提示词管理中心 (Prompt Governance & Asset Registry)

本目录用于版本化管理 **OhMyTab** 的架构约束提示词、设计系统规范提示词以及标准化研发工作流提示词（Prompt-as-Code）。所有提示词随 Git 仓库共同评审与演进，确保不同开发者与不同 AI Agent 产出的代码风格、性能表现、布局精度和视觉审美高度一致。

---

## 1. 目录结构与资产清单

| 路径                                                                             | Prompt ID                           | 类别       | 版本     | 用途说明                                                                                                                   |
| :------------------------------------------------------------------------------- | :---------------------------------- | :--------- | :------- | :------------------------------------------------------------------------------------------------------------------------- |
| [`../AGENTS.md`](../AGENTS.md)                                                   | —                                   | 全局宪章   | `v1.1`   | IDE / CLI Coding Agent 自动加载的顶层工程、UI 一体性与审美红线                                                             |
| `docs/archive/PLAN-v0.2.3.md`（本地归档）                                        | —                                   | 阶段规划   | `v0.2.3` | v0.2.3 视觉统一、零重叠布局、动效升级与 9 层门禁总规划（已完成）                                                           |
| [`system/architecture-guardrails.md`](./system/architecture-guardrails.md)       | `system.architecture-guardrails`    | 架构红线   | `1.0.0`  | 三级存储防闪白、React + Zustand 性能调优、MV3 最小权限与防 XSS 规范                                                        |
| [`design/theme-m3-specification.md`](./design/theme-m3-specification.md)         | `design.theme-m3-specification`     | 主题规范   | `1.1.0`  | 多范式主题契约、M3 主视觉（HCT 色调阶梯与壁纸融合）、语义错误色与 36 组对比度要求                                          |
| [`design/ui-primitives-and-motion.md`](./design/ui-primitives-and-motion.md)     | `design.ui-primitives-and-motion`   | UI 与动效  | `1.0.0`  | `src/ui/` 原语复用、Portal 浮层与全局 Z-Index 阶梯、范式几何统一与 `@starting-style` 动效规范                              |
| [`design/layout-and-responsive-grid.md`](./design/layout-and-responsive-grid.md) | `design.layout-and-responsive-grid` | 布局与网格 | `1.0.0`  | `container-type: size` 四档密度、零重叠编辑态、Pointer+FLIP 拖拽、`useId()` 多实例与单一数据源 Schema                      |
| [`workflows/create-widget.md`](./workflows/create-widget.md)                     | `workflows.create-widget`           | 研发模板   | `1.1.0`  | 新增/重构 Bento 微组件时的标准提示词模板（含双轴容器适配、多实例与清洁 Schema）                                            |
| [`workflows/create-theme.md`](./workflows/create-theme.md)                       | `workflows.create-theme`            | 研发模板   | `1.0.0`  | 新增完整主题范式或官方预设时的标准提示词模板（含对比度审计要求）                                                           |
| [`workflows/pr-quality-gate.md`](./workflows/pr-quality-gate.md)                 | `workflows.pr-quality-gate`         | 门禁审查   | `1.1.0`  | 合并前性能、M3 主视觉、浮层 Portal、零重叠与 MV3 安全自检清单                                                              |
| [`workflows/ui-visual-quality-gate.md`](./workflows/ui-visual-quality-gate.md)   | `workflows.ui-visual-quality-gate`  | 视觉门禁   | `1.0.0`  | Gate 6（Design Hygiene 静态审计）、Gate 7（WCAG 对比度）、Gate 8（Playwright 重叠/穿透）、Gate 9（截图回归与 Axe）实施规范 |
| [`workflows/write-docs.md`](./workflows/write-docs.md)                           | `workflows.write-docs`              | 文档规范   | `1.0.0`  | 人类文档三轨分流、Diátaxis 体裁、UI 词汇逐字对齐与 `AUTO-DOCS` 自动同步宪章                                                |

---

## 2. v0.2.3 阶段里程碑与提示词绑定矩阵

执行 `v0.2.3`（历史规划已归档于本地 `docs/archive/PLAN-v0.2.3.md`）任意阶段任务时，先加载对应的 Prompt 契约文件，完成后以对应门禁指令验收：

| v0.2.3 阶段                        | 任务范围                                                                                         | 必读提示词 ID                                                           | 验收门禁                        |
| :--------------------------------- | :----------------------------------------------------------------------------------------------- | :---------------------------------------------------------------------- | :------------------------------ |
| **Phase 1：门禁先行**              | Gate 6 静态审计、Gate 7 对比度矩阵、Gate 8 Playwright 几何重叠与穿透检测                         | `workflows.ui-visual-quality-gate`<br/>`system.architecture-guardrails` | `pnpm gate && pnpm gate:visual` |
| **Phase 2：UI 原语与 Portal 浮层** | `src/ui/` 原语、语义 Token 扩充、浮层 Portal 化、拆分巨石抽屉/商店、Schema 断代瘦身              | `design.ui-primitives-and-motion`<br/>`design.theme-m3-specification`   | `pnpm gate`                     |
| **Phase 3：视觉统一与响应式网格**  | M3 主视觉壁纸融合、三范式 Dock/AppIcon 统一、7 个 Widget 四档密度改造、`useId()`、编辑态安全角标 | `design.layout-and-responsive-grid`<br/>`workflows.create-widget`       | `pnpm gate && pnpm gate:visual` |
| **Phase 4：动效升级与视觉基线**    | `@starting-style` 浮层/Zen 过渡、Pointer+FLIP 拖拽、Canvas DPR 修复、Gate 9 截图与 Axe 基线      | `design.ui-primitives-and-motion`<br/>`workflows.pr-quality-gate`       | `pnpm gate && pnpm gate:visual` |

---

## 3. 提示词维护与演进原则 (Prompt Versioning Rules)

1. **契约先行 (Contract-First)**：
   - 架构重构或新门禁编码前，必须先在 `prompts/`（及本地规划文档）明确契约并锁定评审结论，再按契约写代码。
2. **单一事实来源 (Single Source of Truth)**：
   - 当修改主题 CSS 变量命名、Z-Index 阶梯、存储键名（如 `omt:l1:theme-snapshot`）或包体积预算阈值时，**必须在同一提交中同步更新对应的 `prompts/` 文档与门禁脚本（`scripts/quality-gate.mjs` / `scripts/design-hygiene-gate.mjs`）**。
3. **结构化元数据头 (Frontmatter)**：
   - 每个提示词文件（除 `README.md`）顶部必须保留 `id`、`version`、`scope` 与 `gate_command` 字段，且 `id` 全局唯一，方便自动化工具与 Agent 精准检索。
4. **结果可验证性 (Verifiable Output)**：
   - 任何工作流提示词末尾必须附带明确的自动化门禁指令（如 `pnpm gate`、`pnpm gate:visual`），禁止只做主观审美描述而不设程序化断言。
