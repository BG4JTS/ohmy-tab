<div align="center">

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="./docs/assets/readme/hero-zh-dark.svg" />
  <source media="(prefers-color-scheme: light)" srcset="./docs/assets/readme/hero-zh-light.svg" />
  <img src="./docs/assets/readme/hero-zh-light.svg" alt="OhMyTab — 生来顺手，生而由你" width="100%" />
</picture>

<p>
  <a href="https://chromewebstore.google.com/detail/ohmytab/miikiiikflnppfcmegijpijmkefaogfe"><picture><source media="(prefers-color-scheme: dark)" srcset="./docs/assets/readme/btn-chrome-zh-dark.svg" /><source media="(prefers-color-scheme: light)" srcset="./docs/assets/readme/btn-chrome-zh-light.svg" /><img src="./docs/assets/readme/btn-chrome-zh-light.svg" alt="Chrome 商店安装" height="40" /></picture></a>
  &nbsp;
  <a href="https://microsoftedge.microsoft.com/addons/detail/ohmytab/loificcpdpeijdiobkndeajbemeegkka"><picture><source media="(prefers-color-scheme: dark)" srcset="./docs/assets/readme/btn-edge-zh-dark.svg" /><source media="(prefers-color-scheme: light)" srcset="./docs/assets/readme/btn-edge-zh-light.svg" /><img src="./docs/assets/readme/btn-edge-zh-light.svg" alt="Edge 商店安装" height="40" /></picture></a>
  &nbsp;
  <a href="https://docs.bg4jts.cn/ohmytab"><picture><source media="(prefers-color-scheme: dark)" srcset="./docs/assets/readme/btn-docs-zh-dark.svg" /><source media="(prefers-color-scheme: light)" srcset="./docs/assets/readme/btn-docs-zh-light.svg" /><img src="./docs/assets/readme/btn-docs-zh-light.svg" alt="在线文档" height="40" /></picture></a>
  &nbsp;
  <a href="./LICENSE"><picture><source media="(prefers-color-scheme: dark)" srcset="./docs/assets/readme/btn-license-dark.svg" /><source media="(prefers-color-scheme: light)" srcset="./docs/assets/readme/btn-license-light.svg" /><img src="./docs/assets/readme/btn-license-light.svg" alt="GPL-3.0" height="40" /></picture></a>
</p>

<p>
  <a href="./README.md">English</a>
  &nbsp;·&nbsp;
  <a href="./README.zh-CN.md"><strong>简体中文（视觉版）</strong></a>
  &nbsp;·&nbsp;
  <a href="./docs/zh/README-plain.md">纯文字版</a>
  &nbsp;·&nbsp;
  <a href="https://docs.bg4jts.cn/ohmytab">在线文档</a>
</p>

<br />

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="./docs/assets/readme/capture-m3-dark.png" />
  <source media="(prefers-color-scheme: light)" srcset="./docs/assets/readme/capture-m3-light.png" />
  <img src="./docs/assets/readme/capture-m3-light.png" alt="OhMyTab Material You (M3) 实机截图（随 GitHub 明暗模式自动切换）" width="100%" />
</picture>

<br />

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="./docs/assets/readme/perf-strip-zh-dark.svg" />
  <source media="(prefers-color-scheme: light)" srcset="./docs/assets/readme/perf-strip-zh-light.svg" />
  <img src="./docs/assets/readme/perf-strip-zh-light.svg" alt="OhMyTab 实测性能对比" width="100%" />
</picture>

</div>

---

### 全链路运行架构

<div align="center">
  <picture>
    <source media="(prefers-color-scheme: dark)" srcset="./docs/assets/readme/flow-zh-dark.svg" />
    <source media="(prefers-color-scheme: light)" srcset="./docs/assets/readme/flow-zh-light.svg" />
    <img src="./docs/assets/readme/flow-zh-light.svg" alt="OhMyTab 全链路运行架构：冷启动 → 范式样式 → 壁纸引擎 3.0 → 工作台与沙箱" width="100%" />
  </picture>
</div>

> **为什么做 OhMyTab？** 拒绝在“臃肿带追踪的商业门户”与“冰冷单调的空白页”间二选一 —— **开箱 `<16ms` 顺手、极致可定制、且让你打心底想定制**。

---

### 三套完整设计范式 & 三层样式工作室

基于 `--omt-*` 语义变量驱动，经过 **36 组（`范式 × 明暗 × 种子色`）WCAG AA 对比度自动化校验**：

