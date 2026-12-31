---

title: OmniBar 搜索与命令面板
description: 掌握前缀切换搜索引擎、自定义搜索模板、本地检索、即时计算、隐私防泄露与完整 > 命令表。
---

# OmniBar 搜索与命令面板

位于新标签页中央的 **OmniBar** 不仅是网页搜索框，还集成了搜索引擎快速切换、网址直达、本地应用与书签检索、实时算式计算器和快捷命令面板。

---

## 1. 快速切换搜索引擎

在搜索框中输入预设前缀并按 **`Tab`** 或 **`Space`**，即可临时切换当前搜索引擎（不会改动你的默认引擎）：

| 前缀  | 搜索引擎   | 示例                                   |
| :---- | :--------- | :------------------------------------- |
| `g`   | Google     | `g` + `Space` + `webgpu tutorial`      |
| `b`   | Bing       | `b` + `Space` + `ohmy-tab`             |
| `ddg` | DuckDuckGo | `ddg` + `Space` + `privacy extensions` |
| `gh`  | GitHub     | `gh` + `Space` + `BG4JTS/ohmy-tab`     |
| `mdn` | MDN        | `mdn` + `Space` + `container query`    |

### 添加自定义搜索引擎

1. 按 `Alt+,` 打开 **主题与布局工坊** → **布局**。
2. 找到 **自定义搜索引擎** 区域。
3. 依次填写 **名称**、**前缀** 和 **搜索 URL 模板（含 `{query}`）**，例如：
   - Bilibili：`https://search.bilibili.com/all?keyword={query}`
   - 知乎：`https://www.zhihu.com/search?type=content&q={query}`
4. 点击 **添加引擎** 即可立即生效。

---

## 2. 本地检索、直达网址与新标签页打开

直接输入关键词时，下拉列表会优先帮你匹配本地内容：

1. **桌面应用图标**：你已添加到桌面的网站磁贴。
2. **快捷导航链接**：快捷导航小组件中保存的链接。
3. **浏览器书签**：仅在你主动授权 **书签（搜索与书签组件）** 可选权限后启用。

其他实用技巧：

- **直达网址**：直接输入 `github.com`、`localhost:3000` 或完整 `https://...` 地址即可跳转。
- **新标签页打开**：默认回车在当前页跳转；按 **`Ctrl+Enter`**（macOS `Cmd+Enter`）可在新标签页打开。你也可以在 **主题与布局工坊** → **布局** → **搜索框与问题补全** 中开启 **默认在新标签页打开搜索结果**。

---

## 3. 实时问题补全与隐私防泄露

前往 **主题与布局工坊** → **布局** → **搜索框与问题补全**，你可以：

- 随时开启或关闭 **开启实时问题补全**。
- 在 **补全数据源** 中选择 **跟随引擎**、Google、Bing、DuckDuckGo 或百度。
- 开启或关闭 **记录本地搜索历史**，或点击 **清空本地搜索历史**。

### 内置隐私保护机制

- **敏感词自动拦截**：当你误输入疑似 API Key 或令牌（例如 `sk-...`、`ghp_...`、`Bearer ...`、`AIza...`）时，搜索框会自动跳过联网补全请求，防止密钥外泄。
- **离线模式静默**：在输入 `=` 算式、`>` 命令或完整网址时，不会向外部联想服务发送任何请求。

---

## 4. `=` 内联计算器

- 在搜索框输入 `=` 加上任意算式（如 `= (1920 * 1080) / 1000000`），下方会实时显示计算结果。
- 常见纯算式（如 `256 * 12`、`15% * 400`）无需 `=` 前缀也会自动识别。
- 按下 **`Enter`** 即可直接把结果复制到剪贴板。

---

## 5. `>` 命令面板速查表

在搜索框输入 **`>`** 即可呼出命令面板，支持中英文关键词模糊匹配：

<!-- AUTO-DOCS:START:omnibar-commands:zh -->
| 指令               | 功能                          | 匹配关键词                                         |
| :----------------- | :---------------------------- | :------------------------------------------------- |
| `> zen`            | 切换到 Zen Bento 主题         | `zen bento default theme`                          |
| `> m3`             | 切换到 Material You (M3) 主题 | `m3 material you google theme`                     |
| `> terminal`       | 切换到 Terminal Mono 终端主题 | `terminal mono hacker theme`                       |
| `> dark`           | 切换到深色模式                | `dark mode night`                                  |
| `> light`          | 切换到浅色模式                | `light mode day`                                   |
| `> focus`          | 切换 Zen 专注模式             | `focus zen mode hide`                              |
| `> store`          | 添加到桌面                    | `store gallery widget add app 商店 组件 添加`      |
| `> studio`         | 打开主题工坊                  | `studio customize settings theme`                  |
| `> shortcuts`      | 查看快捷键速查表              | `shortcuts help keys`                              |
| `> help`           | 打开帮助中心                  | `help center faq privacy guide 帮助 文档 隐私`     |
| `> tour`           | 启动 30 秒界面导览            | `tour onboarding guide walkthrough 导览 引导`      |
| `> feedback`       | 反馈与脱敏诊断                | `feedback bug issue diagnostics 反馈 诊断 问题`    |
| `> debug`          | 切换开发者调试模式            | `debug inspector dev diagnostics 调试 诊断 开发者` |
| `> en` / `> zh` 等 | 切换界面语言为对应语种        | 依据已启用语言动态生成                             |
<!-- AUTO-DOCS:END:omnibar-commands:zh -->

---

## 延伸阅读

- [5 分钟快速上手](./getting-started.md) — 首次向导与桌面基础操作
- [桌面网格、图标与底部栏](./workspace-and-dock.md) — 自定义所有快捷键
