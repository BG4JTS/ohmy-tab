---

title: 声明式蓝图 Schema、组件块与表达式参考
description: Spec v1 顶层字段、5 大类 19 种 Block 属性、7 种数据管线、零 eval 表达式与 14 种管道权威速查表。
---

# 声明式蓝图 Schema、组件块与表达式参考

本文档是 OhMyTab 声明式 YAML/JSON 小组件（`DECLARATIVE_SCHEMA_VERSION = 1`）的权威 Reference 字典，契约单一事实源位于 `src/widgets/declarative/schema.ts`。

> 新手入门与完整可复制示例请先阅读 [声明式 YAML 小组件实战入门](./declarative-quickstart.md)。

---

## 1. Spec v1 顶层字段与约束

| 字段             | 必填 | 说明与约束                                                                                                     |
| :--------------- | :--- | :------------------------------------------------------------------------------------------------------------- |
| `schemaVersion`  | 是   | 固定为 `1`                                                                                                     |
| `id`             | 是   | 小写字母、数字与连字符（`2–64` 字符）                                                                          |
| `version`        | 否   | Semver 版本号，默认 `1.0.0`                                                                                    |
| `name`           | 是   | 单字符串或双语对象 `{ en, zh }`                                                                                |
| `description`    | 否   | 单字符串或 `{ en, zh }`，最长 240 字符                                                                         |
| `author`         | 否   | 作者名，默认 `OhMyTab`                                                                                         |
| `category`       | 否   | `productivity` / `developer` / `reading` / `time` / `finance` / `creative`                                     |
| `icon`           | 否   | 图标标识，推荐 Phosphor 图标如 `ph:Sun`、`ph:Quotes`、`ph:Rss`                                                 |
| `defaultSize`    | 否   | 默认尺寸：`2x1` / `2x2` / `4x2` / `4x3`（默认 `2x2`）                                                          |
| `supportedSizes` | 否   | 支持的尺寸数组（1–4 项），默认包含全部 4 种尺寸                                                                |
| `surfaceStyle`   | 否   | 卡片表面风格：`card` / `minimal` / `frameless`（默认 `card`）                                                  |
| `permissions`    | 否   | `{ storage, domains, browser, lan }`；`domains` 最多 16 个精确公开域名，`browser` 仅限 `bookmarks`、`topSites` |
| `configSchema`   | 否   | 用户配置项数组（最多 24 项），支持 `string` / `number` / `boolean` / `select`                                  |
| `sources`        | 否   | 命名数据源字典（最多 8 个）                                                                                    |
| `actions`        | 否   | 命名动作字典（最多 16 个）                                                                                     |
| `layout`         | 是   | 布局根节点；最大嵌套深度 `10`，最大节点数 `120`                                                                |

### 多尺寸适配要点

- 每个小组件容器默认启用双轴容器查询（`container-type: size`，`@container omt-widget`）。
- 建议将 `supportedSizes` 与实际信息密度匹配：紧凑信息卡适合 `2x1` / `2x2`，列表、订阅与仪表盘适合 `4x2` / `4x3`。
- 合理使用 `stack`、`grid`（`columns: 1–6`）以及 `limit` 截断条数，避免在 `2x1` 下溢出或出现双滚动条。

---

## 2. 全量 Block 组件参考

所有 Block 均可携带通用字段：

- `when`：条件显示表达式（例如 `data.items.length > 0`）
- `each` / `as` / `limit`：列表循环渲染（最多 100 项）
- `action`：点击触发的动作引用（命名动作 ID 或内联动作对象）
- `className`：可选语义类名

### 2.1 Layout（`LayoutBlocks.tsx`）

| `type`    | 关键字段                                                                                                                         | 用途                               |
| :-------- | :------------------------------------------------------------------------------------------------------------------------------- | :--------------------------------- |
| `stack`   | `direction` (`vertical` \| `horizontal`), `gap` (`none` \| `xs` \| `sm` \| `md` \| `lg`), `align`, `justify`, `wrap`, `children` | 弹性堆叠容器（最多 40 子节点）     |
| `grid`    | `columns` (1–6), `gap`, `children`                                                                                               | 等宽网格布局容器（最多 40 子节点） |
| `header`  | `title`, `subtitle`, `icon`, `badge`                                                                                             | 卡片标准标题栏                     |
| `divider` | 无专属字段                                                                                                                       | 水平分隔线                         |
| `spacer`  | `size` (`xs` \| `sm` \| `md` \| `lg` \| `flex`)                                                                                  | 间距占位符                         |

### 2.2 Display（`DisplayBlocks.tsx`）

