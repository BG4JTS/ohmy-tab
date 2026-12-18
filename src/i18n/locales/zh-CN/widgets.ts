import type { ExactNamespaceDict } from '../../types';
import type { EN_WIDGETS } from '../en-US/widgets';

export const ZH_WIDGETS = {
  // Clock Widget
  'clock.title': '桌面时钟',

  // QuickLinks
  'quickLinks.title': '快捷导航',
  'quickLinks.add': '添加链接',
  'quickLinks.cancel': '取消',
  'quickLinks.save': '保存',
  'quickLinks.update': '更新',
  'quickLinks.titleLabel': '名称',
  'quickLinks.titlePlaceholder': '例如 Linear',
  'quickLinks.urlLabel': '目标网址',
  'quickLinks.urlPlaceholder': 'https://linear.app',
  'quickLinks.groupLabel': '分组',
  'quickLinks.allGroup': '全部',
  'quickLinks.newGroupPlaceholder': '新建分组...',
  'quickLinks.addGroup': '添加分组',
  'quickLinks.emptyTitle': '当前分组暂无快捷链接',
  'quickLinks.emptyDesc': '在上方添加常用工作站。零推广、零联盟返利链接。',
  'quickLinks.edit': '编辑 {title}',
  'quickLinks.remove': '删除 {title}',
  'quickLinks.dragHint': '拖拽排序',
  'quickLinks.importBookmarks': '导入书签',
  'quickLinks.enableFavicons': '站点图标',
  'quickLinks.faviconsEnabled': '图标已启用',
  'quickLinks.importDone': '已导入 {count} 个链接。',
  'quickLinks.importUnavailable': '当前环境不支持或已拒绝权限授权。',

  // Scratchpad
  'scratchpad.title': '灵感速记',
  'scratchpad.newNote': '新建便签',
  'scratchpad.deleteNote': '删除便签',
  'scratchpad.preview': '预览',
  'scratchpad.edit': '编辑',
  'scratchpad.copy': '复制',
  'scratchpad.exportMd': '导出 .md',
  'scratchpad.placeholder': '记录灵感、Markdown 或清单（- [ ] 待办项）...',
  'scratchpad.untitled': '便签 {n}',

  // Todo Widget
  'todo.title': '今日待办',
  'todo.placeholder': '添加今天最重要的事项...',
  'todo.add': '添加',
  'todo.clearDone': '清除已完成',
  'todo.empty': '今天最重要的是哪几件事？',
  'todo.progress': '已完成 {done}/{total}',

  // Pomodoro Widget
  'pomodoro.title': '番茄专注钟',
  'pomodoro.focus': '专注',
  'pomodoro.break': '休息',
  'pomodoro.start': '开始',
  'pomodoro.pause': '暂停',
  'pomodoro.reset': '重置',
  'pomodoro.minSuffix': '分',

  // Countdown & World Clock Widget
  'countdown.title': '世界时钟与倒数日',
  'countdown.worldTab': '世界时钟',
  'countdown.eventsTab': '倒数日',
  'countdown.addEvent': '添加倒数日',
  'countdown.eventTitle': '事件名称',
  'countdown.eventDate': '目标日期',
  'countdown.daysLeft': '还有 {days} 天',
  'countdown.today': '就是今天',
  'countdown.passed': '已过 {days} 天',
  'countdown.emptyEvents': '暂无倒数日，添加一个发版日或假期吧。',
  'countdown.addZone': '添加时区',

  // Weather Widget
  'weather.title': '极简天气',
  'weather.optInDesc': '按需开启的本地天气（Open-Meteo 免 Key，零追踪）。',
  'weather.cityPlaceholder': '输入城市名（如 Shanghai / Tokyo）',
  'weather.setCity': '确认城市',
  'weather.loading': '正在获取天气...',
  'weather.error': '无法获取该城市天气，请检查城市名称。',
  'weather.feelsLike': '体感 {temp}',
  'weather.humidity': '湿度 {val}%',
  'weather.refresh': '刷新天气',

  // Bookmarks Widget
  'bookmarks.title': '书签速览',
  'bookmarks.grantTitle': '需要按需授权',
  'bookmarks.grantDesc':
    'OhMyTab 默认不申请书签权限。点击下方按钮授予只读权限后，即可在此浏览书签。',
  'bookmarks.grantBtn': '授权读取书签',
  'bookmarks.searchPlaceholder': '筛选书签...',
  'bookmarks.empty': '没有匹配的书签。',
  'bookmarks.unavailable': '当前环境不可用 Chrome/Edge 书签 API。',
} as const satisfies ExactNamespaceDict<typeof EN_WIDGETS>;
