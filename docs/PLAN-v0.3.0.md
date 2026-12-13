# OhMyTab v0.3.0 — 底层性能优化、壁纸引擎 2.0 与线上组件市场架构计划

> **阶段定位**：在完成 v0.2.3 UI 表现层收敛与 9 层质量门禁之后，面向生态规模化的下一个里程碑版本。
> **核心目标**：先通过包体瘦身与存储/渲染优化解除 `198.76 / 200 KB` 预算瓶颈，再依次落地 **壁纸引擎 2.0（全源画廊 + 实时桌面预览 + OPFS 多条目库）**、**本地动态壁纸包兼容层（Video + Web 隔离沙箱 + 明文预览图，零侵权/不碰 `.pkg`）** 与 **MV3 合规的线上组件市场（GitHub 静态 JSON + 本地声明式模板引擎 + 安全 Iframe 嵌入）**。

---

## 1. 现状诊断与优化台账 (Optimization Ledger)

基于当前实测构建审计（`node scripts/quality-gate.mjs`）与核心源码巡检，梳理出以下 7 项结构性优化与演进痛点：

| 编号     | 类别       | 现状问题与实测锚点                                                                                                                                           | 根因与影响                                                                                                                |
| :------- | :--------- | :----------------------------------------------------------------------------------------------------------------------------------------------------------- | :------------------------------------------------------------------------------------------------------------------------ |
| `OPT-01` | 包体红线   | 总代码已达 **`198.76 / 200 KB`** gzip（仅剩 `1.24 KB` 余量），总包 **`212.47 / 215 KB`**，首屏入口 **`33.42 / 35 KB`**                                       | `@phosphor-icons/react` 为每个图标打包全部 6 套字重（`thin/light/regular/bold/fill/duotone`），全局浪费约 `25–35 KB` gzip |
| `OPT-02` | 首屏负担   | [src/i18n/messages.ts](../src/i18n/messages.ts) 将中英双语 582 行（含大量低频 Studio/Store 文案）全量打入首屏 `newtab` chunk                                 | 单语用户首屏被迫解析另一语种及低频弹窗文案，占用约 `5–8 KB` gzip                                                          |
| `OPT-03` | 存储 I/O   | [src/stores/use-settings-store.ts](../src/stores/use-settings-store.ts) 无写入防抖，笔记按键/滑块拖动每次触发全量 Dotfiles 序列化写入 `chrome.storage.local` | 频繁大对象写入造成卡顿，且缺少 `chrome.storage.onChanged` 跨新标签页实时同步                                              |
| `OPT-04` | 媒体能耗   | [src/components/WallpaperBackdrop.tsx](../src/components/WallpaperBackdrop.tsx) 本地 `<video>` 未监听 `visibilitychange` 与 `prefers-reduced-motion`         | 后台标签页持续视频解码消耗 GPU 与电量；本地壁纸仅单槽位（`active`），上传即覆盖                                           |
| `OPT-05` | 多实例隔离 | `DesktopWidgetItem` 缺少 `instanceConfig`，同类多实例小组件共享全局状态切片                                                                                  | 无法独立配置多个天气城市、多个自定义数据源卡片                                                                            |
| `OPT-06` | 壁纸体验   | [src/utils/wallpaper-services.ts](../src/utils/wallpaper-services.ts) 必应仅支持单日盲切、在线源仅 5 张写死 Unsplash URL、无缩略图预览与在线 M3 取色         | 窄抽屉内无法沉浸浏览/预览壁纸，且缺乏多源搜索与自动轮换                                                                   |
| `OPT-07` | 组件扩展   | [src/components/widget-store-catalog.ts](../src/components/widget-store-catalog.ts) 应用与组件全量硬编码打包在扩展内                                         | 后续新增组件/精选应用将导致包体线性膨胀且每次上新都需发版审核                                                             |

---

## 2. v0.3.0 目标架构蓝图

