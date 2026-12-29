---

title: 5 分钟快速上手
description: 安装 OhMyTab、掌握 OmniBar 2.0 搜索与命令面板、Bento 网格拖拽、快捷键与 Zen / Showcase 沉浸模式。
---

# 5 分钟快速上手

OhMyTab 是一款开源（`GPL-3.0-or-later`）、零追踪、极致轻量的 Chrome 与 Microsoft Edge 新标签页扩展。它以 **Zen Bento** 为默认设计语言，内置多范式主题引擎、壁纸引擎 3.0 与声明式 Bento 小组件。

> **隐私承诺**：安装后仅申请 `storage` 与 `unlimitedStorage` 两项基础本地存储权限，零遥测、零账号体系。详见 [Dotfiles 备份与隐私 FAQ](./dotfiles-and-privacy.md)。

---

## 1. 安装与首次配置

### 从扩展商店安装（推荐）

- **Google Chrome**：在 Chrome 应用商店搜索 **OhMyTab** 并点击「添加至 Chrome」。
- **Microsoft Edge**：在 Microsoft Edge 加载项商店搜索 **OhMyTab** 并点击「获取」。

安装后打开任意新标签页，即可进入首次引导。你可以随时通过底部 Dock 的 **?**（或按下 `?` 键）打开帮助中心，重新查看引导或交互导览。

### 本地未打包加载（开发者 / 尝鲜用户）

