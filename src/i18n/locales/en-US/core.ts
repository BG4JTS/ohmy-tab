/**
 * Frame-1 cold-start messages for NewTabApp, ClockWidget, OmniBarWidget, and Dock.
 * Keep strictly minimal — guarded by `pnpm audit:i18n` core-budget check.
 */
export const EN_CORE = {
  // App Header & Dock
  'app.tryM3': 'Try Material 3',
  'app.m3Active': 'Material You · M3',
  'app.editLayout': 'Edit Desktop',
  'app.zenFocus': 'Focus',
  'app.exitZenFocus': 'Exit Focus',
  'app.showcase': 'Wallpaper Showcase',
  'app.stylePicker': 'Click-to-Style',
  'app.shortcuts': 'Shortcuts',
  'app.paradigm.zen-bento': 'Zen Bento Default',
  'app.paradigm.material-you-m3': 'Google Material Design 3 (HCT Dynamic Tonal)',
  'app.paradigm.terminal-mono': 'Terminal Mono (Hacker Grid)',

  // Clock
  'clock.ariaLabel': 'Current time and date',
  'clock.hideHero': 'Hide hero clock',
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
  'omnibar.clearInput': 'Clear search',
  'omnibar.suggestionsLabel': 'Suggestions',
  'omnibar.historyLabel': 'Recent Searches',
  'omnibar.clearHistory': 'Clear',
  'omnibar.removeHistory': 'Remove from history',
  'omnibar.visitUrl': 'Open URL',
  'omnibar.fillQuery': 'Fill into search bar',
  'omnibar.bookmarkBadge': 'Bookmark',
  'omnibar.suggestOn': 'Suggestions: On',
  'omnibar.suggestOff': 'Suggestions: Off',
  'omnibar.hintKeys': '↑↓ select · Enter search · Ctrl+↵ new tab',
  'omnibar.searching': 'Completing...',
  'omnibar.grantPermission': 'Allow {host} for live suggestions',
  'omnibar.cmd.zen': 'Switch to Zen Bento theme',
  'omnibar.cmd.m3': 'Switch to Material You (M3) theme',
  'omnibar.cmd.terminal': 'Switch to Terminal Mono theme',
  'omnibar.cmd.dark': 'Switch to Dark mode',
  'omnibar.cmd.light': 'Switch to Light mode',
  'omnibar.cmd.focus': 'Toggle Zen Focus mode',
  'omnibar.cmd.studio': 'Open Theme Studio',
  'omnibar.cmd.shortcuts': 'Show Keyboard Shortcuts',
  'omnibar.cmd.debug': 'Toggle Debug Mode',
  'omnibar.cmd.switchLang': 'Switch language to {language}',

  // Cold-start Dock / Modal Triggers
  'studio.title': 'Theme Studio',
  'desktop.done': 'Done',
  'desktop.galleryTitle': 'Add to Desktop',
  'wallpaper.centerTitle': 'Wallpaper Center',
} as const;
