import type { ExactNamespaceDict } from '../../types';
import type { EN_HELP } from '../en-US/help';

export const ZH_HELP = {
  // Onboarding Modal (3-step quick setup)
  'onboarding.title': '欢迎使用 OhMyTab',
  'onboarding.stepOf': '第 {current} / {total} 步',
  'onboarding.skip': '跳过',
  'onboarding.back': '上一步',
  'onboarding.next': '下一步',
  'onboarding.finish': '开始使用',
  'onboarding.startTour': '30 秒界面导览',
  'onboarding.localeLabel': '语言',
  'onboarding.step1.title': '选一套你的第一眼风格',
  'onboarding.step1.desc': '选择设计范式与亮暗模式，背景画布将实时预览效果。',
  'onboarding.step1.modeLabel': '色彩模式',
  'onboarding.step1.mode.system': '跟随系统',
  'onboarding.step1.mode.light': '浅色',
  'onboarding.step1.mode.dark': '深色',
  'onboarding.step1.paradigm.zen-bento.desc': '冷静矿物中性色与利落 1px 边缘高光',
  'onboarding.step1.paradigm.material-you-m3.desc': 'HCT 动态色调表面与全圆角胶囊控件',
  'onboarding.step1.paradigm.terminal-mono.desc': '高对比度等宽极客终端网格',
  'onboarding.step2.title': '挑一个顺手的起步桌面',
  'onboarding.step2.desc': '从精选预设开始，或直接进入极致专注模式。',
  'onboarding.step2.zenFocus': '仅保留专注模式',
  'onboarding.step2.zenFocusDesc': '仅显示主时钟与 OmniBar 搜索框',
  'onboarding.step3.title': '3 个高频秘技，立刻上手',
  'onboarding.step3.desc': '开始前速览三个最常用的交互技巧。',
  'onboarding.step3.trick1.title': 'OmniBar 超级搜索',
  'onboarding.step3.trick1.desc': '输入 = 即时计算数学表达式，输入 > 呼出命令面板。',
  'onboarding.step3.trick2.title': '右键画布 & 长按 Space',
  'onboarding.step3.trick2.desc': '右键画布随时定制任意元素；按住空格键一键赏画。',
  'onboarding.step3.trick3.title': '随时按 ? 求助',
  'onboarding.step3.trick3.desc': '快捷键、权限管理、安全模式与反馈入口都在这里。',

  // Spotlight Tour Overlay
  'tour.skip': '跳过导览',
  'tour.back': '上一步',
  'tour.next': '下一步',
  'tour.done': '完成',
  'tour.stepOf': '{current} / {total}',
  'tour.step.omnibar.title': 'OmniBar 搜索与命令',
  'tour.step.omnibar.desc':
    '支持多引擎搜索、输入 = 计算、输入 > 执行快捷命令（如 > help 或 > m3）。',
  'tour.step.grid.title': 'Bento 桌面网格',
  'tour.step.grid.desc':
    '拖拽即可排序，右键任意卡片可切换尺寸（2x1 / 2x2 / 4x2 / 4x3）或配置内容。',
  'tour.step.dock.title': '悬浮 Dock 工具栏',
  'tour.step.dock.desc':
    '一键添加小组件、编辑布局、打开壁纸中心、切换 M3 或进入点哪改哪拾取模式。',
  'tour.step.clock.title': '主时钟',
  'tour.step.clock.desc': '右键或使用样式拾取器即可调整字号、字重、问候语与显隐。',
  'tour.step.finish.title': '准备就绪',
  'tour.step.finish.desc':
    '随时按 ? 打开帮助与快捷键；若自定义 CSS 导致界面错乱，按 Alt+Shift+0 启用安全样式模式。',

  // Help Center Shell
  'help.title': '帮助中心',
  'help.close': '关闭帮助中心',
  'help.whatsNewBanner': '已更新至 v{version}',
  'help.tab.quickstart': '快速上手',
  'help.tab.shortcuts': '快捷键',
  'help.tab.faq': '排查与隐私',
  'help.tab.feedback': '反馈与关于',
  'help.footer.docsHint': '想看完整使用手册与自定义配方？',
  'help.footer.docsLink': '在线文档',

  // Quick Start Tab
  'help.quick.omnibarTitle': 'OmniBar 技巧',
  'help.quick.omnibarDesc':
    '输入 = 计算、> 呼出命令面板，或使用 g / gh 前缀快速切换引擎。',
  'help.quick.wallpaperTitle': '壁纸与赏画',
  'help.quick.wallpaperDesc':
    '长按 Space 即时赏画，或双击空白画布。支持本地包在内的 7 种壁纸源。',
  'help.quick.styleTitle': '三层样式定制',
  'help.quick.styleDesc':
    'L1 滑块微调、L2 点哪改哪拾取器、L3 Pro CSS 工作台与 omt-style1 风格分享码。',
  'help.quick.backupTitle': '备份与迁移',
  'help.quick.backupDesc':
    '导出 Dotfiles JSON 或复制脱敏 omt2: 分享码（自动剥离 API Keys）。',
  'help.quick.actionsTitle': '引导与导览',
  'help.quick.replayOnboarding': '重新运行入门向导',
  'help.quick.startTour': '启动 30 秒界面导览',
  'help.quick.openFeedback': 'AI 协助反馈与诊断',
  'help.quick.safeModeTitle': '安全样式应急模式',
  'help.quick.safeModeDesc':
    '若自定义 CSS 隐藏按钮或导致错乱，可按 Alt+Shift+0 临时跳过自定义样式。',
  'help.quick.safeModeOn': '关闭安全模式',
  'help.quick.safeModeOff': '启用安全模式',
  'help.quick.safeModeActive': '已启用',
  'help.quick.docsTitle': '文档与更新记录',
  'help.quick.docsReadme': '使用手册 (GitHub)',
  'help.quick.docsSdk': 'Widget SDK 文档',
  'help.quick.docsReleases': '版本更新日志',

  // FAQ & Privacy Tab
  'help.faq.sectionTitle': '常见问题排查',
  'help.faq.q1': '自定义 CSS 导致页面错乱或按钮消失怎么办？',
  'help.faq.a1':
    '按 Alt+Shift+0（或在「快速上手」点击启用安全模式）临时绕过自定义样式，随后在主题工坊清理 CSS。',
  'help.faq.q2': '为什么默认不读取我的书签和常用网站？',
  'help.faq.a2':
    '出于隐私优先原则，默认权限仅包含 storage 与 unlimitedStorage。书签、常用网站与站点图标均需按需授权。',
  'help.faq.q3': '为什么 JS 沙箱小组件显示为已休眠或锁定？',
  'help.faq.a3':
    '为保障安全，沙箱 JS 默认关闭。在「主题工坊 → Dotfiles」连续点击版本号 7 次即可解锁开发者选项。',
  'help.faq.q4': '本地上传的视频和 .pkg 动态壁纸存储在哪里？',
  'help.faq.a4':
    '全部仅保存在本地浏览器 IndexedDB 与 OPFS 中，绝不会上传至任何服务器。',
  'help.faq.q5': '切换设备如何迁移配置？',
  'help.faq.a5':
    '在「主题工坊 → Dotfiles」导出 JSON 备份文件，或复制脱敏的 omt2: 分享码。',
  'help.faq.q6': '为什么加载某些在线源时会弹出浏览器权限确认？',
  'help.faq.a6':
    'OhMyTab 按单域名动态申请 optional_host_permissions，最小化权限暴露面并由你完全掌控。',

  'help.privacy.sectionTitle': '隐私与权限透明面板',
  'help.privacy.badgeZeroTelemetry': '零遥测',
  'help.privacy.badgeNoBackground': '零后台常驻脚本',
  'help.privacy.badgeMinimalPerms': '最小默认权限',
  'help.privacy.optionalPermsTitle': '可选浏览器权限',
  'help.privacy.perm.bookmarks': '书签（搜索与书签组件）',
  'help.privacy.perm.topSites': '常用网站（快捷访问）',
  'help.privacy.perm.favicon': '站点图标（本地浏览器缓存）',
  'help.privacy.granted': '已授权',
  'help.privacy.notGranted': '未授权',
  'help.privacy.revoke': '撤销授权',
  'help.privacy.originsTitle': '已授权的按需域名',
  'help.privacy.originsEmpty': '暂无已授权的按需域名。',
  'help.privacy.revokeAllOrigins': '一键全部撤销',

  // Feedback & About Tab
  'help.aiFeedback.title': 'AI + 国内直连自建站',
  'help.aiFeedback.badge': '免登录',
  'help.aiFeedback.bestFor':
    '适合无 GitHub 账号、国内直连访问，或希望让 AI 帮忙梳理细节的用户。',
  'help.aiFeedback.step1': '复制下方含脱敏信息的提示词。',
  'help.aiFeedback.step2': '发给任意 AI 描述问题并回答追问。',
  'help.aiFeedback.step3': '把 omt-feedback 代码块粘贴到反馈站。',
  'help.aiFeedback.previewToggle': '预览 AI 提示词',
  'help.aiFeedback.copyPrompt': '复制 AI 提示词',
  'help.aiFeedback.copiedShort': '已复制',
  'help.aiFeedback.openPortal': '打开自建反馈站',
  'help.aiFeedback.copied': '已复制 AI 反馈提示词，请粘贴给任意 AI 对话开始整理。',
  'help.aiFeedback.clipboardError': '剪贴板不可用，请展开上方预览手动复制。',
  'help.githubFeedback.title': 'GitHub + 手写直提',
  'help.githubFeedback.badge': '原生 Issue',
  'help.githubFeedback.bestFor':
    '适合已有 GitHub 账号，习惯直接撰写 Issue 或参与社区讨论的用户。',
  'help.feedback.title': '零遥测反馈',
  'help.feedback.equalBadge': '同一队列 · 平等处理',
  'help.feedback.desc':
    '按自己顺手的方式选择即可。两条通道汇入同一处理队列，优先级完全平等。',
  'help.feedback.includeDiagnostics': '附带脱敏环境摘要（不含个人数据）',
  'help.feedback.previewToggle': '预览附带的摘要内容',
  'help.feedback.previewTruncated':
    '摘要已为适应 URL 长度限制自动截断，完整 JSON 已复制到剪贴板。',
  'help.feedback.submitBug': '提交 Bug',
  'help.feedback.submitFeature': '功能建议',
  'help.feedback.discussions': '讨论',
  'help.feedback.copySummary': '复制环境摘要',
  'help.feedback.downloadJson': '下载脱敏诊断 JSON',
  'help.feedback.copiedBug': '已复制完整脱敏诊断 JSON，可在 GitHub Issue 中按需粘贴。',
  'help.feedback.copiedSummary': '环境摘要已复制到剪贴板。',
  'help.feedback.downloaded': '已下载脱敏诊断 JSON 文件。',
  'help.feedback.clipboardError': '剪贴板不可用，请点击「下载脱敏诊断 JSON」。',
  'help.about.title': '关于 OhMyTab',
  'help.about.version': '版本 v{version}',
  'help.about.license': '许可证：GPL-3.0-or-later',
  'help.about.repo': 'GitHub 仓库',
  'help.about.releases': '更新日志',
  'help.about.privacy': '隐私政策',
  'help.about.checkUpdate': '检查更新',
  'help.about.checking': '检查中...',
  'help.about.upToDate': '当前已是最新版本。',
  'help.about.updateAvailable': '发现新版本 v{version}',
  'help.about.viewRelease': '查看更新说明',
  'help.about.updateCheckFailed': '暂时无法检查更新。',
  'help.about.edgeReviewing':
    'Edge 商店版本审核中：声明式小组件与预设已通过 OTA 抢先同步；如需核心新功能可前往 GitHub Releases 下载并配合 Dotfiles 无损升级。',
  'help.about.chromeStoreOption': '或从 Chrome 商店安装',
  'help.about.dismissUpdate': '忽略此版本提醒',
} as const satisfies ExactNamespaceDict<typeof EN_HELP>;
