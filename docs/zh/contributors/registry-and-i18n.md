---

title: 市场投稿与多语言翻译指南
description: 零环境 L0 投稿配色种子、工作区模板、精选壁纸、社区小组件上架流程，以及新增语言包与 i18n 门禁完整教程。
---

# 市场投稿与多语言翻译指南

即使你不熟悉 React 或 TypeScript，也可以通过 **L0 内容投稿**（配色预设、精选壁纸、工作区模板）或 **多语言翻译** 直接为 OhMyTab 贡献价值。

---

## 1. 零环境 L0 投稿：`registry/`

所有市场静态数据都集中在仓库的 `registry/` 目录下，提交后由 `scripts/validate-registry.mjs`（`pnpm validate:registry`）自动校验安全性与格式规范。

### 1.1 配色种子与工作区模板（`registry/presets.json`）

`registry/presets.json` 包含两类内容：

- **`themeSeeds`**（配色种子）：
  - `id`：唯一标识（如 `seed-kyoto-matcha`）
  - `name`：双语名称 `{ en, zh }`
  - `paradigm`：`zen-bento` / `material-you-m3` / `terminal-mono`
  - `seedColor`：十六进制种子色（如 `#52794A`）
  - `tags`：风格标签数组（如 `["nature", "m3"]`）
- **`workspaceTemplates`**（工作区模板）：
  - `id`：唯一标识（如 `ws-daily-fun`）
  - `name` / `description`：双语对象 `{ en, zh }`
  - `paradigm`：推荐设计范式
  - `widgets`：组合列表，每项指定 `{ widgetId, size }`（`size` 仅限 `2x1` / `2x2` / `4x2` / `4x3`）

### 1.2 精选壁纸（`registry/wallpapers-curated.json`）

每条 `items` 记录需要包含：

- `id`：唯一标识（如 `reg-wp-yosemite`）
- `provider`：来源标识（如 `unsplash`、`pexels`、`wallhaven`）
- `title` 与 `author`：标题与原作者署名
- `attributionUrl`：作品原页面 `https://` 链接
- `thumbUrl` 与 `fullUrl`：缩略图与高清原图 `https://` 链接（禁止私有/局域网 IP）
- `resolution`：如 `2560×1440` 或 `3840×2160`
- `dominantColor`：主色调 hex（如 `#35607a`）
- `mediaKind`：如 `image`
- `category`：如 `nature`、`dark`

> **版权要求**：仅提交拥有合法免费使用授权（如 Unsplash / Pexels 免费许可）且保留原作者 `author` 与 `attributionUrl` 署名的图片，确保零侵权风险。

---

## 2. 社区小组件上架：`registry/catalog.json`

`registry/catalog.json`（`schemaVersion: 3`）是 OhMyTab 在线市场的统一目录。

### 2.1 声明式蓝图上架

1. 按 [declarative-widgets.md](./declarative-widgets.md) 完成 YAML 蓝图并通过自测。
2. 将蓝图源文件放入 `registry/blueprints/<your-id>.yaml`。
3. 将对应的 JSON 对象加入 `registry/catalog.json` 的 `declarativeWidgets` 数组。

### 2.2 沙箱小组件（Manifest v2）校验要点

根据 `scripts/validate-registry.mjs`，Manifest v2 条目必须满足：

- `schemaVersion`: 固定为 `2`
- `id`: 小写字母、数字与连字符（`2–48` 字符）
- `version`: 合法 Semver 版本号
- `name` / `description`: 必须同时提供 `en` 和 `zh` 双语文本
- `author`: 非空作者名
- `category`: 仅限 `productivity` / `developer` / `reading` / `time` / `finance` / `creative`
- `defaultSize`: 必须包含在 `supportedSizes` 内（仅限 `2x1` / `2x2` / `4x2` / `4x3`）
- `permissions` / URL：禁止原型污染键（`__proto__`、`constructor`、`prototype`），所有远程 URL 必须使用 `https://`，严禁 `localhost`、内网网段或裸 IPv4/IPv6 字面量

### 2.3 本地校验命令

提交 PR 前务必运行：

```bash
pnpm validate:registry
```

---

## 3. 多语言翻译与新增语言包

OhMyTab 当前内置 `en-US` 与 `zh-CN`（定义在 `src/i18n/registry.ts`），所有翻译按命名空间拆分为轻量 TypeScript 字典，避免无关文案进入首屏冷启动包体。

### 3.1 9 个命名空间分工

`scripts/i18n-audit-gate.mjs` 强制检查以下命名空间：

| 命名空间       | 加载策略         | 适用范围                                                                                 |
| :------------- | :--------------- | :--------------------------------------------------------------------------------------- |
| `core`         | **首屏同步加载** | 极简通用词条、关键错误提示（受严格预算限制：**最多 80 个 key**，原始体积 **<= 4.5 KB**） |
| `desktop`      | 懒加载           | 桌面网格、Dock、右键菜单与快捷操作                                                       |
| `studio`       | 懒加载           | Theme Studio 配置抽屉与 Dotfiles 导出/导入                                               |
| `style-editor` | 懒加载           | 样式实验室、点选编辑与 Pro CSS Studio                                                    |
| `wallpaper`    | 懒加载           | 壁纸引擎、图库弹窗、在线源与本地壁纸包                                                   |
| `store`        | 懒加载           | 小组件市场、安装/更新与声明式编辑器                                                      |
| `widgets`      | 懒加载           | 各内置小组件界面文案                                                                     |
| `debug`        | 懒加载           | `DebugInspector` 调试面板                                                                |
| `help`         | 懒加载           | 帮助中心与快捷键说明                                                                     |

### 3.2 新增一种语言（如 `ja-JP`）

1. **运行脚手架命令**（从 `en-US` 复制 9 个命名空间并自动重写导出前缀）：

```bash
pnpm new:locale ja-JP
```

2. **在 `src/i18n/registry.ts` 中注册**：
   - 向 `LOCALE_REGISTRY` 添加语言元数据（`code`、`label`、`nativeLabel`、`fallbackChain`、`commandId`、`commandKeywords`）。
   - 向 `SUPPORTED_LOCALES` 数组追加 `'ja-JP'`。
3. **在 `src/i18n/runtime.ts` 中挂载懒加载器**：
   - 按终端打印的指引，将新语言的命名空间动态 `import()` 填入 `NAMESPACE_LOADERS`，并在 `loadedDicts` 初始化 `{}`。
4. **（可选）浏览器商店元数据**：
   - 在 `public/_locales/<locale>/messages.json`（如 `ja_JP`）添加扩展名称与简介（注意目录名使用下划线）。

### 3.3 翻译维护与 `pnpm audit:i18n` 工作流

日常新增文案或同步缺失键时：

```bash
# 扫描所有语言包缺失的键、占位符一致性、死 key 与 core 体积预算
pnpm audit:i18n

# 自动向缺失键的语言文件追加 "TODO: <en-US 原文>" 占位条目
pnpm audit:i18n --fix

# 严格模式：发现未翻译的 TODO 占位即报错
pnpm audit:i18n --strict-todo
```

提交前请运行：

```bash
pnpm audit:i18n && pnpm typecheck && pnpm check
```

---

## 4. 相关阅读

- [声明式 YAML 小组件开发指南](./declarative-widgets.md)
- [架构导览与首个 PR 实战](./architecture-tour.md)
- [CONTRIBUTING.md](../../../CONTRIBUTING.md)
- [good-first-issues.md](../../good-first-issues.md)
