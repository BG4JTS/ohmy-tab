import type { ExactNamespaceDict } from '../../types';
import type { EN_CORE } from '../en-US/core';

export const ZH_CORE = {
  // App Header & Dock
  'app.tryM3': '体验 Material 3',
  'app.m3Active': 'Material You · M3',
  'app.editLayout': '编辑桌面',
  'app.zenFocus': '专注模式',
  'app.exitZenFocus': '退出专注',
  'app.showcase': '沉浸壁纸展示',
  'app.stylePicker': '点击元素调样式',
  'app.shortcuts': '快捷键',
  'app.paradigm.zen-bento': 'Zen Bento 默认范式',
  'app.paradigm.material-you-m3': 'Google Material Design 3（HCT 动态色调）',
  'app.paradigm.terminal-mono': 'Terminal Mono（极客终端网格）',

  // Clock
  'clock.ariaLabel': '当前时间与日期',
  'clock.hideHero': '隐藏主时钟',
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
  'omnibar.cmd.switchLang': '切换界面语言为 {language}',

  // Cold-start Dock / Modal Triggers
  'studio.title': '主题与布局工坊',
  'desktop.done': '完成',
  'desktop.galleryTitle': '添加到桌面',
  'wallpaper.centerTitle': '壁纸中心',
} as const satisfies ExactNamespaceDict<typeof EN_CORE>;