```mermaid
flowchart TB
    subgraph Registry["线上静态 Registry (GitHub Repo + Pages / jsDelivr)"]
        R1["catalog.json<br/>组件清单 / 精选应用 / 工作区配方"]
        R2["wallpapers-curated.json<br/>Unsplash / Wallhaven / Pexels 精选"]
        R3["bing-daily.json<br/>GitHub Actions 每日同步 8 天壁纸"]
        R4["widgets/*.json<br/>声明式组件 & 安全 Iframe 嵌入清单"]
    end

    subgraph Extension["OhMyTab MV3 Extension (必需权限: storage, unlimitedStorage)"]
        subgraph Boot["首屏冷启动层 (<= 32 KB gzip)"]
            B1["boot.js (<= 1.5 KB) L1 同步零闪烁"]
            B2["NewTabApp + Clock + OmniBar + i18n Core"]
            B3["WallpaperBackdrop (图片 / Video / Live / Pack Sandbox)"]
        end

        subgraph LazyUI["按需懒加载中心 (首屏 0 KB 增量)"]
            U1["WallpaperGalleryModal<br/>全源浏览 · 搜索 · 实时桌面预览 · 本地包导入"]
            U2["WidgetGalleryModal<br/>内置组件 · 声明式组件 · Web嵌入 · 精选应用"]
            U3["ThemeStudioDrawer<br/>外观 · 快捷壁纸 · 布局 · Dotfiles"]
        end

        subgraph Runtime["安全运行时内核 (零 RCE)"]
            E1["Declarative Widget Engine<br/>feed-list / metric-grid / progress-card"]
            E2["Safe Embed Widget<br/>sandboxed https iframe"]
            E3["pack-sandbox.html (MV3 sandbox)<br/>本地 Web 动态壁纸包隔离运行"]
        end

        subgraph Storage["L1 / L2 / L3 分级存储"]
            S1["L1 localStorage: 主题快照 + 语种 + 轻缓存"]
            S2["L2 browser.storage.local: 300ms 防抖 + 跨Tab同步"]
            S3["L3 IndexedDB + OPFS: 多壁纸库 / 视频流 / 本地动态包"]
        end
    end

    Registry -. "按需 fetch + ETag 缓存 (纯 JSON，零 RCE)" .-> LazyUI
    U1 --> Storage
    U1 --> B3
    U2 --> E1
    U2 --> E2
    B3 --> E3
    Storage --> Boot
```

---

## 3. 核心架构与合规红线（已锁定）

1. **MV3 权限最小化原则不变**：
   - `manifest.permissions` 始终仅保留 `["storage", "unlimitedStorage"]`，严禁强制 `host_permissions` 或 `content_scripts`。
   - 为支持 Wallhaven 实时搜索、自定义 RSS/JSON 声明式数据源及无 CORS 头接口直连，引入按需触发的 `optional_host_permissions`（仅在用户主动点击启用对应来源时弹窗授权）。
2. **线上市场零远程代码执行（无 RCE）**：
   - 严禁从网络拉取并执行第三方 JS/React 代码。
   - 采用 **GitHub 静态 JSON + jsDelivr/Pages 双路 CDN** 托管纯数据清单（先在主仓 `registry/` 目录孵化，预留可配置 `registryBaseUrl` 随时可独立拆仓），由扩展内建的安全声明式渲染引擎与受控 `https://` 沙箱 `<iframe>` 渲染。
3. **本地动态壁纸包法律与版权安全边界**：
   - **商标中立**：UI、代码与商店描述一律采用中立命名（「本地动态壁纸包导入 · 兼容 `project.json` 格式」），不使用任何第三方品牌 Logo，并注明非官方兼容关系。
   - **纯本地播放器定位**：仅通过浏览器文件选择器离线读取用户本机已有文件，**严禁托管/搬运/下载创意工坊素材**。
   - **严禁逆向专有格式**：只解析明文开放格式（明文 `project.json`、MP4/WebM 视频、明文 `preview.jpg/gif`、本地 HTML/WebGL），**完全不触碰、不逆向 `.pkg` 专有闭源容器**。
   - **隔离沙箱与极简体积**：通过 `manifest.sandbox = { pages: ['pack-sandbox.html'] }`（独立 `null` 源，无法访问 `chrome.*` API、Cookie 或主页面 DOM）运行本地 Web 壁纸；纯原生 Web API 实现，整个兼容模块约 `~5 KB` gzip 且 **首屏 0.00 KB 增量**。
4. **分级包体预算门禁**：
   - **首屏冷启动更严格**：`boot.js <= 1.5 KB` raw、`newtab` entry JS 收紧至 `<= 32 KB` gzip；
   - **按需懒加载模块分级**：总代码上限调整至 `<= 250 KB` gzip、总包体 `<= 270 KB` gzip，并新增 `newtab.html` 零 `modulepreload` 隔离断言（禁止预加载 `m3-color-engine`、`WallpaperGalleryModal`、`pack-importer`、`DeclarativeWidget`）。

---

## 4. 四阶段实施清单 (Phased Execution Backlog)

### Phase 1 — 底层性能优化与包体解套

