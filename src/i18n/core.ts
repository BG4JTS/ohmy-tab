export type LocalePreference = 'auto' | 'zh-CN' | 'en-US';
export type ResolvedLocale = 'zh-CN' | 'en-US';

export const L1_LOCALE_KEY = 'omt:l1:locale';

/**
 * Minimal cold-start message set rendered on Frame 1 by NewTabApp, ClockWidget,
 * and OmniBarWidget. All Studio, Gallery, and secondary widget strings live in
 * per-locale lazy modules (`messages-en.ts` / `messages-zh.ts`).
 */
export const CORE_MESSAGES_EN = {
  // App Header & Footer
  'app.tryM3': 'Try Material 3',
  'app.m3Active': 'Material You · M3',
  'app.customize': 'Customize',
  'app.editLayout': 'Edit Desktop',
  'app.addTile': 'Add',
  'app.zenFocus': 'Focus',
  'app.exitZenFocus': 'Exit Focus',
  'app.shortcuts': 'Shortcuts',
  'app.footerHint': 'Press / or Ctrl+K to search · ? for shortcuts',
  'app.paradigm.zen-bento': 'Zen Bento Default',
  'app.paradigm.material-you-m3': 'Google Material Design 3 (HCT Dynamic Tonal)',
  'app.paradigm.terminal-mono': 'Terminal Mono (Hacker Grid)',

  // Clock
  'clock.ariaLabel': 'Current time and date',
  'clock.greeting.morning': 'Good morning',
  'clock.greeting.afternoon': 'Good afternoon',
  'clock.greeting.evening': 'Good evening',
  'clock.greeting.night': 'Good night',

  // OmniBar
  'omnibar.formLabel': 'Web search and commands',
  'omnibar.inputLabel': 'Search query, URL, = math, or > command',
  'omnibar.placeholder': 'Search {engine}, type = math or > command...',
  'omnibar.switchEngine': 'Switch search engine: {engine}',
  'omnibar.execute': 'Execute search',
  'omnibar.enginesLabel': 'Search engines',
  'omnibar.calcLabel': 'Calculator',
  'omnibar.calcCopyHint': 'Enter to copy',
  'omnibar.copied': 'Copied',
  'omnibar.commandsLabel': 'Commands',
  'omnibar.quickLinksLabel': 'Quick Links',
  'omnibar.cmd.zen': 'Switch to Zen Bento theme',
  'omnibar.cmd.m3': 'Switch to Material You (M3) theme',
  'omnibar.cmd.terminal': 'Switch to Terminal Mono theme',
  'omnibar.cmd.dark': 'Switch to Dark mode',
  'omnibar.cmd.light': 'Switch to Light mode',
  'omnibar.cmd.focus': 'Toggle Zen Focus mode',
  'omnibar.cmd.studio': 'Open Theme Studio',
  'omnibar.cmd.shortcuts': 'Show Keyboard Shortcuts',
  'omnibar.cmd.debug': 'Toggle Debug Mode',
  'omnibar.cmd.langZh': 'Switch language to 简体中文',
  'omnibar.cmd.langEn': 'Switch language to English',

  // Cold-start Dock / Modal Triggers
  'studio.title': 'Theme Studio',
  'desktop.done': 'Done',
  'desktop.galleryTitle': 'Add to Desktop',
  'wallpaper.centerTitle': 'Wallpaper Center',
} as const;

export type CoreMessageKey = keyof typeof CORE_MESSAGES_EN;

export const CORE_MESSAGES_ZH: Record<CoreMessageKey, string> = {
  // App Header & Footer
  'app.tryM3': '体验 Material 3',
  'app.m3Active': 'Material You · M3',
  'app.customize': '定制',
  'app.editLayout': '编辑桌面',
  'app.addTile': '添加',
  'app.zenFocus': '专注模式',
  'app.exitZenFocus': '退出专注',
  'app.shortcuts': '快捷键',
  'app.footerHint': '按 / 或 Ctrl+K 搜索 · 按 ? 查看快捷键',
  'app.paradigm.zen-bento': 'Zen Bento 默认范式',
  'app.paradigm.material-you-m3': 'Google Material Design 3（HCT 动态色调）',
  'app.paradigm.terminal-mono': 'Terminal Mono（极客终端网格）',

  // Clock
  'clock.ariaLabel': '当前时间与日期',
  'clock.greeting.morning': '早安',
  'clock.greeting.afternoon': '午后好',
  'clock.greeting.evening': '晚上好',
  'clock.greeting.night': '夜深了',

  // OmniBar
  'omnibar.formLabel': '网页搜索与命令面板',
  'omnibar.inputLabel': '输入搜索词、网址、= 算式或 > 命令',
  'omnibar.placeholder': '搜索 {engine}，输入 = 计算或 > 命令...',
  'omnibar.switchEngine': '切换搜索引擎：{engine}',
  'omnibar.execute': '执行搜索',
  'omnibar.enginesLabel': '搜索引擎',
  'omnibar.calcLabel': '即时计算',
  'omnibar.calcCopyHint': '回车复制结果',
  'omnibar.copied': '已复制',
  'omnibar.commandsLabel': '快捷命令',
  'omnibar.quickLinksLabel': '快捷导航',
  'omnibar.cmd.zen': '切换到 Zen Bento 主题',
  'omnibar.cmd.m3': '切换到 Material You (M3) 主题',
  'omnibar.cmd.terminal': '切换到 Terminal Mono 终端主题',
  'omnibar.cmd.dark': '切换到深色模式',
  'omnibar.cmd.light': '切换到浅色模式',
  'omnibar.cmd.focus': '切换 Zen 专注模式',
  'omnibar.cmd.studio': '打开主题工坊',
  'omnibar.cmd.shortcuts': '查看快捷键速查表',
  'omnibar.cmd.debug': '切换开发者调试模式',
  'omnibar.cmd.langZh': '切换界面语言为简体中文',
  'omnibar.cmd.langEn': 'Switch language to English',

  // Cold-start Dock / Modal Triggers
  'studio.title': '主题与布局工坊',
  'desktop.done': '完成',
  'desktop.galleryTitle': '添加到桌面',
  'wallpaper.centerTitle': '壁纸中心',
};

export function resolveLocale(pref: LocalePreference): ResolvedLocale {
  if (pref === 'zh-CN' || pref === 'en-US') {
    return pref;
  }
  if (typeof localStorage !== 'undefined') {
    try {
      const cached = localStorage.getItem(L1_LOCALE_KEY);
      if (cached === 'zh-CN' || cached === 'en-US') {
        return cached;
      }
    } catch {
      // Ignore storage restrictions
    }
  }
  if (typeof navigator !== 'undefined' && navigator.language) {
    return navigator.language.toLowerCase().startsWith('zh') ? 'zh-CN' : 'en-US';
  }
  return 'en-US';
}

export function persistLocaleL1(pref: LocalePreference): void {
  if (typeof localStorage === 'undefined') return;
  try {
    if (pref === 'auto') {
      localStorage.removeItem(L1_LOCALE_KEY);
    } else {
      localStorage.setItem(L1_LOCALE_KEY, pref);
    }
  } catch {
    // Ignore storage restrictions
  }
}

export function formatMessage(
  template: string,
  params?: Record<string, string | number>,
): string {
  if (!params) return template;
  let result = template;
  for (const [k, v] of Object.entries(params)) {
    result = result.replaceAll(`{${k}}`, String(v));
  }
  return result;
}