<table>
  <tr>
    <td width="33.3%" align="center">
      <img src="./docs/assets/readme/capture-zen-dark.png" alt="Zen Bento" width="100%" />
      <br />
      <strong>Zen Bento（默认）</strong><br />
      <sub>矿物中性 · 1px 边缘高光 · 16px 圆角 · <code>tabular-nums</code></sub>
    </td>
    <td width="33.3%" align="center">
      <picture>
        <source media="(prefers-color-scheme: dark)" srcset="./docs/assets/readme/capture-m3-dark.png" />
        <source media="(prefers-color-scheme: light)" srcset="./docs/assets/readme/capture-m3-light.png" />
        <img src="./docs/assets/readme/capture-m3-light.png" alt="Material You M3" width="100%" />
      </picture>
      <br />
      <strong>Material You (M3)（旗舰）</strong><br />
      <sub>HCT 色调容器 · 28px 圆角 · 全胶囊 · <code>QuantizerCelebi</code> 取色</sub>
    </td>
    <td width="33.3%" align="center">
      <img src="./docs/assets/readme/capture-terminal-dark.png" alt="Terminal Mono" width="100%" />
      <br />
      <strong>Terminal Mono</strong><br />
      <sub>4px 利落切角 · 极客等宽网格 · 高对比度零冗余</sub>
    </td>
  </tr>
</table>

- **L1 样式实验室（Style Lab）** — 一键套用风格配方，滑块直调毛玻璃模糊、圆角、透明度与语义 Token。
- **L2 点选即改（Click-to-Style Inspector）** — 基于 `data-omt-part` 契约，在桌面直接点选任意部件实时微调。
- **L3 Pro CSS Studio** — 完整自定义 CSS 编辑器，`--omt-*` 变量/选择器自动补全与实时预览，**Safe Style Mode** 随时一键回退。

---

### 三大核心能力

<div align="center">
  <picture>
    <source media="(prefers-color-scheme: dark)" srcset="./docs/assets/readme/pillars-zh-dark.svg" />
    <source media="(prefers-color-scheme: light)" srcset="./docs/assets/readme/pillars-zh-light.svg" />
    <img src="./docs/assets/readme/pillars-zh-light.svg" alt="OhMyTab 三大核心能力：样式工作室、壁纸引擎 3.0、工作台与沙箱" width="100%" />
  </picture>
</div>

- **壁纸引擎 3.0（7 大渲染引擎 + L3 IDB/OPFS 离线存储）**：
  - **原生 `.pkg` 2D WebGL2 渲染器**：流式解压 `PKGV` 至 OPFS，解码 `TEXV/TEXI/TEXB/TEXS`（PNG/WebP/MP4、S3TC DXT/BC7、精灵图），支持 12 种 GLSL 特效、2D 粒子、鼠标视差与 BGM FFT 频谱联动；隐藏标签页自动休眠至 **0% GPU**。
  - **本地 Web / 视频动态包**：严格零源沙箱（`pack-sandbox.html`），支持 `project.json` 参数实时滑块调节。
  - **明暗模式联动 & Showcase 赏画**：浅/深色绑定独立壁纸并可选同步 M3 种子色；长按 `Space`、双击空白处或闲置自动进入纯净赏画模式。
  - **7 种实时画布 & 6 大在线图源**：`aurora / starfield / rain / waves / constellation / mesh-flow / matrix` + Bing / Unsplash / Wallhaven / NASA / Pexels / 自定义 HTTPS（支持自动轮换与离线 4K）。
- **Bento 工作台、声明式组件与开放沙箱**：
  - **自适应 Bento 网格 & 悬浮 Dock**：Pointer + FLIP 丝滑拖拽，`@container omt-widget` 适配 `2x1 / 2x2 / 4x2 / 4x3`，自定义快捷键与一键 **Zen 专注模式（`Alt+Z`）**。
  - **OmniBar 2.0**：秒切搜索引擎、检索快捷链接、`>` 命令面板、CSP 安全 `=` 内联计算器。
  - **9 个零 `eval` 离线蓝图 & 4+1 生态导入**：时钟、快捷链接、每日待办、便签、番茄钟、倒计时、年度进度、习惯热力图、可选书签；支持 7 种数据管线（`static / http-json / rss-atom / ical / local-kv / browser / system`）、内置 YAML 编辑器，一键导入 **Glance / Homepage / Adaptive Cards / RSS-OPML** 及 Registry v3 静态商店。
  - **零源 MV3 沙箱 & Dotfiles**：第三方 `.omtw / .js` 运行在 `widget-sandbox.html`（Valibot 校验 `omt:*` RPC + `@ohmytab/widget-sdk`），支持 4 级安全分级（`disabled / strict-local / allowlisted / experimental`）与 Kill Switch；配置支持领域切片 JSON、`omt2:` Base64URL 分享码与 8 个懒加载命名空间的 **简体中文 / English** 双语。