| `type`      | 关键字段                                                                                                                                                      | 用途           |
| :---------- | :------------------------------------------------------------------------------------------------------------------------------------------------------------ | :------------- |
| `text`      | `value`, `tone` (`default` \| `muted` \| `primary` \| `secondary` \| `tertiary` \| `danger`), `size` (`xs`–`xl`), `weight`, `truncate`, `mono`, `lines` (1–8) | 语义化文本渲染 |
| `badge`     | `label`, `tone`, `icon`                                                                                                                                       | 状态徽章       |
| `metric`    | `label`, `value`, `unit`, `delta`, `trend` (`up` \| `down` \| `neutral`), `icon`                                                                              | 核心数值指标卡 |
| `progress`  | `value`, `max` (默认 `100`), `label`, `showPercent`, `tone`                                                                                                   | 进度条         |
| `sparkline` | `values` (路径或数字数组，最多 64), `tone`, `height` (20–120), `showArea`                                                                                     | 迷你趋势折线图 |
| `heatmap`   | `cells`, `source`, `weeks` (4–26), `label`, `interactive`                                                                                                     | 活跃度热力图   |

### 2.3 Collection（`CollectionBlocks.tsx`）

| `type`      | 关键字段                                                                                                    | 用途                            |
| :---------- | :---------------------------------------------------------------------------------------------------------- | :------------------------------ |
| `list`      | `items`, `emptyText`, `titleField` (`title`), `subtitleField`, `metaField`, `urlField` (`url`), `iconField` | 通用键值列表                    |
| `feed`      | `items`, `emptyText`, `showDate`, `showSource`                                                              | RSS / Atom / JSON Feed 阅读列表 |
| `link-grid` | `items`, `columns` (1–6), `emptyText`, `showFavicon`                                                        | 快捷链接图标网格                |

### 2.4 Interactive & Time（`InteractiveBlocks.tsx` / `ProductivityBlocks.tsx`）

| `type`             | 关键字段                                                                 | 用途                    |
| :----------------- | :----------------------------------------------------------------------- | :---------------------- |
| `live-clock`       | `showSeconds`, `use24Hour`, `showDate`, `showLunar`, `worldClocksSource` | 实时时钟与农历/世界时间 |
| `countdown-view`   | `source`, `emptyText`                                                    | 倒数日视图              |
| `pomodoro-timer`   | `focusMinutes` (`25`), `breakMinutes` (`5`)                              | 番茄钟计时器            |
| `checklist-editor` | `source`, `placeholder`, `maxItems` (1–100)                              | 可编辑待办清单          |
| `note-pad`         | `source`, `placeholder`                                                  | 轻量便签编辑器          |
| `breathing-guide`  | `inhaleSeconds` (2–10), `holdSeconds` (0–10), `exhaleSeconds` (2–12)     | 呼吸引导动画            |

---

## 3. 7 种数据管线

实现位于 `src/widgets/declarative/data-pipeline.ts`：

| `type`      | 关键参数                                                                           | 说明                                                                                                                                                |
| :---------- | :--------------------------------------------------------------------------------- | :-------------------------------------------------------------------------------------------------------------------------------------------------- |
| `static`    | `data`                                                                             | 内联静态数据，零网络、零存储                                                                                                                        |
| `http-json` | `url`, `headers`, `refreshSeconds` (15–86400), `pick`, `fallback`                  | 拉取 JSON 并可选抽取字段；Open-Meteo 接口自动回填天气上下文桥                                                                                       |
| `rss-atom`  | `url`, `limit` (1–50), `refreshSeconds` (60–86400), `fallback`                     | 解析 RSS 2.0、Atom、JSON Feed v1.1 与 OPML                                                                                                          |
| `ical`      | `url`, `daysAhead` (1–90), `limit` (1–30), `refreshSeconds` (60–86400), `fallback` | 轻量 `.ics` 日历解析，自动回填日历上下文桥                                                                                                          |
| `local-kv`  | `key`, `defaultValue`, `builtinBinding`                                            | 实例隔离 KV（单实例上限 **64 KB**），或只读绑定内置数据（`quickLinks` / `todos` / `notes` / `countdowns` / `pomodoro` / `worldClocks` / `weather`） |
| `browser`   | `api` (`bookmarks` \| `topSites`), `limit` (1–48)                                  | 按需读取浏览器可选权限 API；未授权返回 `{ granted: false, items: [] }`                                                                              |
| `system`    | `kind`                                                                             | 纯离线本地系统源：`time`、`year-progress`、`context`、`weather-context`、`calendar-context`、`daily-seed`、`holiday-countdown`                      |

### 缓存与安全边界