> 目标：冷启动入口 JS 降至 `<= 26 KB` gzip，总代码降至 `<= 165 KB` gzip，消除存储抖动与跨标签页撕裂。

- **`V030-P1-01` Phosphor Icons 构建期按需字重裁剪**：在 [wxt.config.ts](../wxt.config.ts) 新增 `prunePhosphorWeights()` Vite 插件，裁剪 `@phosphor-icons/react/dist/defs/*.es.js` 中未使用的字重条目（预期节省 `25–35 KB` gzip）。
- **`V030-P1-02` i18n 按语种与场景分包**：拆分 `src/i18n/messages.ts` 为 `messages-en.ts` / `messages-zh.ts` 及低频弹窗字典模块，结合 L1 语种缓存按需加载，预计首屏再降 `5–8 KB` gzip。
- **`V030-P1-03` 存储写入防抖与跨标签页同步**：改造 [src/stores/use-settings-store.ts](../src/stores/use-settings-store.ts) 为 300ms 防抖写入 + `pagehide` / `visibilitychange` 兜底刷盘，并监听 `chrome.storage.onChanged`（Web 环境 `window.storage`）同步多标签页状态与主题。
- **`V030-P1-04` 多实例配置与视频后台休眠**：
  - 在 [src/schemas/dotfiles-defaults.ts](../src/schemas/dotfiles-defaults.ts) 与 [src/schemas/dotfiles.ts](../src/schemas/dotfiles.ts) 为 `DesktopWidgetItem` 新增 Valibot 强校验的 `instanceConfig` 字段，新增 `updateDesktopWidgetConfig(itemId, patch)`；
  - 在 [src/components/WallpaperBackdrop.tsx](../src/components/WallpaperBackdrop.tsx) 为 `<video>` 接入 `visibilitychange` 自动 pause/play 与 `prefers-reduced-motion` 遵守，并接入非持久化临时预览覆盖层。
- **`V030-P1-05` 预算门禁分级升级**：更新 [scripts/quality-gate.mjs](../scripts/quality-gate.mjs) 至分级预算（首屏 `<= 32 KB`、总代码 `<= 250 KB`、总包 `<= 270 KB`）及懒加载模块零 `modulepreload` 断言。

---

### Phase 2 — 壁纸引擎 2.0（全源接入、沉浸实时预览中心 & OPFS 本地库）

> 目标：打造支持 6+ 在线源、个人 API Key 无限搜索、实时全屏桌面预览、全源 M3 取色联动与多条目 OPFS 本地库的专业壁纸引擎。

- **`V030-P2-01` 统一壁纸适配器层 (`src/wallpapers/`)**：
  - 定义统一模型 `WallpaperItem`（`id`, `provider`, `title`, `author`, `attributionUrl`, `thumbUrl`, `fullUrl`, `resolution`, `dominantColor`, `mediaKind`）；
  - 实现 5 个独立源适配器：`bing-provider.ts`（最近 8 天画廊、多区域 `zh-CN/en-US/ja-JP`、1080p/UHD 4K、Registry 镜像 + 备用兜底）、`unsplash-provider.ts`（免 Key 多分类精选 + 个人 Access Key 全站搜索）、`wallhaven-provider.ts`（免 Key 精选 4K/动漫榜 + `optional_host_permissions` 按需授权实时搜索 + 个人 API Key，默认 `purity=100` SFW）、`nasa-wikimedia-provider.ts`（NASA APOD 与 Wikimedia Commons POTD，原生 CORS）、`pexels-provider.ts`（精选合集 + 个人 Key 搜索图片/短视频壁纸）。
- **`V030-P2-02` L3 多条目本地壁纸库 (`src/storage/wallpaper-db.ts`)**：
  - 升级 IndexedDB `omt-media-db` 至 v2，保存多条目元数据与缩略图 Blob；
  - 大文件（`> 2 MB` 视频/动态包）优先写入浏览器 **OPFS**，不支持环境无缝回退 IndexedDB，支持收藏在线壁纸、管理列表、查看占用空间与单条删除。
- **`V030-P2-03` 全源 M3 自动取色 (`src/themes/wallpaper-quantizer.ts`)**：
  - 新增 `extractSeedColorFromUrl(url, fallbackHex?)`，通过 `crossOrigin="anonymous"` 执行 `QuantizerCelebi + Score` 取色，遇无 CORS 图床自动回退至预计算 `dominantColor`。