---

### 快速上手

| 浏览器     | 版本    | 扩展 ID                            | 商店地址                                                                                                            |
| :--------- | :------ | :--------------------------------- | :------------------------------------------------------------------------------------------------------------------ |
| **Chrome** | Full 版 | `miikiiikflnppfcmegijpijmkefaogfe` | [Chrome 应用商店](https://chromewebstore.google.com/detail/ohmytab/miikiiikflnppfcmegijpijmkefaogfe)                |
| **Edge**   | Full 版 | `loificcpdpeijdiobkndeajbemeegkka` | [Microsoft Edge 加载项](https://microsoftedge.microsoft.com/addons/detail/ohmytab/loificcpdpeijdiobkndeajbemeegkka) |

```bash
pnpm install                          # 安装依赖（Node >= 20）
pnpm dev                              # Chrome 开发模式（Edge 用 pnpm dev:edge）
pnpm build                            # 构建 MV3 产物 → .output/chrome-mv3（Edge: pnpm build:edge）
pnpm gate                             # 运行全量质量门禁（9 项自动门禁）
node scripts/generate-readme-m3.mjs   # 按今日 Bing 壁纸刷新本页 M3 配色与实机截图
```

> 本地加载：`pnpm build` 后打开 `chrome://extensions`（或 `edge://extensions`），开启**开发者模式** → **加载已解压的扩展程序** → 选择 `.output/chrome-mv3`（或 `.output/edge-mv3`）。

<details>
<summary><strong>写进 CI 的工程底线：Swift &amp; Still 性能实测 · 安全自审计 · 隐私承诺</strong></summary>

| 指标                                  |       优化前 (`c707295`) |              优化后 (`3d94fca`) | 变化                     |
| :------------------------------------ | -----------------------: | ------------------------------: | :----------------------- |
| 冷启动 JS 模块数 / 总预加载           | `12` JS / `128.14 KB` gz |     **`7` JS / `113.16 KB` gz** | `-41.7%` 模块 / `-11.7%` |
| 首屏 CSS / `DeclarativeWidgetHost`    |  `11.80 KB` / `17.21 KB` |   **`10.18 KB` / `9.92 KB` gz** | `-42.4%` 核心分包        |
| 全量 JS Chunk / Phosphor 碎包         |             `144` / `42` |                 **`112` / `0`** | `-32` Chunk / 零碎包     |
| 总代码 / 总产物（Chrome Full）        |   `434.60` / `448.88 KB` |   **`418.46` / `432.74 KB` gz** | `-16.14 KB`              |
| 后台时钟唤醒 / `mesh-flow` 样式读取   |    `1s` 唤醒 / `3` 次/帧 |       **`0` 次/分 · `0` 次/帧** | 隐藏态零耗电             |
| 自动化测试（Vitest / Playwright）     |       `43` / `255` · E2E | **`45` / `270` · `37/37` 通过** | 全量绿灯                 |
| 安全覆盖 `host-bridge` / `protocol`   | `27.08%` / `42.85%` 分支 |    **`95.83%` / `95.23%` 分支** | 核心边界全面加固         |
| `as any` / `as unknown as` / 冗余文件 |         `0` / `14` / `1` |             **`0` / `0` / `0`** | 全部清零                 |

- **最小权限**：默认 Manifest **仅申请** `storage` 与 `unlimitedStorage`；`bookmarks`、`topSites`、`favicon` 全部按需授权。
- **拒绝清单**：零遥测、零埋点、零强制登录、零运行时 CSS-in-JS；若未来引入可选搜索返现支持开源，必透明且 100% 可一键关闭。

</details>

---

<div align="center">

**[在线文档 (docs.bg4jts.cn/ohmytab)](https://docs.bg4jts.cn/ohmytab)** · **[纯文字版 README](./docs/zh/README-plain.md)** · **[仓库文档](./docs/zh/README.md)** · **[贡献指南](./CONTRIBUTING.md)** · **[LLM Repo Wiki](./docs/wiki/INDEX.md)** · **[Widget SDK](./docs/WIDGET-SDK.md)** · **[工程宪法](./AGENTS.md)** · **[Prompt 规范](./prompts/README.md)**

<br />

基于 **[GNU General Public License v3.0](./LICENSE)** 开源 · **WXT · React 19 · TypeScript · Zustand · Tailwind v4 · Material Color Utilities · Valibot · Biome · Vitest · Playwright**

</div>
