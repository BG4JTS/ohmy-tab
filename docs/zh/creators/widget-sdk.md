---

title: JS 沙箱小组件与 Widget SDK 开发指南
description: 使用 HTML/CSS/JS、React、Vue 或 Canvas 构建运行在 MV3 null-origin 沙箱中的 OhMyTab 扩展小组件（@ohmytab/widget-sdk v0.4.0）。
---

# JS 沙箱小组件与 Widget SDK 开发指南

如果你希望突破声明式 YAML 的布局与交互边界（例如像素风番茄钟、WebGL/Canvas 动态时钟、独立前端框架应用），可以使用 **`@ohmytab/widget-sdk`**（`<= 2 KB` gzip，零运行时依赖）开发运行在严格隔离沙箱中的 JS 小组件。

> 如果只需展示数据列表、指标或简单打卡交互，建议优先使用零开销的 [声明式 YAML 小组件](./declarative-quickstart.md)。

---

## 1. 解锁开发者选项与 4 档安全级别

> **商店纯净版提示**：Chrome / Edge 商店构建（Store Profile）出于合规要求默认**完全禁用** JS 沙箱。如需开发或运行 `.js` / `.zip` 沙箱小组件，请使用 **GitHub 完整版（Full）** 或本地 `pnpm dev` 构建。

在 GitHub 完整版中：

1. 打开 **主题与布局工坊**（`Alt+,`）→ **配置**，连续点击底部 **版本号** 7 次，解锁 **开发者选项**。
2. 你可以按需选择 4 档安全级别（契约定义见 `src/developer/schema.ts`）：

| 安全级别                         | 本地包（`.js` / `.zip` / 文件夹） | 远程 HTTPS 沙箱 | 可启用隔离存储 RPC | 可启用网络代理 RPC |
| :------------------------------- | :-------------------------------: | :-------------: | :----------------: | :----------------: |
| `disabled`（默认 / Kill Switch） |                ❌                 |       ❌        |         ❌         |         ❌         |
| `strict-local`                   |                ✅                 |       ❌        |         ✅         |         ❌         |
| `allowlisted`                    |                ✅                 |       ✅        |         ✅         |         ✅         |
| `experimental`                   |                ✅                 |       ✅        |         ✅         |         ✅         |

- **全局 Kill Switch**：一旦将总开关关闭或切回 `disabled`，所有 JS 沙箱实例立即停止运行并卸载 iframe。
- **实时审计**：在调试面板 `DebugInspector → Sandbox` 中可查看最多 100 条 RPC 调用与违规拦截日志。

---

## 2. 双通道隔离架构

远程与本地小组件共享同一套 `omt:*` `postMessage` 协议与安全边界：

| 通道                                  | `source.kind`  | 运行沙箱                                                         | 适用场景                                   |
| :------------------------------------ | :------------- | :--------------------------------------------------------------- | :----------------------------------------- |
| **本地包（`.js` / `.zip` / 文件夹）** | `"local-pack"` | MV3 `public/widget-sandbox.html`（`null` origin，离线 Blob URL） | 单文件快速原型、本地开发调试、隐私离线组件 |
| **远程 HTTPS**                        | `"remote"`     | 跨源 `<iframe>` 加载 `https://...`                               | 托管在静态 HTTPS 站点上的在线市场组件      |

强制安全约束：

- `sandbox="allow-scripts allow-forms allow-popups"`（严禁 `allow-same-origin` 与 `allow-top-navigation`）。
- `referrerPolicy="no-referrer"` 与 `loading="lazy"`。
- 宿主在编辑模式下自动覆盖指针护盾，确保拖拽、缩放（`2x1` / `2x2` / `4x2` / `4x3`）和删除操作不被 iframe 吞噬。

---

## 3. 3 分钟快速上手：单文件 `.js` / `.mjs`

无需 `manifest.json` 或构建工具，在文件顶部声明静态元数据头即可（导入时先解析权限，再允许执行）：

```js
// ==OhMyTabWidget==
// @id          quick-clock
// @name        Quick Clock
// @name:zh     极速时钟
// @size        2x2
// @sizes       2x1, 2x2, 4x2
// @surface     card
// @theme       adaptive
// @storage     true
// ==/OhMyTabWidget==

const app = document.getElementById('app');
app.style.cssText =
  'display:grid;place-items:center;font:700 28px var(--omt-font-mono)';
const tick = () => {
  app.textContent = new Date().toLocaleTimeString();
};
tick();
setInterval(tick, 1000);
```

打开 **组件与应用商店**（`Alt+A`）→ 在线市场 → 导入本地包（`.js` / `.zip`），选择文件即可挂载到桌面。宿主会自动预注入 `window.omt`。

你也可以运行脚手架直接生成模板：

```bash
pnpm new:widget my-widget --single   # 单文件 .js
pnpm new:widget my-widget            # 多文件包（manifest.json + index.html）
```

---

## 4. 多文件包与 Manifest v2 规范

多文件文件夹或标准 `.zip`（总大小 `<= 10 MB`，入口路径不得含 `../` 或前导 `/`）需包含 `manifest.json`（`schemaVersion: 2`）：

