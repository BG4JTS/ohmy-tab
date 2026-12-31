---

title: 社区市场投稿指南（配色、壁纸与组件上架）
description: 零环境 L0 投稿配色种子、工作区模板、精选壁纸，以及 L1 声明式蓝图与沙箱组件提交至 registry/catalog.json 的完整规范。
---

# 社区市场投稿指南

即使不熟悉 React 或 TypeScript，也可以通过 **L0 网页直提** 为 OhMyTab 贡献配色种子、工作区模板与精选壁纸；小组件作者则可将声明式蓝图或沙箱组件上架到官方在线市场。

> 所有市场静态数据均集中在仓库的 `registry/` 目录，提交 PR 后由 `pnpm validate:registry` 自动校验。

---

## 1. L0 零环境内容投稿

无需安装本地环境，直接在 GitHub 网页端点击对应文件编辑并提交 PR 即可。

### 1.1 配色种子与工作区模板（`registry/presets.json`）

- **`themeSeeds`（配色种子）**：
  - `id`：唯一标识（如 `seed-kyoto-matcha`）
  - `name`：双语名称 `{ en, zh }`
  - `paradigm`：`zen-bento` / `material-you-m3` / `terminal-mono`
  - `seedColor`：十六进制种子色（如 `#52794A`）
  - `tags`：风格标签数组（如 `["nature", "m3"]`）
- **`workspaceTemplates`（工作区模板）**：
  - `id`：唯一标识（如 `ws-daily-fun`）
  - `name` / `description`：双语对象 `{ en, zh }`
  - `paradigm`：推荐设计范式
  - `widgets`：组合列表，每项指定 `{ widgetId, size }`（`size` 仅限 `2x1` / `2x2` / `4x2` / `4x3`）

### 1.2 精选壁纸（`registry/wallpapers-curated.json`）

每条 `items` 记录包含以下字段：

- `id`：唯一标识（如 `reg-wp-yosemite`）
- `provider`：来源标识（如 `unsplash`、`pexels`、`wallhaven`）
- `title` 与 `author`：标题与原作者署名
- `attributionUrl`：作品原页面 `https://` 链接
- `thumbUrl` 与 `fullUrl`：缩略图与高清原图 `https://` 链接（禁止私有/局域网 IP）
- `resolution`：分辨率（如 `2560×1440`、`3840×2160`）
- `dominantColor`：主色调 hex（如 `#35607a`）
- `mediaKind`：`image`
- `category`：如 `nature`、`dark`

> **版权要求**：仅提交拥有合法免费使用授权（如 Unsplash / Pexels 免费许可）且完整保留原作者 `author` 与 `attributionUrl` 署名的图片，确保零版权风险。

---

## 2. L1 小组件上架（`registry/catalog.json`）

`registry/catalog.json`（`schemaVersion: 3`）是 OhMyTab 在线市场的统一目录。

### 2.1 声明式 YAML 蓝图上架

1. 参考 [声明式 YAML 小组件实战入门](./declarative-quickstart.md) 完成蓝图编写并本地自测。
2. 将 YAML 源文件放入 `registry/blueprints/<your-id>.yaml`。
3. 将对应的 JSON 对象登记到 `registry/catalog.json` 的 `declarativeWidgets` 数组中。

### 2.2 JS 沙箱小组件（Manifest v2）上架要求

根据 `scripts/validate-registry.mjs` 强校验规则，Manifest v2 条目必须满足：

- `schemaVersion`: 固定为 `2`
- `id`: 小写字母、数字与连字符（`2–48` 字符）
- `version`: 合法 Semver 版本号
- `name` / `description`: 必须同时提供 `en` 和 `zh` 双语文本
- `author`: 非空作者名
- `category`: 仅限 `productivity` / `developer` / `reading` / `time` / `finance` / `creative`
- `defaultSize`: 必须包含在 `supportedSizes` 内（仅限 `2x1` / `2x2` / `4x2` / `4x3`）
- `permissions` / URL：禁止原型污染键（`__proto__`、`constructor`、`prototype`），所有远程 URL 必须使用 `https://`，严禁 `localhost`、内网网段或裸 IPv4/IPv6 字面量

---

## 3. 提交前本地校验

```bash
pnpm validate:registry
```

确认输出 0 报错后即可提交 PR，CI 会自动复验。

---

## 4. 下一步

- 浏览可认领的新手任务：[分级新手任务池](../good-first-issues.md)
- 想贡献翻译或新增语言包：[国际化（i18n）与新增语种指南](../contributors/i18n-guide.md)
