---

title: 壁纸引擎 3.0 与排障
description: 全面了解 OhMyTab 的 7 大壁纸源、明暗模式联动、原生 .pkg 2D 场景兼容矩阵、本地 Web/视频动态包及性能与黑屏排障。
---

# 壁纸引擎 3.0 与排障

OhMyTab 的壁纸引擎 3.0 在保证低占用与后台 0% GPU 的前提下，同时支持静态高清图源、程序化 Canvas 动画、本地 4K 视频/图片、隔离沙箱 Web 动态包，以及原生 `.pkg` 2D 场景渲染。

> **存储架构提示**：你导入的本地图片、视频与动态包仅保存在本机浏览器的 IndexedDB / OPFS（L3 媒体库）中，不会写入 Dotfiles JSON，也不会上传至任何服务器。

---

## 1. 7 大壁纸引擎全景对比

| 来源 (`source`) | 说明                                                                                                           | 离线可用             | 性能/资源开销        | 是否需 API Key |
| :-------------- | :------------------------------------------------------------------------------------------------------------- | :------------------- | :------------------- | :------------- |
| `none`          | 纯色背景（完全跟随当前主题 `--omt-bg`）                                                                        | 是                   | 最低                 | 否             |
| `preset`        | 内置 4 套 CSS 渐变预设（`aurora-mist`、`topo-grid`、`warm-paper`、`midnight-mesh`）                            | 是                   | 极低（纯 CSS）       | 否             |
| `bing`          | Bing 每日壁纸（支持 `zh-CN` / `en-US` / `ja-JP` 区域、`1920` / `UHD` 分辨率、日期与历史归档）                  | 需联网（有内置兜底） | 低                   | 否             |
| `online`        | 在线图库聚合（Unsplash、Wallhaven、NASA/Wikimedia、Pexels、自定义 JSON 接口）                                  | 需联网（含精选兜底） | 低                   | 视服务商而定   |
| `live`          | 7 种内置程序化 Canvas 动态壁纸：`aurora`、`starfield`、`rain`、`waves`、`constellation`、`mesh-flow`、`matrix` | 是                   | 中低（自动限帧）     | 否             |
| `local`         | 本地导入的静态图片或视频（支持 MP4 / M4V / WebM / OGV）                                                        | 是（L3 本地存储）    | 图片低 / 视频中      | 否             |
| `pack`          | 本地导入的 Web 动态包（`project.json` + HTML/JS/CSS）或原生 `.pkg` 2D 场景包                                   | 是（OPFS / 沙箱）    | 中（依赖场景复杂度） | 否             |

此外，在壁纸中心还可以统一调节视觉参数：**模糊（`blur`）、压暗（`dim`）、亮度（`brightness`）、对比度（`contrast`）、饱和度（`saturate`）、暗角（`vignette`）、卡片表面不透明度（`surfaceOpacity`）、填充模式（`cover`/`contain`/`fill`/`center`）与焦点坐标（`focalPoint`）**。

在线图源还支持：

- **轮换策略（`rotation`）**：关闭（`off`）/ 每次开新标签（`tab`）/ 每小时（`hourly`）/ 每天（`daily`）。
- **宽高比筛选**：`all`、`16:9`、`21:9`、`4:3`、`portrait`。
- **M3 色相和谐排序**：可按当前 M3 种子色自动将色相接近的壁纸排在前面。

---

## 2. 明暗模式壁纸联动

OhMyTab 支持为**浅色模式（Light）**与**深色模式（Dark）**分别绑定独立壁纸场景（`modeLink`）：

1. 在壁纸中心开启「明暗模式联动」。
2. 分别在浅色与深色槽位绑定任意壁纸源（包括各自的 `blur` / `dim` / `brightness` / `contrast` / `saturate` / `vignette` / `surfaceOpacity` 画面参数，以及 `packProperties` 动态包属性）。
3. **可选选项**：
   - `syncAdjustments`（默认开启）：切换明暗模式时同步切换对应的画面调节参数。
   - `autoExtractM3OnSwitch`（默认关闭）：切换模式与壁纸后自动重新提取 Material You M3 种子色。