- **`V030-P2-04` 沉浸式壁纸中心与实时桌面预览 (`src/components/wallpaper/`)**：
  - 懒加载 `WallpaperGalleryModal.tsx`（Portal `Dialog`、左侧来源分类栏、搜索/筛选、`WallpaperGridCard.tsx` 16:10 骨架缩略图卡片）；
  - **`WallpaperPreviewBar.tsx`（Live Canvas Preview）**：点击预览后弹窗收起为底部悬浮胶囊条，通过 `useWallpaperPreviewStore` 将目标壁纸临时铺满真实新标签页背景，支持微调临时模糊/遮罩，一键「应用」「应用并提取 M3 配色」「收藏到本地」「取消恢复原壁纸」；
  - `WallpaperApiKeysPopover.tsx`：个人 Unsplash/Pexels/Wallhaven API Key 单独存在本地 `browser.storage.local` 私有键，**严禁随 `omt2:` 分享码或 Dotfiles JSON 导出**。
- **`V030-P2-05` 内置 Live 引擎升级与定时自动轮换**：
  - 升级 [src/components/LiveCanvasBackdrop.tsx](../src/components/LiveCanvasBackdrop.tsx) 新增 `constellation`（粒子连线 + 微视差）、`mesh-flow`（联动 M3 令牌色）、`matrix`（适配 `terminal-mono`）；
  - 扩展 `WallpaperConfig` 支持定时自动轮换（`off / tab / hourly / daily`）并精简 [src/components/studio/WallpaperTab.tsx](../src/components/studio/WallpaperTab.tsx) 为当前预览卡 + 「打开壁纸中心」入口。

---

### Phase 3 — 本地动态壁纸包兼容层（~5 KB 懒加载 / 首屏 0 KB）

> 目标：合规、零 `.pkg` 逆向、离线本地导入含 `project.json` 的动态壁纸目录，支持 Video 原生播放、Web MV3 沙箱运行与 Scene 明文预览图提取。

- **`V030-P3-01` 明文动态包解析器 (`src/wallpapers/pack-importer.ts`)**：
  - 支持 `<input webkitdirectory>` 本地目录读取与 Valibot 校验 `project.json`（拦截 `../` 路径穿越与超大目录误选）；
  - `video` 类型：调用 `HTMLVideoElement.canPlayType()` 探测 H.264/VP9/AV1 兼容性（不兼容如 MKV/HEVC 给出明确提示），将视频与明文预览图存入 OPFS/IDB；
  - `web` 类型：将静态资源目录完整写入 OPFS `/local-packs/<id>/`，保存 `general.properties` 属性定义；
  - `scene` / `application` 类型：**不解析 `.pkg` / `.exe`**，仅提取同目录明文 `preview.gif` / `preview.jpg` 作为静态或动图壁纸并展示清晰类型说明。
- **`V030-P3-02` MV3 隔离沙箱播放器 (`src/entrypoints/pack-sandbox.html` & `src/wallpapers/pack-sandbox-runtime.ts`)**：
  - 在 [wxt.config.ts](../wxt.config.ts) 注册 `manifest.sandbox = { pages: ['pack-sandbox.html'] }`；
  - 主页面通过 `postMessage`（Transferable `ArrayBuffer`）向独立 `null` 源沙箱传递本地文件，沙箱内构建 Blob URL 映射并注入 `window.wallpaperPropertyListener`（实时同步属性面板调节）与可选 `window.wallpaperRegisterAudioListener`（桥接 `BgmPlayer` Web Audio 频谱）；
  - 监听页面可见性与 `prefers-reduced-motion`，向沙箱派发 `{ type: 'omt:pack:pause' }` 暂停渲染循环。
- **`V030-P3-03` 本地动态包导入与属性调节 UI (`src/components/wallpaper/LocalPackImportPanel.tsx`)**：
  - 集成于壁纸中心「本地壁纸库与动态包」分区，展示中立合规提示、类型识别徽章、以及基于 `project.json` `general.properties` 动态生成的颜色/滑块/开关实时调节控件。

---

### Phase 4 — 线上组件市场架构（GitHub Registry + 声明式引擎 + 安全 Iframe）

> 目标：彻底摆脱组件/应用硬编码涨包与发版束缚，实现 100% MV3 合规的无限扩展在线生态。

- **`V030-P4-01` 开源静态 Registry 体系 (`registry/`)**：
  - 新增 `registry/catalog.json`（线上组件清单、精选应用、工作区配方）、`registry/wallpapers-curated.json`、`registry/bing-daily.json`（配套 `.github/workflows/sync-bing.yml` 每日自动同步）与 CI 校验脚本 `scripts/validate-registry.mjs`；
  - 默认支持 `jsDelivr` + `GitHub Pages` 双路 CDN 容灾，并在设置中允许自定义 Registry URL。