1. 从 [GitHub Releases](https://github.com/BG4JTS/ohmy-tab/releases) 下载最新构建包并解压（或自行克隆仓库执行 `pnpm build`）。
2. 打开浏览器扩展管理页：`chrome://extensions`（Edge 为 `edge://extensions`）。
3. 开启右上角「开发者模式」。
4. 点击「加载已解压的扩展程序」，选择包含 `manifest.json` 的构建目录（本地构建为 `.output/chrome-mv3/`）。

---

## 2. OmniBar 2.0 高效用法

OmniBar 位于新标签页中央，集**搜索引擎切换、直达网址、本地检索、命令面板与内联计算器**于一体。

### 搜索引擎前缀切换

输入预设前缀并按下 `Tab` 或 `Space`，即可临时切换当前搜索引擎（不改变默认引擎）：

| 前缀  | 搜索引擎   | 示例                                   |
| :---- | :--------- | :------------------------------------- |
| `g`   | Google     | `g` + `Space` + `webgpu tutorial`      |
| `b`   | Bing       | `b` + `Space` + `ohmy-tab`             |
| `ddg` | DuckDuckGo | `ddg` + `Space` + `privacy extensions` |
| `gh`  | GitHub     | `gh` + `Space` + `BG4JTS/ohmy-tab`     |
| `mdn` | MDN        | `mdn` + `Space` + `container query`    |

你也可以在 **Theme Studio** 中自定义默认引擎与新增/编辑引擎列表（最多 16 个）。

### 本地快捷链接、应用与书签即时检索

直接输入关键词时，OmniBar 会自动在下拉列表中匹配：

1. **桌面应用磁贴**（`desktopItems` 中的 `app` 项）
2. **快捷链接**（`quickLinks`）
3. **浏览器书签**（仅在你主动授权可选权限 `bookmarks` 后生效，本地缓存 60 秒）

同时支持**直达网址**（如 `github.com`、`localhost:3000` 或完整 `https://...` URL）与**搜索历史**。

### 在线搜索联想与隐私过滤

开启在线联想后，支持 `auto` / `google` / `bing` / `duckduckgo` / `baidu` 联想源，并具备：

- **敏感词自动拦截**：疑似 API Key / Token（如 `sk-...`、`ghp_...`、`Bearer ...`、`AIza...`、JWT）的输入不会发往任何联想服务。
- **自动回退与缓存**：主联想源超时或被拦截时自动回退至 Bing OpenSearch，结果在本地 LRU 缓存 5 分钟（最多 64 条）。
- 联想输入在 `=`、`>` 或直达网址模式下自动静默，不发起网络请求。

### `>` 命令面板

输入 `>` 即可打开快捷命令面板，支持中英文模糊匹配：

| 关键词示例                         | 功能                                                            |
| :--------------------------------- | :-------------------------------------------------------------- |
| `> zen` / `> m3` / `> terminal`    | 一键切换设计范式（Zen Bento / Material You M3 / Terminal Mono） |
| `> dark` / `> light`               | 切换深色 / 浅色模式                                             |
| `> focus`                          | 开关 Zen 专注模式                                               |
| `> store` / `> 添加`               | 打开组件与应用商店（Gallery）                                   |
| `> studio`                         | 打开 Theme Studio 设置面板                                      |
| `> shortcuts`                      | 打开快捷键与帮助中心                                            |
| `> help` / `> tour` / `> feedback` | 打开帮助中心、启动交互导览或进入诊断反馈页                      |
| `> debug`                          | 切换 Debug Inspector 诊断面板                                   |
| `> en` / `> zh` 等                 | 切换界面语言                                                    |

### `=` 内联计算器

- 输入 `=` 加数学表达式（如 `= (1920 * 1080) / 1000000`）即可实时计算结果。
- 常见纯算术表达式（如 `256 * 12`、`15% * 400`）无需前缀也会自动识别并提示结果（不会误判年份日期如 `2026-12-29`）。

### 新标签打开

- 默认回车在当前页跳转；按 `Ctrl+Enter`（macOS 为 `Cmd+Enter`）可在新标签页打开，也可在 OmniBar 配置中将默认行为改为新标签打开。

---

## 3. Bento 网格与悬浮 Dock

### Bento 网格编辑模式

按下 `Alt+L`（或点击 Dock 的编辑按钮）进入桌面编辑模式：

- **拖拽重排**：按住任意磁贴或小组件卡片即可拖拽调整顺序（基于 Pointer + FLIP 平滑动画）。
- **键盘重排**：编辑模式下聚焦磁贴，使用方向键（`←` / `↑` / `→` / `↓`）即可前后移动。
- **尺寸切换**：右键点击小组件或在卡片控制中循环切换尺寸（`2x1` → `2x2` → `4x2` → `4x3`）。每个组件都会通过双轴容器查询自动适配密度。
- **添加与移除**：按下 `Alt+A` 打开组件/应用商店，支持一键添加内置小组件、网页快捷应用或导入自定义蓝图；右键菜单或编辑角标可移除项目。
- **退出编辑**：再次按下 `Alt+L` 或按下 `Esc`。

### 悬浮 Dock 自定义

底部悬浮 Dock 默认包含商店、编辑布局、白噪音（BGM）、Zen 模式、M3 切换、Showcase 赏画、壁纸中心、点选样式、快捷键与 Theme Studio 共 10 个快捷入口。

在 **Theme Studio** 中可以自定义 Dock 的：

- **可见性**：始终显示（`always`）/ 自动隐藏（`auto-hide`）/ 完全隐藏（`hidden`）
- **位置**：底部居中（`bottom-center`）/ 左下（`bottom-left`）/ 右下（`bottom-right`）
- **密度**：舒适（`comfortable`）/ 紧凑（`compact`）
- **项目增减**：按需勾选要保留的入口按钮

---

## 4. 快捷键速查与沉浸模式

### 默认快捷键一览

所有快捷键均可在 **Theme Studio** 中覆盖或清空（浏览器保留快捷键如 `Ctrl+W`、`Ctrl+T`、`Ctrl+L`、`Ctrl+R` 等不可覆盖）。

| 快捷键                    | 功能                                 | 说明                            |
| :------------------------ | :----------------------------------- | :------------------------------ |
| `Ctrl+K`（macOS `Cmd+K`） | 聚焦 OmniBar 搜索框                  | 在输入框内也可触发              |
| `/`                       | 快捷搜索                             | 非输入状态下聚焦 OmniBar        |
| `Alt+Z`                   | 开关 Zen 专注模式                    | 隐藏冗余组件，专注当下          |
| `Alt+W`                   | 锁定/退出 Showcase 赏画模式          | 隐藏界面元素欣赏壁纸            |
| `Alt+A`                   | 打开组件与应用商店                   | 添加/管理桌面内容               |
| `Alt+L`                   | 切换桌面编辑模式                     | 拖拽重排与尺寸调整              |
| `Alt+M`                   | 快速切换 Zen Bento ↔ Material You M3 | 即时体验 HCT 动态取色           |
| `Alt+E`                   | 开关 L2 点选样式编辑器               | 点击任意部件即时改样式          |
| `Alt+Shift+C`             | 打开 L3 Pro CSS Studio               | 编写自定义 CSS                  |
| `Alt+Shift+0`             | 开关 Safe Style Mode                 | 样式改乱后的一键急救开关        |
| `Alt+B`                   | 打开壁纸中心                         | 切换壁纸源与画面参数            |
| `Alt+,`                   | 打开 Theme Studio                    | 主题、布局、Dotfiles 与语言设置 |
| `?`                       | 打开快捷键与帮助中心                 | 非输入状态下触发                |
| `Alt+Shift+D`             | 开关 Debug Inspector                 | 查看令牌、存储与日志            |
| `Esc`                     | 关闭当前弹窗/面板或退出编辑模式      | 通用返回键                      |

### Zen 专注模式（`Alt+Z`）

一键隐藏桌面上的非核心组件，只保留清爽的时间、搜索栏与柔和背景，适合写作、阅读或深度专注时使用。

### Showcase 赏画模式

让你把新标签页变成一块纯净的动态画框，支持多种触发方式：

- **按键锁定**：`Alt+W`（锁定后不会因鼠标轻微晃动退出，按 `Alt+W` 或 `Esc` 退出）。
- **双击空白桌面**：在非按钮、非卡片、非弹窗的空白区域双击进入/退出。
- **长按空格快览（Quick Look）**：在非输入状态长按 `Space` 超过 **350ms** 预览纯画布，松开即刻恢复。
- **空闲自动进入**：在壁纸设置中开启 Showcase 并配置 `autoIdleSeconds`（仅在页面可见、无弹窗、非编辑状态且未聚焦输入框时计时）。
  - 闲置触发的赏画模式下，**移动鼠标超过 12px** 或**直接敲击任意字符**即可退出，且首个字符会自动透传至 OmniBar 搜索框，不打断思路。

---

## 延伸阅读

- [壁纸引擎 3.0 与排障](./wallpapers.md) — 7 种壁纸源、明暗联动、`.pkg` 2D 场景兼容矩阵与黑屏排障
- [主题与自定义 CSS 手册](./styling-and-css.md) — 三套设计范式、三层渐进式样式自定义与实用 CSS 配方
- [Dotfiles 备份与隐私 FAQ](./dotfiles-and-privacy.md) — 备份导出、`omt2:` 分享码、权限透明说明与重置指南
