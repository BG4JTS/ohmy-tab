---

title: 国际化（i18n）架构与新增语种指南
description: 了解 OhMyTab 9 个按需加载命名空间、core 首屏体积硬预算、pnpm new:locale 脚手架与 pnpm audit:i18n 工作流。
---

# 国际化（i18n）架构与新增语种指南

OhMyTab 当前内置 `en-US` 与 `zh-CN`（注册表位于 `src/i18n/registry.ts`）。所有界面文案按命名空间拆分为轻量 TypeScript 字典，确保非首屏文案不会拖慢新标签页冷启动。

---

## 1. 9 个命名空间与加载策略

`scripts/i18n-audit-gate.mjs` 强制校验以下命名空间的对等性、占位符一致性与体积预算：

| 命名空间       | 加载策略         | 适用范围                                                                         |
| :------------- | :--------------- | :------------------------------------------------------------------------------- |
| `core`         | **首屏同步加载** | 极简通用词条、关键错误提示（硬预算：**最多 80 个 key**，原始体积 **<= 4.5 KB**） |
| `desktop`      | 懒加载           | 桌面网格、底部工具栏、右键菜单与快捷操作                                         |
| `studio`       | 懒加载           | 主题与布局工坊抽屉、Dotfiles 导出/导入                                           |
| `style-editor` | 懒加载           | 样式实验室、点选调样式与 Pro CSS Studio                                          |
| `wallpaper`    | 懒加载           | 壁纸引擎、图库弹窗、在线源与本地壁纸包                                           |
| `store`        | 懒加载           | 组件与应用商店、安装/更新与声明式编辑器                                          |
| `widgets`      | 懒加载           | 各内置小组件界面文案                                                             |
| `debug`        | 懒加载           | `DebugInspector` 调试面板                                                        |
| `help`         | 懒加载           | 帮助中心、快捷键与零遥测反馈                                                     |

---

## 2. 新增一种语言（4 步走）

以新增日语（`ja-JP`）为例：

### 第 1 步：运行脚手架命令

从 `en-US` 复制 9 个命名空间并自动重写导出前缀：

```bash
pnpm new:locale ja-JP
```

### 第 2 步：注册语言元数据

编辑 `src/i18n/registry.ts`：

- 向 `LOCALE_REGISTRY` 添加元数据（`code`、`label`、`nativeLabel`、`fallbackChain`、`commandId`、`commandKeywords`）。
- 向 `SUPPORTED_LOCALES` 数组追加 `'ja-JP'`。

### 第 3 步：挂载懒加载器

编辑 `src/i18n/runtime.ts`，按终端打印的指引将新语言的命名空间动态 `import()` 加入 `NAMESPACE_LOADERS`，并在 `loadedDicts` 初始化 `{}`。

### 第 4 步：添加浏览器商店元数据（可选）

在 `public/_locales/<locale>/messages.json`（如 `ja_JP`，注意目录名使用下划线）补充扩展名称与简介。

---

## 3. 日常翻译维护与门禁校验

```bash
# 扫描缺失键、占位符不一致、死 key 与 core 体积预算
pnpm audit:i18n

# 自动向缺失键的语言文件追加 "TODO: <en-US 原文>" 占位条目
pnpm audit:i18n --fix

# 严格模式：存在未翻译的 TODO 占位即报错
pnpm audit:i18n --strict-todo
```

提交 PR 前运行：

```bash
pnpm audit:i18n && pnpm typecheck && pnpm check
```

---

## 4. 相关文档

- [本地开发、UI 规范与首个 PR 实战](./development-and-pr.md)
- [社区市场投稿指南](../creators/publishing-to-registry.md)
- [分级新手任务池](../good-first-issues.md)