```json
{
  "schemaVersion": 2,
  "id": "my-widget",
  "version": "1.0.0",
  "name": { "en": "My Widget", "zh": "我的控件" },
  "description": {
    "en": "Short description of what this widget does.",
    "zh": "简短描述该控件的功能。"
  },
  "author": "Your Name",
  "category": "productivity",
  "defaultSize": "2x2",
  "supportedSizes": ["2x1", "2x2", "4x2", "4x3"],
  "surfaceStyle": "card",
  "themeMode": "adaptive",
  "source": {
    "kind": "local-pack",
    "packId": "my_widget",
    "entryFile": "index.html"
  },
  "permissions": {
    "storage": true,
    "domains": ["api.github.com"]
  },
  "configSchema": [
    {
      "key": "refreshMinutes",
      "type": "number",
      "label": { "en": "Refresh (min)", "zh": "刷新间隔（分钟）" },
      "default": 30,
      "min": 5,
      "max": 120,
      "step": 5
    }
  ]
}
```

关键字段说明：

- `surfaceStyle`：`card`（默认卡片壳）、`minimal`（圆角无标题栏）或 `frameless`（完全透明无边框）。
- `themeMode`：`adaptive`（跟随 OhMyTab 三大范式与明暗模式）或 `custom`（完全自主视觉风格）。
- `source`：远程使用 `{ "kind": "remote", "entryUrl": "https://..." }`；本地使用 `{ "kind": "local-pack", "packId": "...", "entryFile": "index.html" }`。

---

## 5. 双模式主题适配与 `omt-preset.css`

- **自适应模式（`themeMode: "adaptive"`）**：宿主同步 17 个语义 CSS 令牌到 `:root` 并设置 `data-paradigm` 与 `data-mode`：
  - 表面色：`--omt-bg`、`--omt-surface`、`--omt-surface-container`、`--omt-surface-container-high`
  - 强调色：`--omt-primary`、`--omt-on-primary`、`--omt-primary-container`、`--omt-on-primary-container`、`--omt-secondary-container`
  - 文本与边框：`--omt-text`、`--omt-text-muted`、`--omt-border`、`--omt-danger`、`--omt-font-sans`、`--omt-font-mono`
  - 几何圆角：`--omt-radius-card`、`--omt-radius-pill`
- 引入 `omt-preset.css`（约 `1.1 KB` gzip）即可获得零样板重置、等宽数字（`.omt-tabular`）、细滚动条（`.omt-scroll`）、胶囊标签（`.omt-chip`）、按钮（`.omt-btn`）与进度条样式。
- **自定义模式（`themeMode: "custom"`）**：搭配 `surfaceStyle: "frameless"` 可 100% 掌控画布视觉（如像素风、终端风、Canvas 粒子），仍可通过 `omt.onTheme()` 读取 `t.mode`（`"light" | "dark"`）。

---

## 6. 权限隔离与配额限制

### 实例隔离存储（`permissions.storage: true`）

- 宿主路由至 `widget-kv:<instanceId>:<key>`，同一小组件的多个实例互不冲突。
- 配额：**单实例总计 512 KB、单键 64 KB、最多 100 个键**，仅支持 JSON 可序列化数据。
- 删除小组件实例时自动清理；导出 `omt2:` 分享码时自动剥离以保护隐私。

### 白名单网络代理（`permissions.domains`）

- 仅允许填写真实公开域名（最多 16 个），拒绝通配符 `*`、端口、`http://`、`localhost`、`*.local` 与所有私网/回环 IP 段。
- 仅放行 `GET` / `HEAD`，固定 `credentials: 'omit'`，默认超时 `10s`，单次响应上限 `1 MB`。

---

## 7. SDK API 速查（`@ohmytab/widget-sdk`）

支持 ESM 引入（`import { omt } from '@ohmytab/widget-sdk';`）与 `<script src="./omt-sdk.iife.js"></script>`（挂载 `window.omt`）：

| 方法                                     | 说明                                                                                            |
| :--------------------------------------- | :---------------------------------------------------------------------------------------------- |
| `omt.init(options?)`                     | 握手并返回 `OmtContext`（`instanceId`、`size`、`locale`、`theme`、`config`、`lifecycle`）       |
| `omt.getContext()`                       | 同步获取最新上下文（初始化前为 `null`）                                                         |
| `omt.onTheme(cb)`                        | 订阅主题变化并自动写入 `--omt-*` 变量到 `:root`，返回取消订阅函数                               |
| `omt.onResize(cb)`                       | 订阅尺寸变化（`{ tileSize, width, height }`）                                                   |
| `omt.onLifecycle(cb)`                    | 订阅可见性与减弱动态偏好；**当 `visible === false` 时务必暂停定时器或 `requestAnimationFrame`** |
| `omt.onConfig(cb)`                       | 订阅用户在配置弹窗修改参数后的实时更新                                                          |
| `omt.storage.get / set / remove / clear` | 操作实例隔离的异步 KV 存储                                                                      |
| `omt.fetch(url, init?)`                  | 经由白名单代理发起 HTTPS `GET` / `HEAD` 请求                                                    |

---

## 8. 官方参考示例

- `examples/developer-sandbox/pixel-pomodoro/` — `custom` + `frameless` 像素风番茄钟
- `examples/developer-sandbox/particle-clock/` — `custom` + `frameless` 粒子时钟（含隐藏标签页停表）
- `examples/single-file-widget/` — 单文件 `.js` 快速示例
- `examples/blueprint-starter/` — 声明式 YAML 最小示例

英文完整模板代码也可参阅 [WIDGET-SDK.md](../../WIDGET-SDK.md)。
