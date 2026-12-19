# Privacy Policy / 隐私政策

**Last updated / 最后更新：2026-12-19**  
**Project / 项目：** [OhMyTab](https://github.com/BG4JTS/ohmy-tab) (`GPL-3.0-or-later`)

---

## English

### 1. Zero Data Collection & Zero Telemetry

OhMyTab is an open-source, privacy-first New Tab extension for Chrome and Microsoft Edge. We **do not** operate any backend server that collects user data, and the extension contains **no analytics, telemetry, crash beacons, advertising SDKs, trackers, or account systems**.

### 2. Local Storage Only

All of your preferences and workspace data remain strictly on your device:

- **`localStorage` (L1 Cache):** Minimal theme snapshot, locale preference, and onboarding status for instant zero-FOUC startup.
- **`chrome.storage.local` (L2 Settings):** Your Dotfiles configuration (theme, layout, shortcuts, notes, todos, and widget settings).
- **`IndexedDB` / `OPFS` (L3 Media):** Offline 4K images, videos, and `.pkg` wallpaper scene packs imported by you.

None of this data is ever uploaded to the developer.

### 3. Optional Direct Network Requests

OhMyTab only makes outbound requests when you **explicitly enable or trigger** a feature. Requests go **directly** from your browser to the chosen third-party service (never proxied through us):

- **Live Search Suggestions:** Google, Bing, DuckDuckGo, or Baidu (with built-in sensitive-query filtering that blocks likely tokens/keys).
- **Online Wallpaper Providers:** Bing Daily, Unsplash, Wallhaven, NASA, Wikimedia, Pexels, or a custom HTTPS URL you supply.
- **Static Marketplace & Catalogs:** GitHub Pages (`bg4jts.github.io`) or jsDelivr mirrors for widget/wallpaper catalogs.
- **Declarative Widget Data Sources:** Any RSS, Atom, iCal, or JSON URL you manually configure inside a widget.

### 4. Minimal & Revocable Permissions

- **Required on install:** Only `storage` and `unlimitedStorage` (for local settings and offline wallpaper media).
- **Optional (disabled by default):** `bookmarks`, `topSites`, `favicon`, and per-domain `optional_host_permissions` (`https://*/*`). These are requested only when you opt in to the corresponding feature and can be viewed or revoked anytime inside **Help Center (`?`) → FAQ & Privacy**.

### 5. Data Export & Deletion

- Export or back up your configuration anytime via **Theme Studio → Dotfiles** (`JSON` or sanitized `omt2:` share code).
- Uninstall OhMyTab (or clear extension storage in browser settings) to permanently delete all locally stored data.

### 6. Contact

For privacy questions or security reports, please open a [GitHub Issue](https://github.com/BG4JTS/ohmy-tab/issues) or use [GitHub Security Advisories](https://github.com/BG4JTS/ohmy-tab/security/advisories).

---

## 简体中文

### 1. 零数据收集与零遥测

OhMyTab 是一款开源、隐私优先的 Chrome 与 Microsoft Edge 新标签页扩展。我们**不运营**任何用于收集用户数据的后端服务器，扩展内**不包含**任何统计埋点、遥测脚本、崩溃上报、广告 SDK、追踪像素或账号体系。

### 2. 纯本地存储

你的全部设置与工作区数据仅保存在本机浏览器中：

- **`localStorage`（L1 缓存）：** 用于首帧 `< 16ms` 零闪烁渲染的轻量主题快照、语言偏好与入门引导状态。
- **`chrome.storage.local`（L2 配置）：** 你的 Dotfiles 配置（主题、布局、快捷键、便签、待办及小组件设置）。
- **`IndexedDB` / `OPFS`（L3 媒体）：** 你主动导入的离线 4K 图片、视频与 `.pkg` 动态壁纸包。

以上数据绝不会上传至开发者。

### 3. 可选的第三方直连请求

仅当你**主动启用或触发**相关功能时，浏览器才会**直接**向你选定的第三方服务发起请求（绝不经过开发者中转）：

- **搜索联想：** Google、Bing、DuckDuckGo 或 Baidu（内置敏感词拦截，自动阻止疑似 Token / API Key）。
- **在线壁纸源：** Bing 每日壁纸、Unsplash、Wallhaven、NASA、Wikimedia、Pexels 或你自填的 HTTPS 地址。
- **静态目录：** GitHub Pages (`bg4jts.github.io`) 或 jsDelivr 镜像，用于读取组件与壁纸目录。
- **声明式小组件数据源：** 你在组件中手动配置的 RSS / Atom / iCal / JSON 接口地址。

### 4. 最小化且可随时撤销的权限

- **安装默认权限：** 仅包含 `storage` 与 `unlimitedStorage`（用于本地配置与离线壁纸存储）。
- **可选权限（默认全部未授予）：** `bookmarks`、`topSites`、`favicon` 及按单域名申请的 `optional_host_permissions`（`https://*/*`）。仅在你主动开启对应功能时申请，且可随时在 **帮助中心（`?`）→ 排查与隐私** 中查看或一键撤销。

### 5. 数据导出与删除

- 随时可在 **Theme Studio → Dotfiles** 导出 `JSON` 备份或生成脱敏的 `omt2:` 分享码。
- 卸载 OhMyTab（或在浏览器扩展设置中清除存储）即可永久删除全部本地数据。

### 6. 联系方式

如有隐私问题或安全漏洞反馈，请通过 [GitHub Issues](https://github.com/BG4JTS/ohmy-tab/issues) 或 [GitHub Security Advisories](https://github.com/BG4JTS/ohmy-tab/security/advisories) 联系我们。
