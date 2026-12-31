---

title: 架构与零信任安全设计原理
description: 深入理解 OhMyTab 的 <16ms 零白屏冷启动链路、L1/L2/L3 三层存储权衡、MV3 双 null-origin 沙箱与纵深防御模型。
---

# 架构与零信任安全设计原理

本文面向核心贡献者与安全审阅者（Explanation 原理篇），解释 OhMyTab 在 **极致冷启动性能** 与 **零信任隐私安全** 之间的关键架构权衡。

> - 本地启动调试、UI 红线与提交流程见 [本地开发、UI 规范与首个 PR 实战](./development-and-pr.md)。
> - 源码级符号与文件覆盖表见 AI 专用索引 [docs/wiki/INDEX.md](../../wiki/INDEX.md)。

---

## 1. `< 16ms` 零白屏冷启动与懒加载岛屿

Chromium 新标签页是每天打开几十次的高频入口。若等 React、Zustand、图标库与壁纸引擎全部加载完毕再渲染首帧，必然出现刺眼的白屏闪烁（FOUC）。

```mermaid
flowchart LR
    Boot["public/boot.js (L1 同步)"] --> HTML["写入 data-paradigm / data-mode<br/>注入 --omt-* 与 compiledCss"]
    HTML --> Entry["NewTabApp.tsx (首屏骨架)"]
    Entry --> Core["直出: WallpaperBackdrop<br/>ClockWidget + OmniBar"]
    Entry -. "React.lazy()" .-> Lazy["懒加载岛屿: DesktopGrid / FloatingDock<br/>ThemeStudio / Gallery / DebugInspector"]
```

- **L1 同步首帧**：`public/boot.js` 作为 classic `<script>` 在 `<head>` 中同步运行，读取 `localStorage['omt:l1:theme-snapshot']`（`< 1ms`），在 CSS 与 React 挂载前即完成主题变量与范式属性注入。
- **Safe Style Mode 急救旁路**：URL 带 `?safe-style=1` 时，`public/boot.js` 会写入 `sessionStorage['omt:safe-style'] = '1'`，彻底跳过自定义 CSS 与令牌覆盖，保证用户界面随时可恢复。
- **严格的包体岛屿切分**：`src/entrypoints/newtab/NewTabApp.tsx` 仅直出首屏必需骨架（壁纸底层、时钟叶子组件、OmniBar）；其余重型面板与 M3 动态取色引擎全部通过 `React.lazy()` 懒加载，并由 `pnpm audit:budget`（`scripts/quality-gate.mjs`）锁死冷启动预加载清单。
- **构建期图标裁剪**：只按需打包实际使用的 `@phosphor-icons/react` 图标，杜绝全量图标库拖慢冷启动。

---

## 2. L1 / L2 / L3 三层本地存储权衡

OhMyTab 遵循「按读写延迟与数据体积分层」原则，避免把大文件塞进 `browser.storage.local` 拖慢序列化：

| 层级   | 底层介质                          | 设计定位与典型数据                                                                                  |
| :----- | :-------------------------------- | :-------------------------------------------------------------------------------------------------- |
| **L1** | `localStorage`                    | 同步 `< 1ms` 读取的冷启动主题快照（`omt:l1:theme-snapshot`）                                        |
| **L2** | `browser.storage.local` + Zustand | 经 Valibot 校验、300ms 防抖落盘并跨标签页同步的结构化设置（`omt:l2:settings`）与声明式小组件隔离 KV |
| **L3** | IndexedDB (`omt-media-db`) + OPFS | 大体积本地图片、4K 视频与动态壁纸包；超过 `2 MB` 自动卸载到 OPFS，防止阻塞 IndexedDB                |

> 完整、机器自动提取的存储键清单与 Store Actions 请查阅 [runtime-contracts.md](../../wiki/_generated/runtime-contracts.md)。

---

## 3. 零信任纵深防御模型

OhMyTab 默认 `manifest.permissions` 仅包含 `["storage", "unlimitedStorage"]`。所有敏感浏览器 API（`bookmarks`、`topSites`、`favicon`）与外部域名均位于 `optional_permissions` / `optional_host_permissions`，按需动态申请。

### 多层安全防线

1. **双 `null-origin` 沙箱隔离**：
   - 本地动态壁纸包运行在 `public/pack-sandbox.html`（`null` origin）。
   - 第三方 JS 小组件运行在 `public/widget-sandbox.html`（`null` origin）或跨源受限 `<iframe>`（`sandbox="allow-scripts allow-forms allow-popups"`，严禁 `allow-same-origin` 与 `allow-top-navigation`）。
   - 商店纯净版（Store Profile）构建期通过 `__OMT_STORE_BUILD__` 完全禁用开发者 JS 沙箱，确保商店合规。
2. **SSRF 防护（`src/utils/safe-fetch.ts`）**：
   - 所有远程数据拉取与代理请求默认拒绝 `localhost`、`*.local`、私网/回环 IPv4 与 IPv6 字面量、`http://`（仅允许 `https://`）、通配符与危险协议。
   - 仅当用户自创声明式蓝图并显式启用 `permissions.lan: true` 时，才放行局域网白名单中登记的地址。
3. **CSS 净化器（`src/themes/css-sanitizer.ts`）**：
   - 注入 `<style id="omt-custom-css">` 前强制解码 CSS 反斜杠转义，拦截 `</style` 闭合逃逸、`@import` / `@charset` / `@namespace`、外部 `url()`、`expression()` / `behavior:` / `-moz-binding:`，并强制 32 KB 总体积上限。
4. **零 `eval` 声明式运行时**：
   - 声明式 YAML 解析器（`src/widgets/declarative/yaml-codec.ts`）与表达式引擎（`src/widgets/declarative/expr-engine.ts`）完全不使用 `eval` 或 `new Function`，严格拒绝 `__proto__`、`constructor`、`prototype` 原型污染键。

---

## 4. 下一步

- 动手启动项目并提交首个 PR：[本地开发、UI 规范与首个 PR 实战](./development-and-pr.md)
- 深入 CSS 净化规则与令牌契约：[CSS 语义令牌与部件选择器字典](../creators/css-tokens-and-parts.md)