- **`V030-P4-02` Registry 客户端与 Schema 校验 (`src/marketplace/`)**：
  - 新增 `registry-schema.ts`（Valibot 强校验）与 `registry-client.ts`（`ETag` + 6 小时 TTL 本地缓存、断网无缝回退最小离线内置清单）。
- **`V030-P4-03` 安全声明式小组件引擎 (`src/widgets/declarative/`)**：
  - 纯数据驱动渲染内核（零 `eval` / 零 `dangerouslySetInnerHTML`，支持 `@container omt-widget` 四档尺寸）：
    - `safe-path.ts`：安全点路径提取与 `{{field}}` 模板插值，严格拦截 `__proto__` / `constructor` / `prototype`；
    - 基于浏览器原生 `DOMParser('application/xml')` 的轻量 RSS/Atom 解析器，仅提取纯文本与安全 `https://` 链接；
    - 三套主题自适应视图模板：`feed-list`、`metric-grid`、`progress-card`；
    - 首批上线 6–8 个示范清单（如年度进度、Hacker News、每日一言、GitHub 仓库看板、自定义 RSS 订阅、实时汇率）。
- **`V030-P4-04` 安全沙箱 Web 嵌入组件 (`src/widgets/embed/EmbedWidget.tsx`)**：
  - 严格校验 `https://` URL，使用 `<iframe sandbox="allow-scripts allow-same-origin allow-forms allow-popups" referrerPolicy="no-referrer" loading="lazy" />`，安装前展示域名知情提示，并提供 `X-Frame-Options` 拒绝时的外链打开降级态。
- **`V030-P4-05` 桌面与商店统一集成**：
  - 在 `DesktopItem` 联合类型中新增 `kind: 'online-widget'`，使线上声明式与 Web 嵌入组件原生支持 Pointer+FLIP 拖拽排序、四档缩放与 Dotfiles 导入导出；
  - 升级 [src/components/WidgetGalleryModal.tsx](../src/components/WidgetGalleryModal.tsx) 与 `src/components/store/` 合并展示「内置核心 / 线上声明式 / Web 嵌入 / 精选应用」，支持手动刷新目录与直接粘贴 RSS/Manifest 自定义安装。

---

## 5. v0.3.0 里程碑验收标准 (Exit Criteria)

每个 Phase 完工后必须全量通过以下自动化与实机门禁：

1. **Gate 1–7 全绿 (`pnpm gate`)**：
   - Biome、TypeScript、Gate 6 Design Hygiene（零硬编码色值、零 `transition-all`、零静态 Widget ID、单组件 `<= 400` 行）、Gate 7 36 组 WCAG AA 对比度矩阵、MV3 构建与分级包体审计全部通过；
   - 首屏冷启动 `entry JS <= 32 KB` gzip、`boot.js <= 1.5 KB` raw、必需权限仅 `["storage", "unlimitedStorage"]`、首屏零重模块 `modulepreload`。
2. **新增核心单测全绿 (`pnpm test:run`)**：
   - `tests/store-sync.test.ts`（防抖落盘、`pagehide` flush、跨 Tab 同步、`instanceConfig`）；
   - `tests/wallpaper-engine.test.ts`（多源适配器、容灾降级、URL 取色回退 `dominantColor`、OPFS/IDB 降级、定时轮换）；
   - `tests/pack-importer.test.ts`（`project.json` 四类分流、路径穿越拦截、零 `.pkg` 解析验证）；
   - `tests/marketplace-declarative.test.ts`（Registry Valibot 校验、原型污染拦截、RSS 安全解析、Embed `https://` 限制、离线兜底）。
3. **Gate 8–9 真实 Chromium 布局与无障碍审计 (`pnpm gate:visual`)**：
   - 覆盖 `WallpaperGalleryModal`、`WallpaperPreviewBar` 折叠态、升级后的 `WidgetGalleryModal` 与新增声明式组件在 `2x1` / `2x2` / `4x2` / `4x3` × 3 范式下的零重叠、零挤压、Hit-Test 与 Axe A11y 零违规。
4. **实机安全与体验验收**：
   - 确认用户个人 API Key 不会出现在导出的 Dotfiles JSON 或 `omt2:` 分享码中；
   - 确认 `pack-sandbox.html` 沙箱内 `window.chrome?.storage` 为 `undefined`，后台标签页视频与沙箱自动暂停；
   - 确认断网状态下打开组件市场与已安装线上组件均能基于本地缓存平稳渲染。
