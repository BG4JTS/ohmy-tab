---

title: 声明式 YAML 小组件实战入门
description: 无需 React 或 iframe 沙箱，5 分钟通过浏览器派生编辑或本地脚手架写出你的第一个原生 Bento 小组件。
---

# 声明式 YAML 小组件实战入门

声明式小组件（Declarative Widgets）是 OhMyTab 推荐的 **L1 扩展方式**：只需一份 YAML（或 JSON）蓝图，即可直接渲染为原生 Bento 卡片，自动继承多范式主题、亮暗模式与双轴容器查询，**零 JavaScript 执行、零 iframe 开销**。

> - 查全量 Schema、19 种 Block 与 14 种管道：阅读 [声明式蓝图权威参考](./declarative-reference.md)。
> - 需要完整 HTML/CSS/JS 自由画布：阅读 [JS 沙箱小组件与 Widget SDK](./widget-sdk.md)。

---

## 1. 两条创作工作流

### 路径 A：浏览器内零环境创作（最快）

1. 在新标签页右键任意现有声明式小组件卡片。
2. 选择 **编辑 / 派生蓝图（YAML）**，在内置编辑器中直接修改文字、字段或布局。
3. 实时预览满意后保存为本地自定义卡片，或导出 YAML 分享给他人。

### 路径 B：本地仓库脚手架（适合投稿官方市场）

```bash
pnpm new:blueprint <your-id>
```

也可以参考仓库中的最小示例 [examples/blueprint-starter/](../../../examples/blueprint-starter/)。完成编写后将蓝图放入 `registry/blueprints/<your-id>.yaml`，并运行：

```bash
pnpm validate:registry
```

---

## 2. 配方一：纯离线可配置卡片 + 本地 KV 计数

这个最小配方演示如何结合 `configSchema`（用户配置项）、`local-kv`（实例隔离持久化存储）和 `actions`（点击交互动作）制作一个纯离线喝水打卡卡片：

```yaml
schemaVersion: 1
id: water-intake-demo
version: 1.0.0
name:
  en: Water Intake
  zh: 饮水打卡
description:
  en: Offline daily water cup counter with one-tap increment.
  zh: 纯离线每日饮水杯数记录，支持一键加一杯与重置。
author: OhMyTab Community
category: creative
icon: ph:Drop
defaultSize: 2x2
supportedSizes: [2x1, 2x2]
surfaceStyle: card
permissions:
  storage: true
  domains: []
configSchema:
  - key: goal
    type: number
    label:
      en: Daily goal (cups)
      zh: 每日目标（杯）
    default: 8
    min: 1
    max: 20
sources:
  cups:
    type: local-kv
    key: cups
    defaultValue: 0
actions:
  addCup:
    type: kv-set
    source: cups
    value: "{{ calc(data.cups + 1) | round }}"
  resetCups:
    type: kv-set
    source: cups
    value: 0
layout:
  type: stack
  direction: vertical
  gap: sm
  justify: between
  children:
    - type: header
      title: 饮水打卡
      icon: ph:Drop
    - type: metric
      label: 今日已喝
      value: "{{ data.cups }}"
      unit: 杯
    - type: progress
      value: "{{ data.cups }}"
      max: "{{ config.goal | default:8 }}"
      showPercent: true
    - type: stack
      direction: horizontal
      gap: xs
      children:
        - type: badge
          label: +1 杯
          tone: primary
          action: addCup
        - type: badge
          label: 重置
          tone: default
          action: resetCups
```

---

## 3. 配方二：接入公开 HTTP JSON 接口的指标卡片

通过 `http-json` 数据源拉取公开 API，并在 `permissions.domains` 中显式声明精确域名（拒绝通配符和内网地址）：

```yaml
schemaVersion: 1
id: github-stars-demo
version: 1.0.0
name:
  en: Repo Stars
  zh: 仓库 Star 看板
description:
  en: Displays live star and fork counts for a public GitHub repository.
  zh: 展示指定公开 GitHub 仓库的 Star 与 Fork 数量。
author: OhMyTab Community
category: developer
icon: ph:GithubLogo
defaultSize: 2x2
supportedSizes: [2x1, 2x2, 4x2]
surfaceStyle: card
permissions:
  storage: false
  domains:
    - api.github.com
configSchema:
  - key: repo
    type: string
    label:
      en: Repository (owner/name)
      zh: 仓库名（owner/name）
    default: BG4JTS/ohmy-tab
sources:
  repoData:
    type: http-json
    url: "https://api.github.com/repos/{{ config.repo }}"
    refreshSeconds: 1800
    fallback:
      stargazers_count: 0
      forks_count: 0
layout:
  type: stack
  direction: vertical
  gap: sm
  children:
    - type: header
      title: "{{ config.repo }}"
      icon: ph:GithubLogo
    - type: grid
      columns: 2
      gap: sm
      children:
        - type: metric
          label: Stars
          value: "{{ data.repoData.stargazers_count | compactNumber }}"
          icon: ph:Star
        - type: metric
          label: Forks
          value: "{{ data.repoData.forks_count | compactNumber }}"
          icon: ph:GitFork
```

---

## 4. 配方三：多尺寸自适应 RSS / Feed 列表卡片

支持生态虚拟协议（`rsshub://`、`dailyhot://`、`newsnow://`）以及标准 `https://` 订阅源，并在 `feed` 区块中控制显示密度，避免在 `2x2` 下拥挤或出现双滚动条：

```yaml
schemaVersion: 1
id: hn-feed-demo
version: 1.0.0
name:
  en: Tech Headlines
  zh: 科技头条订阅
description:
  en: Compact RSS reader card for Hacker News or any public feed.
  zh: 轻量 RSS 阅读卡片，默认展示 Hacker News 或任意公开订阅源。
author: OhMyTab Community
category: reading
icon: ph:Rss
defaultSize: 4x2
supportedSizes: [2x2, 4x2, 4x3]
surfaceStyle: card
permissions:
  storage: false
  domains:
    - hnrss.org
configSchema:
  - key: feedUrl
    type: string
    label:
      en: Feed URL
      zh: 订阅源地址
    default: "https://hnrss.org/frontpage"
sources:
  articles:
    type: rss-atom
    url: "{{ config.feedUrl }}"
    limit: 8
    refreshSeconds: 900
    fallback: []
layout:
  type: stack
  direction: vertical
  gap: xs
  children:
    - type: header
      title: 科技头条
      icon: ph:Rss
    - type: feed
      items: data.articles
      showDate: true
      showSource: false
      emptyText: 暂无最新内容
```

---

## 5. 发布前自检清单

- **域名最小化**：`permissions.domains` 仅填写实际请求的精确公开域名。
- **空状态兜底**：为所有远程源提供合理的 `fallback`，为列表提供 `emptyText`。
- **双语元信息**：`name`、`description` 与 `configSchema[*].label` 尽量同时填写 `en` 与 `zh`。
- **校验命令**：运行 `pnpm validate:registry`，确认 Valibot Schema 与安全检查 0 报错。

---

## 6. 下一步

- 查阅完整属性与表达式语法：[声明式蓝图权威参考](./declarative-reference.md)
- 上架到官方在线市场：[社区市场投稿指南](./publishing-to-registry.md)
