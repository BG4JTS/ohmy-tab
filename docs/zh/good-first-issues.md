---

title: 分级新手任务池（L0 / L1 / L2）
description: 面向首次贡献者的精选独立入门任务，按无需本地环境（L0）、内容与蓝图（L1）、UI 与测试（L2）分级列出精确文件路径与验收命令。
---

# 分级新手任务池（`L0` / `L1` / `L2`）

这里整理了最适合首次参与 OhMyTab 开源贡献的独立小任务。每条任务都标明了**精确的目标文件（1–2 个）**和**唯一的本地验收命令**。

---

## `L0` — 零环境网页直提（约 5 分钟）

无需安装 Node.js 或拉取代码，直接在 GitHub 网页端点击文件右上角 **Edit** 发起 PR 即可。

| 任务                                                | 目标文件（最多 2 个）                                  | 验收命令（CI 会自动跑）  |
| :-------------------------------------------------- | :----------------------------------------------------- | :----------------------- |
| 新增一个季节或自然风格 **配色种子**（`themeSeeds`） | `registry/presets.json`                                | `pnpm validate:registry` |
| 新增一个精选 **工作区模板**（`workspaceTemplates`） | `registry/presets.json`                                | `pnpm validate:registry` |
| 新增一张高分辨率、免费授权的 **精选壁纸**           | `registry/wallpapers-curated.json`                     | `pnpm validate:registry` |
| 修正错别字、润色界面文案或补齐缺失翻译键            | `src/i18n/locales/en-US/` 与 `src/i18n/locales/zh-CN/` | `pnpm audit:i18n`        |

---

## `L1` — 生态与声明式蓝图（15–30 分钟）

使用脚手架 `pnpm new:blueprint <id>` 或 `pnpm new:widget <id> --single` 一键生成骨架。

| 任务                                                           | 目标文件（最多 2 个）                                                | 验收命令                  |
| :------------------------------------------------------------- | :------------------------------------------------------------------- | :------------------------ |
| 新增 **饮水打卡** 声明式小组件（`local-kv` + `+250ml` 按钮）   | `registry/blueprints/water-tracker.yaml`、`registry/catalog.json`    | `pnpm validate:registry`  |
| 新增 **阅读进度** 声明式小组件（`progress` 区块 + `local-kv`） | `registry/blueprints/reading-progress.yaml`、`registry/catalog.json` | `pnpm validate:registry`  |
| 新增 **呼吸引导计时器** 单文件 `.js` 沙箱组件                  | `examples/single-file-widget/`                                       | 直接导入 OhMyTab 沙箱测试 |
| 为在线 **Widget Playground** 增加新的 starter 模板             | `site/src/components/playground-templates.ts`                        | `pnpm site:build`         |

---

## `L2` — 局部 UI、测试与无障碍改进（1–2 小时）

需要 `Node.js >= 20` 与 `pnpm`，提交前运行 `pnpm fix && pnpm gate:smart`。

| 任务                                                           | 目标文件（最多 2 个）                                               | 验收命令                                     |
| :------------------------------------------------------------- | :------------------------------------------------------------------ | :------------------------------------------- |
| 为 `registry-share.ts` 的 URL 生成与截断逻辑补充单元测试       | `src/marketplace/registry-share.ts`、`tests/registry-share.test.ts` | `pnpm test:run tests/registry-share.test.ts` |
| 审计并优化 `DeclarativeEditorModal` 按钮的键盘焦点环           | `src/components/store/DeclarativeEditorModal.tsx`                   | `pnpm gate:smart`                            |
| 编写新语种包脚手架教程或提交社区翻译                           | `public/_locales/`、`src/i18n/registry.ts`                          | `pnpm audit:i18n`                            |
| 优化 `WidgetPlaygroundSection` 在窄屏（`< 640px`）下的间距布局 | `site/src/components/WidgetPlaygroundSection.tsx`                   | `pnpm site:build`                            |

---

## 如何认领任务

1. 在对应的 GitHub Issue 下留言认领（或使用社区投稿模板新建 Issue）。
2. 保持 PR 聚焦在列出的 1–2 个文件内，CI 的 `smart-gate` 会自动仅跑必要的检查项。
3. 遇到任何疑问，欢迎在 [GitHub Discussions](https://github.com/BG4JTS/ohmy-tab/discussions) 提问。
