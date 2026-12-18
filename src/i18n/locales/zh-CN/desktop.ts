import type { ExactNamespaceDict } from '../../types';
import type { EN_DESKTOP } from '../en-US/desktop';

export const ZH_DESKTOP = {
  // Desktop Grid & Launcher
  'desktop.addTile': '添加',
  'desktop.removeItem': '移除 {name}',
  'desktop.resizeItem': '调整 {name} 尺寸',

  // Context Menu
  'context.openNewTab': '在新标签页打开',
  'context.tileSize': '小组件尺寸',
  'context.editDesktop': '编辑桌面布局',
  'context.remove': '从桌面移除',

  // Shortcuts Modal
  'shortcuts.title': '快捷键速查',
  'shortcuts.close': '关闭快捷键弹窗',
  'shortcuts.focusSearch': '聚焦 OmniBar 搜索 / 命令面板',
  'shortcuts.slashSearch': '快速聚焦搜索（非输入状态下）',
  'shortcuts.toggleZen': '切换 Zen 专注模式',
  'shortcuts.toggleShowcase': '切换沉浸壁纸展示模式',
  'shortcuts.quickLookShowcase': '长按空格快速预览纯净壁纸',
  'shortcuts.toggleEditLayout': '切换画布布局编辑模式',
  'shortcuts.toggleM3': '一键切换 Material You (M3) 主题',
  'shortcuts.toggleStylePicker': '切换点击元素样式拾取器',
  'shortcuts.toggleSafeStyle': '切换安全样式恢复模式',
  'shortcuts.openStudio': '打开主题与布局工坊',
  'shortcuts.toggleDebug': '切换开发者调试模式',
  'shortcuts.openHelp': '显示快捷键速查表',
  'shortcuts.closeModal': '关闭当前抽屉或弹窗',

  // Background Music Player
  'bgm.label': '背景音乐',
  'bgm.title': '背景音乐与白噪音',
  'bgm.close': '关闭音乐设置',
  'bgm.play': '播放背景音乐',
  'bgm.pause': '暂停背景音乐',
  'bgm.settings': '音乐设置',
  'bgm.volume': '音量',
  'bgm.source.ambient': '白噪音',
  'bgm.source.local': '本地音频',
  'bgm.source.url': '直链电台',
  'bgm.ambient.rain': '窗外细雨',
  'bgm.ambient.brown': '暖色专注',
  'bgm.ambient.ocean': '海浪潮汐',
  'bgm.ambient.wind': '林间微风',
  'bgm.uploadAudio': '上传 MP3 / WAV / OGG',
  'bgm.urlPlaceholder': '粘贴音频直链 URL (https://...)',
  'bgm.noLocalFile': '请先上传一个本地音频文件。',
  'bgm.invalidUrl': '请输入有效的 http(s) 音频直链。',
  'bgm.playFailed': '播放失败，请检查链接或浏览器音频权限。',
} as const satisfies ExactNamespaceDict<typeof EN_DESKTOP>;