---

## 3. `.pkg` 2D 场景兼容矩阵与使用指南

OhMyTab 内置基于 WebGL2 的轻量 `.pkg` 2D 场景解包与渲染管线（`src/wallpapers/pkg/`），支持直接导入单个 `.pkg` 文件，或包含 `project.json` 与 `.pkg` 的场景文件夹。

### ✅ 支持的能力

| 维度                   | 具体支持范围                                                                                                                                                                                                                                                            |
| :--------------------- | :---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| **纹理格式（`.tex`）** | 内嵌直通：`PNG`、`JPEG`、`GIF`、`WebP`、`BMP`、`MP4` 视频纹理；GPU 压缩纹理：`DXT1` / `DXT3` / `DXT5`（含软件 S3TC 回退解码）、`BC7`；原始格式：`RGBA8888`、`RG88`、`R8`、`RGBA16F`、`RG16F`、`R16F`、`RGBA32F`；支持 `LZ4` 压缩 mipmap 与 `TEXS0001–0003` 精灵图帧序列 |
| **12 种 GLSL 2D 特效** | `shake`（抖动）、`waterripple`（水波纹）、`waterwaves`（水波）、`foliage`（枝叶摇曳）、`scroll`（滚动纹理）、`pulse`（脉冲/音频律动）、`godrays`（体积光/丁达尔）、`bloom`（辉光）、`blur`（模糊）、`tint`（色调混合）、`blend`（颜色叠加）、`mask`（遮罩混合）         |
| **粒子系统**           | 解析 `particles/*.json` 发射器配置，支持最多 2048 个粒子、重力、湍流（turbulence）、透明度淡入淡出包络（fadeIn/fadeOut）及立体声 128 频段音频响应                                                                                                                       |
| **图层混合与交互**     | `normal`、`additive`、`translucent` 混合模式；鼠标视差偏移（`parallaxDepth`）；可选音频响应源（`off` / `bgm` / `mic`）与灵敏度/平滑度控制                                                                                                                               |
| **自动缩略图与取色**   | 解包时自动挑选最大纹理生成缩略图，并通过 `QuantizerCelebi` 提取 M3 代表种子色                                                                                                                                                                                           |

### ⚠️ 暂不支持的边界

- **3D 模型场景（`.mdl`）**：若 `.pkg` 内包含 3D 模型资产，导入提示会明确标注检测到 `.mdl` 文件，渲染器将自动降级为 2D 图层回退显示。
- **复杂原生脚本 / 着色器自定义编译**：仅支持上述标准 2D 管线与内置特效，不支持直接执行外部原生二进制程序（`.exe` / `.dll` / `.bat` / `.sh` 等）。
- **应用程序类型包（`application`）**：出于安全红线，严格禁止执行 `.exe` / `.dll`，导入时仅保留其明文 `preview.jpg` / `preview.gif` 预览图。

> **安全上限**：单次导入文件夹限制最多 **250 个文件**、总大小上限 **512 MB**，自动拦截 `../` 路径穿越与危险可执行扩展名。

---

## 4. 本地 Web / 视频动态包导入与 `project.json` 属性

### 导入本地视频包

选择包含 `project.json` 与视频文件的文件夹，或直接导入单个视频文件：

- **推荐格式**：H.264 / VP9 编码的 `MP4` 或 `WebM`（也兼容 `M4V` / `OGV`）。
- **不支持的容器**：`MKV`、`AVI`、`MOV` 在 Chromium 中无法原生播放，导入时会提示先转码为 `MP4` 或 `WebM`。
- 支持在壁纸中心调节视频播放倍速（`videoPlaybackRate`）。

### 导入本地 Web 动态包

