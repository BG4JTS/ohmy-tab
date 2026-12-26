export type SiteLocale = 'zh' | 'en';

export function detectLocale(): SiteLocale {
  if (typeof navigator === 'undefined') return 'zh';
  try {
    const saved = localStorage.getItem('omt-site:locale');
    if (saved === 'zh' || saved === 'en') return saved;
  } catch {
    // ignore
  }
  return navigator.language.toLowerCase().startsWith('zh') ? 'zh' : 'en';
}

export const COPY = {
  zh: {
    nav: {
      paradigms: '范式',
      studio: '主题工坊',
      wallpapers: 'WE 动态壁纸',
      widgets: '30 款组件',
      privacy: '隐私',
      install: '安装 Edge 扩展',
    },
    hero: {
      line1: '生来顺手',
      line2: '生而由你。',
      sloganCounterpart: 'Ready from tab one. Built to be yours.',
      descriptor:
        '开源、零追踪 Chrome & Edge 新标签页 · <16ms 零白屏 · 原生适配 Wallpaper Engine 动态壁纸',
      ctaEdge: '安装 Edge 扩展',
      ctaChromePending: 'Chrome 离线直装',
      ctaChromeLive: '安装 Chrome 扩展',
      ctaGithub: 'GitHub',
      plateCaption: 'OhMyTab · Material You M3 暗色实机渲染（2880×1800 Retina）',
    },
    monolith: {
      figure: '<16ms',
      caption:
        '同步 L1 boot.js（1.20 KB）在 React 挂载前直接完成首帧涂色，彻底消灭白屏闪烁。',
      blinkEgg: '人眨一次眼大约需要 300ms —— 足够 OhMyTab 完整亮屏 18 次。',
      blinkHint: '点击数字',
      manifesto: [
        '你每天打开新标签页五十次。',
        '它不该用广告与白屏消耗你的注意力，',
        '也不该因为「极简」而剥夺你调校器物的乐趣。',
      ],
      facts: [
        { value: '1.20 KB', label: '同步首帧 boot.js 体积（上限 1.5 KB）' },
        { value: '18.47 KB', label: '冷启动入口 JS gzip 体积（上限 32 KB）' },
        { value: '02', label: '仅两项默认基础权限（storage / unlimitedStorage）' },
        { value: '36 / 36', label: '全范式 × 明暗 × 色种 WCAG AA 自动化门禁' },
      ],
    },
    paradigms: {
      heading: '三套设计范式',
      sub: '不是换一个强调色，而是三套完整自洽的圆角、材质、色阶与动效语言。',
      items: [
        {
          index: '01',
          watermark: 'ZEN BENTO',
          name: 'Zen Bento',
          spec: '16px 圆角 · 1px 折光边线 · 矿石中性色 · 180ms 缓出',
          caption: '默认出厂范式。沉静的建筑秩序与清晰对比，第一眼就顺手。',
          alt: 'OhMyTab Zen Bento 2880x1800 Retina 实机截图',
        },
        {
          index: '02',
          watermark: 'MATERIAL 3',
          name: 'Material Design 3',
          spec: '28px 容器 · 全药丸控件 · HCT 动态色阶 · 0px 纯净表面 · 400ms',
          caption:
            '原生 @material/material-color-utilities HCT 引擎，壁纸实时取色，零模糊纯粹层级。',
          alt: 'OhMyTab Material Design 3 2880x1800 Retina 实机截图',
        },
        {
          index: '03',
          watermark: 'TERMINAL',
          name: 'Terminal Mono',
          spec: '4px 锐利直角 · 拓扑栅格 · 磷光信号 · 等宽字体节奏',
          caption: '面向极客与开发者的精密坐标网格，零冗余装饰，只留纯粹信号。',
          alt: 'OhMyTab Terminal Mono 2880x1800 Retina 实机截图',
        },
      ],
    },
    studio: {
      heading: '把插件真正的主题工坊，直接搬到这里。',
      sub: '右侧就是 OhMyTab 真实的主题与布局工坊侧边栏，背后运行着扩展源码中同一套 HCT 色彩引擎。点按任意范式、色种或明暗模式，左侧真实新标签页画布即时响应。',
      drawerTitle: '主题与布局工坊',
      sectionParadigm: '设计语言范式',
      sectionMode: '明暗模式',
      sectionSeed: '种子色',
      sectionVariant: 'M3 动态色彩变体',
      sectionFont: '字体风格',
      modes: { dark: '深色', light: '浅色' },
      fonts: { sans: '系统无衬线', serif: '人文衬线', mono: '极客等宽' },
      omniPlaceholder: '搜索 Google，输入 = 计算或 > 命令...',
      tasksTitle: '今日待办',
      tasksPlaceholder: '添加一条关键任务...',
      notesTitle: '灵感速记',
      notesBody:
        '生来顺手，生而由你。三套范式、三层样式工作室与本地 Dotfiles，零云端锁死。',
      layers: [
        {
          code: 'L1',
          name: 'Style Lab 视觉微调',
          desc: '一键风格配方与语义令牌滑块，实时控制圆角、表面透明度与模糊度。',
        },
        {
          code: 'L2',
          name: '点击拾取样式检查器',
          desc: '基于 data-omt-part 契约，直接点选画布上任意元素就地修改样式与插槽内容。',
        },
        {
          code: 'L3',
          name: 'Pro CSS 工作室与安全复位',
          desc: '内置 --omt-* 令牌与选择器自动补全；万一写错样式，一键 Safe Style Mode 无损恢复。',
        },
      ],
    },
    wallpapers: {
      giant: '0% GPU',
      heading: '原生适配 Wallpaper Engine（WE）动态壁纸。切后台 0% GPU。',
      sub: '无需常驻客户端、零后台进程——直接导入你的 Wallpaper Engine 创意工坊 .pkg 2D 场景包、Web 交互壁纸与 4K 视频壁纸，全在本地浏览器 OPFS 中高速运行；切走标签页的瞬间，渲染循环自动冻结归零。',
      alt: 'OhMyTab 星空沉浸 Showcase 模式 2880x1800 Retina 实机截图',
      engines: [
        {
          index: '01',
          name: 'Wallpaper Engine（WE）原生 .pkg WebGL2 渲染器',
          detail:
            '直接流式解包 WE 创意工坊 PKGV 归档至本地 OPFS，完整解码 TEXV/TEXI/TEXB/TEXS 纹理（含 S3TC DXT / BC7 与精灵图），原生还原正交图层、12 种 GLSL 特效、2D 粒子发射器、鼠标视差与 BGM 音频频谱。',
        },
        {
          index: '02',
          name: 'WE Web 动态包 & 本地 4K 视频壁纸沙箱',
          detail:
            '完整支持 Wallpaper Engine 的 Web / Video 类型壁纸包：在严格隔离的 null-origin MV3 沙箱（pack-sandbox.html）中安全运行，自动解析 project.json 生成实时属性滑块与开关。',
        },
        {
          index: '03',
          name: '7 套 DPR 感知生成式画布 & 在线精选图库',
          detail:
            '内置 Aurora、Starfield、Rain、Waves、Constellation、Mesh Flow、Matrix 七套离线实时画布，同时支持每日 Bing、Unsplash、Wallhaven、NASA / Wikimedia、Pexels 定时轮换。',
        },
        {
          index: '04',
          name: '深浅模式独立场景绑定 & 长按 Space 沉浸赏图',
          detail:
            '可为浅色与深色模式分别绑定两套壁纸（随系统切换自动联动 Material You M3 重取色），长按 Space 或双击空白处立即隐去全部 UI 进入纯净 Showcase 模式。',
        },
      ],
    },
    widgets: {
      giant: '30',
      heading: '30 款小组件，声明式免审核 OTA 热更新。',
      sub: '9 款零延迟核心离线原语 + 21 款声明式在线组件。组件以纯 JSON/YAML 蓝图经由 jsDelivr CDN 与 GitHub Pages 双轨分发——免等待应用商店审核，更新同时严格保留你的本地配置。',
      otaLabel: '当前 OTA 清单',
      tabs: {
        all: '全部',
        fun: '趣味仪式感',
        productivity: '效率与日程',
        developer: '开发者与自托管',
        info: '资讯与热榜',
        core: '离线核心',
      },
      colName: '组件',
      colDesc: '说明',
      colSizes: '响应式尺寸',
      colChannel: '分发方式',
      coreBadge: '离线内置',
      otaBadge: 'OTA 声明式',
      adaptersTitle: '4+1 开放生态适配器与零信任沙箱',
      adapters: [
        {
          name: 'Glance / Homepage / Adaptive Cards / RSS-OPML',
          desc: '直接导入你现有的开源仪表盘 YAML 配置或订阅源，零重写迁移到 OhMyTab Bento 网格。',
        },
        {
          name: 'Null-Origin MV3 沙箱 & @ohmytab/widget-sdk',
          desc: '第三方 .omtw / .js 组件严格隔离在 widget-sandbox.html 中，经 Valibot 校验的 omt:* RPC 桥通信，附带四档开发者开关与全局 Kill Switch。',
        },
      ],
    },
    privacy: {
      heading: '隐私不是口号，是两行清单。',
      sub: '打开浏览器扩展详情页就能亲自核对。默认仅声明 storage 与 unlimitedStorage，一切敏感权限全部保持未授权，直到你主动开启对应功能。',
      defaultLabel: '默认权限（manifest.json · 仅 2 项）',
      optionalLabel: '按需可选权限（optional_permissions · 默认未授权）',
      grantedText: '已声明 · 本地存储',
      notGrantedText: '默认未授权',
      optionalPerms: [
        { key: 'bookmarks', desc: '仅在你启用 OmniBar 书签搜索或书签组件时询问' },
        { key: 'topSites', desc: '仅在你主动添加「最常访问站点」组件时询问' },
        {
          key: 'favicon',
          desc: '仅用于本地读取浏览器缓存站点图标，零第三方图标服务追踪',
        },
      ],
      dotfilesTitle: 'Dotfiles · 完整配置归你所有',
      dotfilesDesc:
        '按领域切片导出为纯文本 JSON，或生成脱敏 omt2: 分享码。换设备、重装浏览器、或把整套主题发给朋友，三秒无损还原。',
      copyBtn: '复制示例分享码',
      copiedBtn: '已复制',
    },
    coda: {
      sloganLine: '生来顺手，生而由你。',
      sloganSub: 'Ready from tab one. Built to be yours.',
      filmPending: '100 秒旗舰宣传片 · 即将于 B站首映',
      filmLive: '观看 100 秒 B站旗舰宣传片',
      wishLink: '想要什么小组件？去 GitHub 许愿（高赞直推 OTA）',
      ctaEdge: '安装 Edge 扩展',
      ctaChromePending: 'Chrome 离线直装',
      ctaChromeLive: '安装 Chrome 扩展',
      ctaGithub: 'GitHub 源码',
      eggHint: '长按 Space 进入 Showcase · 连点 Logo 切换光束色种',
    },
    showcase: {
      caption: 'OhMyTab Showcase · 松开 Space 返回',
    },
    chromeModal: {
      title: 'Chrome 商店审核中 · 30 秒官方直装',
      desc: 'Google Chrome Web Store 开发者账号正在审核中。立即从 GitHub Releases 下载官方构建包，完整功能与 OTA 同步全部可用。',
      steps: [
        '前往 GitHub Releases 下载最新 chrome-mv3.zip 并解压',
        '打开 chrome://extensions 并开启右上角「开发者模式」',
        '点击「加载已解压的扩展程序」选择解压目录',
      ],
      openReleases: '前往 GitHub Releases',
      edgeAlt: '或直接从 Microsoft Edge 商店一键安装',
      close: '关闭',
    },
    footer: {
      feedback: '反馈中心',
      privacy: '隐私政策',
      terms: '使用条款',
      releases: '发行日志',
      registry: 'Static Registry API',
      license: 'GPL-3.0-or-later 开源协议',
    },
  },
  en: {
    nav: {
      paradigms: 'Paradigms',
      studio: 'Studio',
      wallpapers: 'WE Engine',
      widgets: '30 Widgets',
      privacy: 'Privacy',
      install: 'Install on Edge',
    },
    hero: {
      line1: 'Ready from tab one.',
      line2: 'Built to be yours.',
      sloganCounterpart: '生来顺手，生而由你。',
      descriptor:
        'Open-source, zero-telemetry New Tab for Chrome & Edge · Sub-16ms zero-FOUC · Native Wallpaper Engine scenes',
      ctaEdge: 'Install on Edge',
      ctaChromePending: 'Chrome Direct ZIP',
      ctaChromeLive: 'Install on Chrome',
      ctaGithub: 'GitHub',
      plateCaption: 'OhMyTab · Material You M3 dark real capture (2880×1800 Retina)',
    },
    monolith: {
      figure: '<16ms',
      caption:
        'Synchronous L1 boot.js (1.20 KB) paints accurate tokens before React mounts, eliminating white-flash cold starts.',
      blinkEgg:
        'A human blink takes ~300ms — long enough for OhMyTab to paint 18 times.',
      blinkHint: 'Click figure',
      manifesto: [
        'You open a new tab fifty times a day.',
        'It should never burn your attention with ads and white flashes,',
        'nor strip away the joy of tuning your own space.',
      ],
      facts: [
        { value: '1.20 KB', label: 'Synchronous boot.js raw size (budget <= 1.5 KB)' },
        { value: '18.47 KB', label: 'Cold-start entry JS gzip (budget <= 32 KB)' },
        { value: '02', label: 'Default manifest permissions only' },
        {
          value: '36 / 36',
          label: 'Automated WCAG AA contrast matrix across all combos',
        },
      ],
    },
    paradigms: {
      heading: 'Three Design Paradigms',
      sub: 'Not an accent swap. Three self-consistent systems of geometry, elevation, color space, and motion.',
      items: [
        {
          index: '01',
          watermark: 'ZEN BENTO',
          name: 'Zen Bento',
          spec: '16px radius · 1px refraction · mineral neutrals · 180ms ease',
          caption:
            'Default out of the box. Calm architectural clarity that feels right on tab one.',
          alt: 'OhMyTab Zen Bento 2880x1800 Retina screenshot',
        },
        {
          index: '02',
          watermark: 'MATERIAL 3',
          name: 'Material Design 3',
          spec: '28px containers · full-pill controls · HCT tonal ladder · 0px blur · 400ms',
          caption:
            'Powered by @material/material-color-utilities HCT color space with live wallpaper quantization.',
          alt: 'OhMyTab Material Design 3 2880x1800 Retina screenshot',
        },
        {
          index: '03',
          watermark: 'TERMINAL',
          name: 'Terminal Mono',
          spec: '4px sharp corners · topo grid · phosphor signal · monospace rhythm',
          caption:
            'A razor-sharp developer coordinate grid stripped of all visual noise.',
          alt: 'OhMyTab Terminal Mono 2880x1800 Retina screenshot',
        },
      ],
    },
    studio: {
      heading: 'The actual Theme Studio, running live right here.',
      sub: 'On the right sits OhMyTab’s real Theme & Layout Studio sidebar, powered directly by the exact HCT color engine from the extension source. Switch any paradigm, seed color, variant, or mode and watch the real workspace respond immediately.',
      drawerTitle: 'Theme Studio',
      sectionParadigm: 'DESIGN PARADIGM',
      sectionMode: 'COLOR MODE',
      sectionSeed: 'SEED COLOR',
      sectionVariant: 'M3 DYNAMIC VARIANT',
      sectionFont: 'TYPOGRAPHY',
      modes: { dark: 'Dark', light: 'Light' },
      fonts: { sans: 'System Sans', serif: 'Editorial Serif', mono: 'Terminal Mono' },
      omniPlaceholder: 'Search Google, type = math or > command...',
      tasksTitle: 'Tasks',
      tasksPlaceholder: 'Add a key task for today...',
      notesTitle: 'Scratchpad',
      notesBody:
        'Ready from tab one. Built to be yours. Three paradigms, 3-layer Style Studio, and plain-text Dotfiles.',
      layers: [
        {
          code: 'L1',
          name: 'Style Lab Visual Sliders',
          desc: 'One-click style recipes and live controls for radii, surface opacity, and glass blur.',
        },
        {
          code: 'L2',
          name: 'Click-to-Style Inspector',
          desc: 'Built on the data-omt-part contract: click any element on canvas to tune its live tokens on the spot.',
        },
        {
          code: 'L3',
          name: 'Pro CSS Studio & Safe Recovery',
          desc: 'Token and selector autocomplete built in, backed by one-click Safe Style Mode rollback.',
        },
      ],
    },
    wallpapers: {
      giant: '0% GPU',
      heading: 'Native Wallpaper Engine (WE) scenes. 0% GPU when hidden.',
      sub: 'No resident desktop daemon required. Import Wallpaper Engine .pkg 2D scenes, Web packs, and 4K videos straight into local OPFS — and the instant you switch tabs, the render loop freezes to 0% GPU.',
      alt: 'OhMyTab starfield Showcase Mode 2880x1800 Retina screenshot',
      engines: [
        {
          index: '01',
          name: 'Native Wallpaper Engine (WE) .pkg WebGL2 Renderer',
          detail:
            'Stream-unpacks WE PKGV archives into local OPFS, decodes TEXV/TEXI/TEXB/TEXS textures (S3TC DXT / BC7 & sprite sheets), and renders orthographic layers, 12 GLSL effects, 2D particle emitters, parallax, and BGM FFT audio.',
        },
        {
          index: '02',
          name: 'WE Web Packs & 4K Video Null-Origin Sandbox',
          detail:
            'Runs Wallpaper Engine Web and Video packs inside a strict null-origin MV3 sandbox (pack-sandbox.html), auto-generating live sliders and toggles from project.json.',
        },
        {
          index: '03',
          name: '7 Procedural Live Canvases & Online Galleries',
          detail:
            'Aurora, Starfield, Rain, Waves, Constellation, Mesh Flow, and Matrix offline HiDPI canvases, plus Daily Bing, Unsplash, Wallhaven, NASA / Wikimedia, and Pexels rotation.',
        },
        {
          index: '04',
          name: 'Light/Dark Scene Binding & Hold-Space Showcase',
          detail:
            'Bind independent scenes to Light and Dark modes with optional M3 re-quantization, and hold Space or double-click blank space to dissolve all UI chrome.',
        },
      ],
    },
    widgets: {
      giant: '30',
      heading: '30 widgets, delivered over-the-air without store delays.',
      sub: '9 offline core primitives plus 21 declarative OTA widgets shipped as pure JSON/YAML over jsDelivr CDN and GitHub Pages — zero remote JS execution, and updates never overwrite your local settings.',
      otaLabel: 'Live OTA Revision',
      tabs: {
        all: 'All',
        fun: 'Fun & Ritual',
        productivity: 'Productivity',
        developer: 'Developer & Homelab',
        info: 'Feeds & Trends',
        core: 'Offline Core',
      },
      colName: 'Widget',
      colDesc: 'Description',
      colSizes: 'Tile Sizes',
      colChannel: 'Delivery',
      coreBadge: 'Offline Core',
      otaBadge: 'Declarative OTA',
      adaptersTitle: '4+1 Ecosystem Adapters & Null-Origin Sandbox',
      adapters: [
        {
          name: 'Glance / Homepage / Adaptive Cards / RSS-OPML',
          desc: 'Import your existing open-source dashboard YAML blueprints or feed subscriptions straight into the Bento grid.',
        },
        {
          name: 'Null-Origin MV3 Sandbox & @ohmytab/widget-sdk',
          desc: 'Third-party .omtw / .js widgets execute isolated in widget-sandbox.html over a Valibot-validated omt:* RPC bridge with 4-tier Developer Options and a global Kill Switch.',
        },
      ],
    },
    privacy: {
      heading: 'Privacy is not copy. It is two lines in manifest.json.',
      sub: 'Inspect the extension permissions directly in your browser. Only storage and unlimitedStorage are declared by default; everything sensitive remains ungranted until you opt in.',
      defaultLabel: 'Default Permissions (manifest.json · 2 only)',
      optionalLabel:
        'Optional Permissions (optional_permissions · Not granted by default)',
      grantedText: 'Declared · Local storage',
      notGrantedText: 'Not granted',
      optionalPerms: [
        {
          key: 'bookmarks',
          desc: 'Requested only when you enable OmniBar bookmark search or the Bookmarks widget',
        },
        { key: 'topSites', desc: 'Requested only when you add the Top Sites widget' },
        {
          key: 'favicon',
          desc: 'Reads local browser icon cache only — zero third-party favicon trackers',
        },
      ],
      dotfilesTitle: 'Dotfiles · Your workspace stays yours',
      dotfilesDesc:
        'Export domain-sliced JSON or generate sanitized omt2: share codes for lossless migration across machines.',
      copyBtn: 'Copy sample share code',
      copiedBtn: 'Copied',
    },
    coda: {
      sloganLine: 'Ready from tab one. Built to be yours.',
      sloganSub: '生来顺手，生而由你。',
      filmPending: '100-second showcase film · Premiering soon on Bilibili',
      filmLive: 'Watch the 100-second showcase film on Bilibili',
      wishLink: 'Request a widget on GitHub (top votes ship via OTA)',
      ctaEdge: 'Install on Edge',
      ctaChromePending: 'Chrome Direct ZIP',
      ctaChromeLive: 'Install on Chrome',
      ctaGithub: 'GitHub Source',
      eggHint: 'Hold Space for Showcase · Triple-click logo to shift accent beam',
    },
    showcase: {
      caption: 'OhMyTab Showcase · Release Space to return',
    },
    chromeModal: {
      title: 'Chrome Web Store Pending · 30-Second Direct Install',
      desc: 'Our Chrome Web Store developer account is under review. Download the official GitHub Release ZIP now with full features and live OTA sync.',
      steps: [
        'Download the latest chrome-mv3.zip from GitHub Releases and unzip it',
        'Open chrome://extensions and enable Developer Mode in the top right',
        'Click Load unpacked and select the extracted folder',
      ],
      openReleases: 'Open GitHub Releases',
      edgeAlt: 'Or install directly on Microsoft Edge Add-ons',
      close: 'Close',
    },
    footer: {
      feedback: 'Feedback',
      privacy: 'Privacy Policy',
      terms: 'Terms of Use',
      releases: 'Releases',
      registry: 'Static Registry API',
      license: 'GPL-3.0-or-later License',
    },
  },
} as const;
