# OhMyTab — 系统架构与工程红线 (Architecture Guide)

## 1. 为什么在 React 19 下依然能做到“极低占用、毫秒瞬开”？

浏览器新标签页从本地磁盘（`chrome-extension://<id>/newtab.html`）加载，无公网传输延迟。造成同类扩展卡顿与高内存的根源并非 React 本身，而是**首屏异步 I/O 阻塞、全树重渲染、未分割的重型配置面板以及运行时 CSS**。

OhMyTab 通过以下四层架构确保原生级瞬开体验：

### 1.1 三级存储与 Zero-FOUC 首帧直出

```text
[L1: localStorage]         <-- <head> 同步 boot.ts (<1ms 直读 CSS 变量字典，0 白屏闪烁)
        ▲ 写入时自动同步快照
[L2: browser.storage.local] <-- Zustand 持久化结构化配置 (Dotfiles / 主题参数 / 快捷导航)
        ▲ 按需引用媒体句柄
[L3: IndexedDB / OPFS]     <-- 本地高清 4K 壁纸原图与离线图标缓存 (v0.2 扩展预留)
```

1. 用户每次更改主题（例如从 `Zen Bento` 切到 `Material You (M3)` 或调整 M3 种子色）时，主题引擎在内存中计算出完整的语义化 CSS 变量表，立即应用到 `document.documentElement`，并**同步序列化写入 `localStorage['omt:l1:theme-snapshot']`**。
2. 当用户按下 `Ctrl + T` 打开新标签页时，`src/entrypoints/newtab/boot.ts` 在 React 加载之前同步读取该快照并把 CSS 变量挂上 `<html>` 根节点，**第 1 帧（< 16ms）直接渲染准确背景色与表面色调**。

### 1.2 多范式完整主题引擎 (`src/themes/`)

不同于普通“只改强调色”的换肤系统，OhMyTab 定义了统一的 **Theme Paradigm Contract**，同时接管五大视觉维度：

| 维度                   | `zen-bento` (默认范式)                            | `material-you-m3` (旗舰非默认范式)                                                  |
| :--------------------- | :------------------------------------------------ | :---------------------------------------------------------------------------------- |
| **色彩算法**           | 精选矿石中性色板 + 单一克制强调色                 | Google `@material/material-color-utilities` (HCT 感知色彩空间实时生成 26+ 动态色阶) |
| **表面层级 (Surface)** | 微透层叠 + `1px` 内高光折射边线                   | **纯正 M3 Tonal Elevation** (`surfaceContainerLowest` ~ `Highest`，关闭毛玻璃)      |
| **几何形态 (Shape)**   | `16px` 卡片 / `12px` 控件                         | `28px` 有机大容器 / `9999px` Full-Pill 搜索胶囊与芯片                               |
| **交互状态 (State)**   | 细微边框提亮与位移反馈                            | 标准 M3 State Layer (`8%` Hover / `12%` Press `onSurface` 叠加态)                   |
| **物理动效 (Motion)**  | 轻快阻尼过渡 (`180ms cubic-bezier(0.2, 0, 0, 1)`) | M3 `Emphasized Decelerate` (`400ms cubic-bezier(0.05, 0.7, 0.1, 1.0)`)              |

### 1.3 状态隔离与代码分割准则

- **禁止全量 Store 订阅**：在任何 React 组件中，必须使用原子选择器 `useSettingsStore((s) => s.field)`。
- **高频状态叶节点化**：每秒刷新的时钟逻辑被严格封闭在 `src/widgets/clock/ClockWidget.tsx` 内部，父级画布与相邻组件保持 **0 重渲染**。
- **低频重面板懒加载**：`ThemeStudioDrawer`（包含颜色选择器、M3 变体调节、JSON 导入导出与 Custom CSS 编辑器）通过 `React.lazy()` 异步分包，不占用日常打开新标签页的解析开销。

## 2. 最小权限与安全边界

- `manifest.permissions` 仅保留 `["storage", "unlimitedStorage"]`。
- 所有用户导入的 `Dotfiles JSON` 必须经过 `src/schemas/dotfiles.ts`（基于轻量级 `valibot`）校验，拒绝 `javascript:`、`vbscript:`、`data:text/html` 等危险协议 URL，防止配置分享引发存储型 XSS。
- `scripts/quality-gate.mjs` 在每次构建后自动校验产物包体积与 `manifest.json` 权限白名单，违规直接阻断构建与 CI。
