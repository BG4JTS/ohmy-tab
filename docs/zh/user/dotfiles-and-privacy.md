---

title: Dotfiles 备份与隐私 FAQ
description: 了解 Dotfiles JSON 备份与跨设备迁移、omt2: 分享码自动脱敏机制、最小化可撤回权限以及本地数据完全重置指南。
---

# Dotfiles 备份与隐私 FAQ

OhMyTab 把你的所有个性化配置都收口为一份可读、可版本控制的 **Dotfiles JSON v2** 文档，并坚持零遥测、零后端、权限最小化的隐私设计。

> 完整的法律与隐私条款请查阅仓库根目录的 [`PRIVACY.md`](../../../PRIVACY.md)。  
> 全部内部存储键（`omt:*`）与运行时契约完整清单请查阅 [`docs/wiki/_generated/runtime-contracts.md`](../../wiki/_generated/runtime-contracts.md)。

---

## 1. Dotfiles JSON 导出与导入

在 **Theme Studio → Dotfiles** 标签页中：

- **导出**：点击「导出」会下载 `ohmytab.dotfiles.json` 文件，包含全部结构化配置，方便你存入 Git 仓库、iCloud 或 Obsidian 备份。
- **导入**：将 JSON 内容粘贴到文本框并点击导入。导入前会经过严格的 **Valibot Schema** 校验（`src/schemas/dotfiles.ts`），若字段不合法或存在语法错误会直接给出精确的路径报错，不会污染当前配置。

### 哪些配置会随 JSON 迁移？哪些留在本地？

| 会随 Dotfiles JSON 同步                                | 仅保留在当前设备本地（不随 JSON 迁移）                                            |
| :----------------------------------------------------- | :-------------------------------------------------------------------------------- |
| 主题范式、明暗模式、种子色、字体、L1/L2/L3 样式覆盖    | **L3 媒体库**：本地导入的 4K 图片、视频、`.pkg` 场景包与 Web 动态包二进制文件     |
| 桌面布局（`desktopItems`）、Dock 配置、快捷键覆盖      | 浏览器已授予的可选权限（`bookmarks` / `topSites` / `favicon` / 单域名 host 权限） |
| 搜索引擎列表、OmniBar 偏好、时钟与天气设置             | 浏览器在线搜索联想缓存与历史记录                                                  |
| 快捷链接、分组、便签、待办、番茄钟、倒计时、世界时钟   | L1 主题首帧同步快照（`localStorage`，会在新设备首次加载后自动重建）               |
| 壁纸源设置、画面调节参数、明暗模式联动与 Showcase 配置 | 各在线图源 API Key（安全起见按本机管理）                                          |

---

## 2. `omt2:` 分享码与自动安全净化机制

想把自己的整套桌面配置分享给朋友，但又不想暴露本机隐私设置？

- 点击 **Theme Studio → Dotfiles → 复制分享码**，即可生成以 **`omt2:`** 开头的紧凑 Base64URL 分享码。
- 导入时，将 `omt2:` 字符串粘贴进同一个输入框，系统会自动解码并按 `DotfilesSchema` 校验。

### 自动脱敏规则（`sanitizeDotfilesForShare`）

生成 `omt2:` 分享码时，OhMyTab 会**自动剥离或重置**以下敏感与仅限本机的字段：

1. **重置开发者选项（`developer`）**：强制恢复为关闭的默认安全状态，避免分享码意外帮他人开启调试或网络代理能力。
2. **清空局域网白名单（`ecosystem.lanAllowlist`）**：不会把你的内网地址或 NAS/家庭服务器域名泄露给他人。
3. **清空图片代理地址（`wallpaper.imageProxyBaseUrl`）**：避免泄露你的私人反代域名。
4. **过滤小组件私有本地键**：自动剔除各小组件 `instanceConfig` 中匹配以下前缀/名称的敏感键：`_private`、`_local`、`localKv`、`privateData`、`secret`、`token`、`apiKey`、`api_key`、`password`、`auth`，同时过滤原型链污染键（`__proto__`、`constructor`、`prototype`）。

> **只想分享外观？** 使用 **Theme Studio → 样式包** 复制 **`omt-style1:`** 样式码，导入方只会应用主题、令牌覆盖、点选样式与自定义 CSS，不会覆盖对方原有的快捷链接、便签、待办与布局。

---

## 3. 权限与隐私透明说明

### 默认安装权限（极简）

OhMyTab 安装时**仅**申请以下 2 项权限：

- **`storage`**：保存你的 L2 Dotfiles 配置。
- **`unlimitedStorage`**：支持在本机离线存储高分辨率图片、4K 视频与 `.pkg` 壁纸包，避免触碰默认配额上限。

### 可选权限（默认全部未授予）

以下权限全部位于 `optional_permissions` 中，**默认关闭，仅在你主动使用对应功能时按需弹窗申请**：

| 可选权限                                                  | 何时申请                                                                   | 怎么撤销                                          |
| :-------------------------------------------------------- | :------------------------------------------------------------------------- | :------------------------------------------------ |
| **`bookmarks`**                                           | 开启 OmniBar 书签联想或使用书签小组件时                                    | 随时在 **帮助中心（`?`）→ 排查与隐私** 中一键撤销 |
| **`topSites`**                                            | 添加并使用常访网站相关能力时                                               | 同上                                              |
| **`favicon`**                                             | 开启浏览器本地 Favicon 获取（`/_favicon/`）时                              | 同上                                              |
| **按单域名 `optional_host_permissions`（`https://*/*`）** | 仅当你为某个需要跨域请求的在线联想源、自定义壁纸源或声明式小组件接口授权时 | 同上，可逐个域名查看与撤销                        |

### 零遥测保证

- 无后端数据收集服务器。
- 无统计埋点、无广告 SDK、无崩溃上报、无追踪像素、无账号系统。
- 所有外发网络请求（如搜索联想、在线壁纸源、静态目录或你在小组件中手填的 RSS/JSON）均由你的浏览器**直接**发往目标服务，绝不经过开发者中转。

---

## 4. 本地数据存储位置与完全重置指南

OhMyTab 采用三层纯本地存储架构：

- **L1 缓存（`localStorage`）**：极简主题快照与引导状态，确保新标签页 `< 16ms` 零闪烁首帧渲染。
- **L2 配置（`chrome.storage.local`）**：完整 Dotfiles 配置与小组件设置。
- **L3 媒体（`IndexedDB` / `OPFS`）**：你主动导入的离线图片、视频、`.pkg` 场景与 Web 动态包。

### 如何重置？

- **仅恢复默认配置**（最快）：打开 **Theme Studio → Dotfiles**，点击底部 **「恢复默认设置」**。
- **仅急救样式**：如果只是自定义 CSS 导致界面异常，按 **`Alt+Shift+0`** 进入 Safe Style Mode，无需重置数据即可修复。
- **彻底删除所有本地数据**：在 `chrome://extensions`（Edge 为 `edge://extensions`）中移除 OhMyTab，或在浏览器站点设置中清除该扩展的全部存储数据。建议在操作前先导出 `ohmytab.dotfiles.json` 备份。

---

## 延伸阅读

- [5 分钟快速上手](./getting-started.md) — 安装、快捷键与日常高效技巧
- [壁纸引擎 3.0 与排障](./wallpapers.md) — 清理本地壁纸存储与性能说明
- [主题与自定义 CSS 手册](./styling-and-css.md) — Safe Style Mode 与 CSS 净化安全边界
- [架构与运行时契约（Wiki）](../../wiki/_generated/runtime-contracts.md) — 完整存储键（`omt:*`）与动作表