- **LRU 缓存与请求去重**：远程源共享内存级 LRU 缓存（最多 **64** 条）与并发 in-flight 请求合并。
- **生态虚拟协议**：支持 `rsshub://`、`dailyhot://`、`newsnow://`，按用户设置的实例地址动态展开。
- **SSRF 与域名防护**：所有远程请求均经由 `src/utils/safe-fetch.ts`。仅当用户自创蓝图且显式开启 `permissions.lan: true` 时，才放行局域网白名单中的服务。

---

## 4. 零 `eval` 表达式、管道与动作

表达式引擎位于 `src/widgets/declarative/expr-engine.ts`，解析过程**完全不使用 `eval` 或 `new Function`**，并严格拦截 `__proto__`、`constructor`、`prototype` 原型污染键。

### 4.1 根上下文与语法

- 插值语法：`{{ data.meteo.current.temperature_2m | fixed:1 }}`
- 可用根上下文：`data`（数据源）、`config`（用户配置）、`system`（系统上下文）、`$item`（循环当前项）、`$index`（循环下标）
- 安全数学计算：`{{ calc(data.done / data.total * 100) | round }}`
- 条件运算符：`!`、`==`、`!=`、`>`、`<`、`>=`、`<=`

### 4.2 内置管道（14 种）

| 管道               | 示例                              | 说明                                       |
| :----------------- | :-------------------------------- | :----------------------------------------- |
| `compactNumber`    | `12400 -> 12.4K`                  | 紧凑数字缩写（`K` / `M` / `B`）            |
| `fixed:n`          | `3.14159 \| fixed:1`              | 保留 0–6 位小数                            |
| `round`            | `3.6 \| round`                    | 四舍五入为整数                             |
| `percent`          | `78.4 \| percent`                 | 四舍五入并追加 `%`                         |
| `relativeTime`     | `pubDate \| relativeTime`         | 相对时间（`just now`、`5m ago`、`in 2h`）  |
| `dateFormat:fmt`   | `ts \| dateFormat:"MM/DD"`        | 支持 `short`、`time` 及 `YYYY-MM-DD HH:mm` |
| `truncate:n`       | `title \| truncate:40`            | 超长文本截断并追加省略号（4–500）          |
| `default:val`      | `config.city \| default:"Tokyo"`  | 空值回退默认值                             |
| `upper` / `lower`  | `code \| upper`                   | 大小写转换                                 |
| `length`           | `data.links \| length`            | 获取数组或字符串长度                       |
| `split:sep`        | `tags \| split:","`               | 拆分为字符串数组                           |
| `pickByDay:salt`   | `items \| pickByDay:"fortune"`    | 按当天日期确定性选取一项                   |
| `pickByIndex:pool` | `idx \| pickByIndex:"吉,平,小吉"` | 按索引对逗号/竖线分隔池取模                |

### 4.3 内置交互动作（10 种）

- `open-url`：安全打开链接
- `copy-text`：复制文本到剪贴板
- `refresh`：刷新全部或指定 `source`
- `kv-set` / `kv-toggle` / `kv-append` / `kv-remove`：操作实例隔离的 64 KB KV 存储
- `kv-cycle`：按数组或模板顺序循环切换值（支持 `step`）
- `kv-random-pick`：从候选列表中随机抽取（支持 `avoidRepeat: true`）
- `open-config`：打开该小组件的配置面板

---

## 5. YAML 安全解析与 4+1 生态适配器

YAML 编解码使用内置零依赖解析器 `src/widgets/declarative/yaml-codec.ts`，严格禁止 Tab 缩进、重复键以及 `__proto__` / `constructor` / `prototype` 危险键。

生态适配器位于 `src/widgets/declarative/adapters/`：

| 适配器             | 源码文件                                                    | 支持范围                                                                           |
| :----------------- | :---------------------------------------------------------- | :--------------------------------------------------------------------------------- |
| **Glance**         | `src/widgets/declarative/adapters/glance-adapter.ts`        | 解析 Glance YAML 中的 `rss`、`hacker-news` 等组件                                  |
| **Homepage**       | `src/widgets/declarative/adapters/homepage-adapter.ts`      | 解析 `services.yaml` / `bookmarks.yaml`，归一化 `si:` / `sh:` / `di:` / `ph:` 图标 |
| **Adaptive Cards** | `src/widgets/declarative/adapters/adaptive-card-adapter.ts` | 转换 `TextBlock`、`FactSet`、`ColumnSet`、`Container`                              |
| **RSS / OPML**     | `src/widgets/declarative/adapters/feed-and-opml-builder.ts` | 单条订阅链接或 OPML 批量生成 Feed 卡片                                             |