选择包含 `project.json` 与相对 HTML 入口（如 `index.html`）的文件夹。Web 动态包会运行在**隔离的 MV3 null-origin 沙箱**中，**无法访问任何浏览器扩展权限或你的本地配置**。

### `project.json` 属性滑块映射

OhMyTab 会自动读取 `project.json` 中 `general.properties`（最多 48 项）并渲染为可视化的控制面板（自动清洗标签中的 HTML）：

| `type`                             | 渲染控件   | 支持字段                                    |
| :--------------------------------- | :--------- | :------------------------------------------ |
| `color`                            | 颜色选择器 | `value`（RGB 浮点字符串如 `"0.2 0.5 0.8"`） |
| `slider`                           | 数值滑块   | `value`、`min`、`max`、`step`、`precision`  |
| `bool`                             | 开关       | `value`                                     |
| `combo`                            | 下拉选择   | `value`、`options`（最多 32 项）            |
| `textinput` / `file` / `directory` | 文本输入   | `value`（最多 256 字符）                    |
| `text`（无 `value`）               | 分组标题   | `text`                                      |

同时支持 `order` 排序与 `condition` 条件显隐。

---

## 5. 性能与高频排障 FAQ

### Q1：导入视频或 `.pkg` 后画面黑屏怎么办？

1. **检查视频编码**：确认是否为 Chromium 原生支持的 `H.264 MP4` 或 `VP9 WebM`，避免 HEVC/H.265 或 `MKV`/`MOV`。
2. **检查 `.pkg` 内容**：若导入提示包含 `.mdl` 3D 模型，说明该场景强依赖 3D 渲染管线，当前版本会降级为 2D 回退，建议更换为 2D 场景包或视频包。
3. **检查硬件加速**：确认浏览器设置中已开启「使用图形加速功能（硬件加速）」，否则 WebGL2 可能无法创建上下文。
4. **查看诊断信息**：按 `Alt+Shift+D` 打开 Debug Inspector，切换到 **Logs** 或 **Sandbox** 标签页查看具体报错。

### Q2：动态壁纸会不会很耗电或拖慢电脑？

OhMyTab 内置多重节能策略：

- **后台标签页 0% GPU**：`wePauseOnHidden` 默认开启，当你切换到其他标签页或最小化窗口时，动态壁纸与视频自动暂停渲染。
- **弹窗暂停（可选）**：可开启 `wePauseOnModal`，在打开 Theme Studio 等弹窗时自动暂停画面。
- **帧率上限**：可通过 `weFpsLimit`（默认 `60`）限制渲染帧率，笔记本续航模式可调至 `30` 或更低。

### Q3：在线图源加载失败或需要 API Key 怎么配置？

- **Bing / NASA / Wikimedia**：无需 API Key，若国内网络访问受限，可在壁纸设置中配置自定义图片代理地址（`imageProxyBaseUrl`）或切换 `bingMarket`（如 `zh-CN`）。
- **Unsplash / Wallhaven / Pexels**：免费使用自带精选兜底；如需全量搜索，请在壁纸中心填入你自己的 API Key（仅保存在本机，不会上传给开发者）。
- **自定义 JSON 图源**：支持填写返回标准 JSON 列表的 HTTPS 接口。

### Q4：如何清理占用的本地壁纸存储？

在壁纸中心的「本地壁纸库」中逐个删除不再使用的图片、视频或动态包。删除 `.pkg` 场景或 Web 动态包时，会自动清理对应的 OPFS 目录与 IndexedDB 记录，立即释放磁盘空间。

---

## 延伸阅读

- [5 分钟快速上手](./getting-started.md) — Showcase 赏画模式与快捷键
- [主题与自定义 CSS 手册](./styling-and-css.md) — 自动从壁纸提取 M3 种子色
- [Dotfiles 备份与隐私 FAQ](./dotfiles-and-privacy.md) — 哪些壁纸配置会随 JSON 同步，哪些留在本地
