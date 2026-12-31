---

id: workflows.write-docs
version: 1.0.0
scope: docs/** (human-facing manuals, creator guides & contributor docs)
gate_command: pnpm audit:wiki
---

# OhMyTab 人类文档写作宪章（Write Docs Constitution）

> **适用范围**：`docs/README.md`、`docs/user/**`、`docs/creators/**`、`docs/contributors/**`、`docs/zh/**` 等面向人类读者的公开文档。  
> **物理边界**：供 AI Agent 检索的源码级知识库位于 `docs/wiki/`，严禁将用户手册引流至 `docs/wiki/_generated/**`。

---

## 1. 受众三轨分流（Persona Bifurcation）

每篇文档必须明确服务于唯一受众轨道：

| 轨道             | 目录                                          | 目标读者                               | 禁止出现的内容                                                                                 |
| :--------------- | :-------------------------------------------- | :------------------------------------- | :--------------------------------------------------------------------------------------------- |
| **用户手册**     | `docs/zh/user/`、`docs/user/`                 | 商店普通用户与高阶桌面玩家             | 裸露 `src/...` 代码路径、外链 `docs/wiki/_generated/**`、把内部 camelCase 属性名当成界面功能名 |
| **创作者与扩展** | `docs/zh/creators/`、`docs/creators/`         | 主题作者、YAML 蓝图作者、JS SDK 开发者 | 未经门禁校验的 CSS / YAML 配方、手抄易过期的令牌/部件表                                        |
| **贡献与原理**   | `docs/zh/contributors/`、`docs/contributors/` | 核心 PR 贡献者与安全审阅者             | 面向新手用户的点击步骤堆砌                                                                     |

---

## 2. Diátaxis 四象限体裁解耦

一篇文档只承担一种主象限职责：

- **Tutorial（入门教程）**：手把手带路，提供一条最短成功路径，5 分钟见到结果。
- **How-To（场景操作指南）**：按“如何解决某问题”命名，使用 `**一级入口** → **二级标签** → **具体开关**` 精确界面路径。
- **Reference（权威查阅字典）**：冷静、完整、无废话；凡是代码已有结构化定义的事实，一律使用 `AUTO-DOCS` 自动同步锚点生成。
- **Explanation（原理与背景）**：讲清架构权衡、安全边界与性能设计，不混杂零碎点击步骤。

---

## 3. UI 词汇逐字对齐规范（Literal UI Labels）

写任何界面操作前，必须核对对应语言真实词条文件：

- 简体中文：`src/i18n/locales/zh-CN/{core,desktop,help,store,studio,style-editor,wallpaper,widgets}.ts`
- 英文：`src/i18n/locales/en-US/*.ts`

所有菜单、按钮、标签页与开关名称必须 **加粗** 且与界面实际显示 **逐字一致**。

常见高频对照（zh-CN）：

| 错误 / 内部写法                  | 正确界面文案                                                                       |
| :------------------------------- | :--------------------------------------------------------------------------------- |
| `Theme Studio` / `Dotfiles` 标签 | **主题与布局工坊** → **配置**                                                      |
| `Appearance` / `Customize`       | **外观** / **精调**                                                                |
| `modeLink` / `syncAdjustments`   | **亮暗模式联动壁纸场景** / **同步切换视觉调色（模糊 / 压暗 / 亮度 / 面板透明度）** |
| `vision-glass` / `soft-clay`     | **通透玻璃** / **柔润陶土**                                                        |
| `Gallery` / `App Store`          | **组件与应用商店**（`Alt+A`）                                                      |
| `Safe Style Mode`                | **安全样式模式**（`Alt+Shift+0`）                                                  |
| `Click-to-Style`                 | **点选调样式**（`Alt+E`）                                                          |

---

## 4. 可持续维护与自动同步规则

1. **禁止手抄动态数据表**：快捷键表、OmniBar 命令表、小组件目录与 CSS 令牌/部件字典统一使用受控锚点：

   ```markdown
   <!-- AUTO-DOCS:START:shortcuts-table:zh -->
   <!-- AUTO-DOCS:END:shortcuts-table:zh -->
   ```

   执行 `pnpm docs:sync`（已串联进 `pnpm fix`）即可自动刷新。
2. **篇幅控制**：单篇教程或操作指南建议控制在 `120–250` 行；若超过 `250` 行且混杂教程与全量参数表，应按 Diátaxis 拆分。
3. **代码块真实性**：文档中的 ` ```css ` 配方必须通过 CSS 净化与 `--omt-*` 令牌校验；完整的 ` ```yaml ` 蓝图示例必须通过声明式 Schema 结构校验。
4. **隐私与安全**：公开文档严禁引用本地绝对路径或未跟踪的内部规划文件（如 `PLAN-*.md`、`PRD.md`）。

---

## 5. 验收门禁

提交文档修改前运行：

```bash
pnpm docs:sync && pnpm audit:wiki
```
