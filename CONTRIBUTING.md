# Contributing to OhMyTab / 参与贡献

[English](#english) · [简体中文](#简体中文) · [Documentation Hub](./docs/README.md) · [中文文档中心](./docs/zh/README.md)

---

## English

Welcome! OhMyTab is designed so you **don't need to understand the whole codebase** to make a meaningful contribution. Pick the tier that matches your time and setup.

### Choose Your Tier (L0 – L3)

| Tier                       | Time      | Setup Needed             | What You Can Contribute                                                                                                                                                 | CI Scope  |
| :------------------------- | :-------- | :----------------------- | :---------------------------------------------------------------------------------------------------------------------------------------------------------------------- | :-------- |
| **L0 · Quick Edit**        | ~5 min    | **None** (GitHub Web UI) | Theme seeds & workspace presets (`registry/presets.json`), curated wallpapers (`registry/wallpapers-curated.json`), docs, typo & translation fixes (`public/_locales/`) | `T0 / T1` |
| **L1 · Community Content** | 15–30 min | Minimal / optional       | Declarative YAML widgets (`registry/blueprints/*.yaml` + `registry/catalog.json`) or single-file `.js` sandboxed widgets (`// ==OhMyTabWidget==`)                       | `T1`      |
| **L2 · UI & Bug Fixes**    | 1–2 hrs   | Node.js `>= 20` + `pnpm` | Built-in widget polish, accessibility fixes, bug fixes, tests                                                                                                           | `T2`      |
| **L3 · Core Engine**       | Deeper    | Full local env           | Cold start (`public/boot.js`), M3 HCT engine, `.pkg` WebGL2 renderer, sandbox RPC protocol                                                                              | `T3`      |

### L0 — Zero-Setup Web Edits (~5 min)

Click **Edit** directly on GitHub for any of these files and open a PR:

- **Docs Hub**: **[`docs/README.md`](./docs/README.md)** (user guides, declarative widgets, architecture tour & registry guide)
- **Theme seeds & workspace presets**: `registry/presets.json`
- **Curated wallpapers**: `registry/wallpapers-curated.json`
- **Translations & copy**: `public/_locales/en/messages.json`, `public/_locales/zh_CN/messages.json`, or `src/i18n/`
- **Docs**: `README.md`, `README.zh-CN.md`, `docs/`

You don't need to install anything locally — CI automatically checks only the relevant tier.

### L1 — Declarative & Single-File Widgets (15–30 min)

Our favorite way to grow the community catalog:

1. **Declarative YAML Widget (no JS required)**
   - Add a blueprint under `registry/blueprints/<id>.yaml`.
   - Register it in `registry/catalog.json`.
   - Run `pnpm validate:registry` (if working locally) to verify schema compliance.
2. **Single-File `.js` Sandboxed Widget**
   - Start with the `// ==OhMyTabWidget==` metadata header and follow the **[Widget SDK Guide](./docs/WIDGET-SDK.md)**.
   - Test locally via the extension's sandbox import or check `examples/developer-sandbox/`.

### L2 — UI / Bug Fixes (1–2 hrs)

```bash
pnpm install
pnpm dev          # Chrome (or pnpm dev:edge for MS Edge)
```

Before opening your PR, run:

```bash
pnpm fix          # Auto-format with Biome & refresh generated wiki indexes
pnpm gate:smart   # Automatically runs only the checks matching your diff
```

**5 Golden Rules (save yourself a review round):**

1. **Use `--omt-*` tokens, not hardcoded colors** (no hex/rgb/hsl in `src/components/` or `src/widgets/`).
2. **No `transition-all`** — animate explicit properties (e.g., `transition-[transform,opacity]`).
3. **Keep UI components `<= 400` lines** and use React `useId()` for DOM IDs inside widgets.
4. **Use atomic Zustand selectors** — `useSettingsStore((s) => s.foo)`, never `useSettingsStore()`.
5. **No emojis in UI markup** — use `@phosphor-icons/react` icons.

### L3 — Core Engine Changes

For changes touching cold start (`public/boot.js`), `src/entrypoints/`, `src/stores/`, `src/themes/`, the `.pkg` WebGL2 renderer, or the sandbox RPC protocol, please read:

- **[Engineering Constitution (`AGENTS.md`)](./AGENTS.md)** — hard invariants, permissions, and performance budgets
- **[LLM Repo Wiki (`docs/wiki/INDEX.md`)](./docs/wiki/INDEX.md)** — subsystem architecture and runtime contracts
- **[Good First Issues (`docs/good-first-issues.md`)](./docs/good-first-issues.md)** — tiered `L0` / `L1` / `L2` starter tasks with exact files & commands

### Commit Messages & Quality Gates

- Use [Conventional Commits](https://www.conventionalcommits.org/): e.g. `feat(registry): add lunar calendar blueprint`, `fix(clock): pause tick on hidden tab`, `docs: clarify L0 contribution steps`.
- **Don't memorize all 10 gates.** Local `pre-commit` only runs Biome on staged files, `pre-push` runs `pnpm gate:smart`, and GitHub Actions automatically routes the exact checks your diff needs.
- **License**: By contributing, you agree that your contributions will be licensed under the **[GPL-3.0-or-later](./LICENSE)** license.

---

## 简体中文

欢迎！OhMyTab 的贡献入口已经按门槛分级——**你不需要先读懂整个仓库**，也能轻松提交一个有价值的 PR。请根据你的时间和环境选择最适合的层级。

### 选择你的贡献层级（L0 – L3）

| 层级                   | 预计耗时   | 环境要求                            | 适合提交的内容                                                                                                                                 | CI 范围   |
| :--------------------- | :--------- | :---------------------------------- | :--------------------------------------------------------------------------------------------------------------------------------------------- | :-------- |
| **L0 · 零环境直提**    | ~5 分钟    | **无需安装**（GitHub 网页直接编辑） | 配色种子 / 工作区预设（`registry/presets.json`）、精选壁纸（`registry/wallpapers-curated.json`）、文档、错别字与翻译修正（`public/_locales/`） | `T0 / T1` |
| **L1 · 生态内容**      | 15–30 分钟 | 极简 / 可选                         | 声明式 YAML 小组件（`registry/blueprints/*.yaml` + `registry/catalog.json`）或单文件 `.js` 沙箱小组件（`// ==OhMyTabWidget==`）                | `T1`      |
| **L2 · UI / Bug 修复** | 1–2 小时   | Node.js `>= 20` + `pnpm`            | 内置组件细节打磨、无障碍优化、Bug 修复、单元测试                                                                                               | `T2`      |
| **L3 · 核心引擎**      | 深入参与   | 完整本地环境                        | 冷启动（`public/boot.js`）、M3 HCT 色彩引擎、`.pkg` WebGL2 渲染器、沙箱 RPC 协议                                                               | `T3`      |

### L0 — 零环境网页直提（~5 分钟）

直接在 GitHub 网页上点击 **Edit** 编辑以下文件并提交 PR：

- **中文文档中心**：**[`docs/zh/README.md`](./docs/zh/README.md)**（用户指南、声明式小组件、架构导览与投稿手册）
- **配色种子 / 工作区预设**：`registry/presets.json`
- **精选壁纸**：`registry/wallpapers-curated.json`
- **文案与翻译**：`public/_locales/en/messages.json`、`public/_locales/zh_CN/messages.json` 或 `src/i18n/`
- **文档**：`README.md`、`README.zh-CN.md`、`docs/`
- **新手任务清单**：见 **[`docs/good-first-issues.md`](./docs/good-first-issues.md)**（按 `L0` / `L1` / `L2` 标注好改动文件与校验命令）

无需在本地配置任何开发环境，CI 只会自动运行对应层级的轻量校验。

### L1 — 声明式 YAML 与单文件小组件（15–30 分钟）

最推荐的社区贡献方式：

1. **声明式 YAML 小组件（无需写 JS）**
   - 在 `registry/blueprints/<id>.yaml` 新增蓝图文件。
   - 在 `registry/catalog.json` 注册条目。
   - 本地可运行 `pnpm validate:registry` 验证 Schema 合规性。
2. **单文件 `.js` 沙箱小组件**
   - 使用 `// ==OhMyTabWidget==` 文件头声明元信息，详见 **[Widget SDK 开发指南](./docs/WIDGET-SDK.md)**。
   - 可参考 `examples/developer-sandbox/` 并在扩展沙箱中直接导入测试。

### L2 — 普通 UI / Bug 修复（1–2 小时）

```bash
pnpm install
pnpm dev          # Chrome（Edge 使用 pnpm dev:edge）
```

提交 PR 前只需两步：

```bash
pnpm fix          # 一键 Biome 格式化并同步 Wiki 自动索引
pnpm gate:smart   # 按当前改动范围自动运行相关检查
```

**5 条避坑红线（帮你一次过审）：**

1. **使用 `--omt-*` 语义变量，禁止硬编码颜色**（`src/components/` 与 `src/widgets/` 中不写 hex/rgb/hsl）。
2. **禁止 `transition-all`**，请显式指定过渡属性（如 `transition-[transform,opacity]`）。
3. **单个 UI 组件不超过 `400` 行**，组件内 DOM ID 统一使用 React `useId()`。
4. **Zustand 必须使用原子 selector**：`useSettingsStore((s) => s.foo)`，不要直接调用 `useSettingsStore()`。
5. **UI 标记中不使用 Emoji**，图标统一来自 `@phosphor-icons/react`。

### L3 — 核心引擎改动

如果改动涉及冷启动（`public/boot.js`）、`src/entrypoints/`、`src/stores/`、`src/themes/`、`.pkg` WebGL2 渲染器或沙箱 RPC 协议，请先阅读：

- **[工程与设计宪法（`AGENTS.md`）](./AGENTS.md)** —— 性能红线、最小权限与全量门禁说明
- **[LLM Repo Wiki（`docs/wiki/INDEX.md`）](./docs/wiki/INDEX.md)** —— 子系统架构与运行时契约

### 提交规范与质量门禁

- 提交信息遵循 [Conventional Commits](https://www.conventionalcommits.org/)：例如 `feat(registry): add lunar calendar blueprint`、`fix(clock): pause tick on hidden tab`、`docs: clarify L0 contribution steps`。
- **无需死记 10 层门禁**：本地 `pre-commit` 只对暂存文件运行快速 Biome 检查，`pre-push` 运行 `pnpm gate:smart`，GitHub Actions 会根据你的 diff 自动路由对应校验。
- **开源协议**：向本仓库提交贡献即表示同意按 **[GPL-3.0-or-later](./LICENSE)** 协议发布。
