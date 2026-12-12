# OhMyTab — 提示词管理中心 (Prompt Governance & Asset Registry)

本目录用于版本化管理 **OhMyTab** 的架构约束提示词、设计系统规范提示词以及标准化研发工作流提示词（Prompt-as-Code）。所有提示词随 Git 仓库共同评审与演进，确保不同开发者与不同 AI Agent 产出的代码风格、性能表现和视觉审美高度一致。

---

## 1. 目录结构与资产清单

| 路径                                                                       | 类别     | 版本   | 用途说明                                                                           |
| :------------------------------------------------------------------------- | :------- | :----- | :--------------------------------------------------------------------------------- |
| [`../AGENTS.md`](../AGENTS.md)                                             | 全局宪章 | `v1.0` | IDE / CLI Coding Agent 自动加载的顶层工程与审美红线                                |
| [`system/architecture-guardrails.md`](./system/architecture-guardrails.md) | 架构红线 | `v1.0` | 三级存储防闪白、React + Zustand 性能调优、MV3 最小权限与防 XSS 规范                |
| [`design/theme-m3-specification.md`](./design/theme-m3-specification.md)   | 设计规范 | `v1.0` | 多范式主题契约、`Zen Bento` 默认规范与 `Google Material Design 3` 完整定制主题规范 |
| [`workflows/create-widget.md`](./workflows/create-widget.md)               | 研发模板 | `v1.0` | 新增 Bento 微组件时的标准提示词模板（含状态隔离、主题适配、单测要求）              |
| [`workflows/create-theme.md`](./workflows/create-theme.md)                 | 研发模板 | `v1.0` | 新增完整主题范式或官方预设时的标准提示词模板（含对比度审计要求）                   |

---

## 2. 提示词维护与演进原则 (Prompt Versioning Rules)

1. **单一事实来源 (Single Source of Truth)**：
   - 当修改主题 CSS 变量命名、存储键名（如 `omt:l1:theme-snapshot`）或包体积预算阈值时，**必须在同一提交中同步更新对应的 `prompts/` 文档与 `scripts/quality-gate.mjs`**。
2. **结构化元数据头 (Frontmatter)**：
   - 每个提示词文件顶部需保留 `id`、`version`、`scope` 与 `gate_command` 字段，方便自动化工具与 Agent 精准检索。
3. **结果可验证性 (Verifiable Output)**：
   - 任何工作流提示词末尾必须附带明确的验收门禁指令（如 `pnpm gate`），禁止只做主观描述而不设自动化断言。
