/**
 * Lazy-loaded onboarding, Help Center, FAQ, Privacy/Permissions & Feedback messages.
 * Never imported on cold start — loaded on demand when onboarding or help opens.
 */
export const EN_HELP = {
  // Onboarding Modal (3-step quick setup)
  'onboarding.title': 'Welcome to OhMyTab',
  'onboarding.stepOf': 'Step {current} of {total}',
  'onboarding.skip': 'Skip',
  'onboarding.back': 'Back',
  'onboarding.next': 'Next',
  'onboarding.finish': 'Start Using',
  'onboarding.startTour': '30s Guided Tour',
  'onboarding.localeLabel': 'Language',
  'onboarding.step1.title': 'Pick Your Look',
  'onboarding.step1.desc':
    'Choose a visual paradigm and color mode. Changes apply live behind this card.',
  'onboarding.step1.modeLabel': 'Color Mode',
  'onboarding.step1.mode.system': 'System',
  'onboarding.step1.mode.light': 'Light',
  'onboarding.step1.mode.dark': 'Dark',
  'onboarding.step1.paradigm.zen-bento.desc': 'Calm mineral neutrals & crisp hairlines',
  'onboarding.step1.paradigm.material-you-m3.desc':
    'HCT tonal surfaces & expressive pills',
  'onboarding.step1.paradigm.terminal-mono.desc': 'High-contrast monospace hacker grid',
  'onboarding.step2.title': 'Choose Your Starting Workspace',
  'onboarding.step2.desc':
    'Start with a curated preset or jump straight into Zen Focus mode.',
  'onboarding.step2.zenFocus': 'Zen Focus Only',
  'onboarding.step2.zenFocusDesc': 'Keep only the clock and OmniBar visible',
  'onboarding.step3.title': '3 Tricks to Know',
  'onboarding.step3.desc': 'A quick cheat sheet before you dive in.',
  'onboarding.step3.trick1.title': 'OmniBar Super Search',
  'onboarding.step3.trick1.desc':
    'Type = for math calculations or > to open the command palette.',
  'onboarding.step3.trick2.title': 'Right-Click & Hold Space',
  'onboarding.step3.trick2.desc':
    'Right-click the canvas to customize any element; hold Space to admire your wallpaper.',
  'onboarding.step3.trick3.title': 'Press ? Anytime',
  'onboarding.step3.trick3.desc':
    'Open the Help Center for shortcuts, permissions, safe mode, and feedback.',

  // Spotlight Tour Overlay
  'tour.skip': 'Skip Tour',
  'tour.back': 'Back',
  'tour.next': 'Next',
  'tour.done': 'Done',
  'tour.stepOf': '{current} / {total}',
  'tour.step.omnibar.title': 'OmniBar Search & Commands',
  'tour.step.omnibar.desc':
    'Search across engines, type = for instant math, or > to run commands like > help or > m3.',
  'tour.step.grid.title': 'Bento Desktop Grid',
  'tour.step.grid.desc':
    'Drag tiles to reorder, or right-click any card to resize (2x1 / 2x2 / 4x2 / 4x3) and configure it.',
  'tour.step.dock.title': 'Floating Dock Controls',
  'tour.step.dock.desc':
    'Add widgets, edit layout, open the Wallpaper Center, toggle M3, or click-to-style any part.',
  'tour.step.clock.title': 'Hero Clock',
  'tour.step.clock.desc':
    'Right-click or use the style picker to tune font size, weight, greeting, and visibility.',
  'tour.step.finish.title': "You're All Set",
  'tour.step.finish.desc':
    'Press ? anytime for Help & Shortcuts. If custom CSS ever breaks the layout, press Alt+Shift+0 for Safe Style Mode.',

  // Help Center Shell
  'help.title': 'Help Center',
  'help.close': 'Close Help Center',
  'help.whatsNewBanner': 'Updated to v{version}',
  'help.tab.quickstart': 'Quick Start',
  'help.tab.shortcuts': 'Shortcuts',
  'help.tab.faq': 'FAQ & Privacy',
  'help.tab.feedback': 'Feedback & About',
  'help.footer.docsHint': 'Looking for full guides & recipes?',
  'help.footer.docsLink': 'Online Docs',

  // Quick Start Tab
  'help.quick.omnibarTitle': 'OmniBar Tricks',
  'help.quick.omnibarDesc':
    'Use = for math, > for commands, or g / gh prefixes for quick engine switches.',
  'help.quick.wallpaperTitle': 'Wallpapers & Showcase',
  'help.quick.wallpaperDesc':
    'Hold Space for instant wallpaper showcase, or double-click empty canvas. Supports 7 sources including local packs.',
  'help.quick.styleTitle': '3-Layer Styling',
  'help.quick.styleDesc':
    'L1 Studio sliders, L2 click-to-style inspector, and L3 Pro CSS studio with omt-style1 share codes.',
  'help.quick.backupTitle': 'Backup & Migration',
  'help.quick.backupDesc':
    'Export Dotfiles JSON or share a sanitized omt2: code (API keys are automatically stripped).',
  'help.quick.actionsTitle': 'Guided Experience',
  'help.quick.replayOnboarding': 'Replay Onboarding',
  'help.quick.startTour': 'Start 30s Tour',
  'help.quick.openFeedback': 'AI Feedback & Diagnostics',
  'help.quick.safeModeTitle': 'Safe Style Mode',
  'help.quick.safeModeDesc':
    'If custom CSS hides buttons or breaks the layout, toggle Safe Style Mode with Alt+Shift+0.',
  'help.quick.safeModeOn': 'Disable Safe Mode',
  'help.quick.safeModeOff': 'Enable Safe Mode',
  'help.quick.safeModeActive': 'Active',
  'help.quick.docsTitle': 'Documentation & Releases',
  'help.quick.docsReadme': 'User Guide (GitHub)',
  'help.quick.docsSdk': 'Widget SDK Docs',
  'help.quick.docsReleases': 'Release Notes',

  // FAQ & Privacy Tab
  'help.faq.sectionTitle': 'Frequently Asked Questions',
  'help.faq.q1': 'Custom CSS broke my page layout or hid a button. How do I recover?',
  'help.faq.a1':
    'Press Alt+Shift+0 (or click Enable Safe Mode in Quick Start) to temporarily bypass custom CSS, then clean it up in Theme Studio.',
  'help.faq.q2': 'Why does OhMyTab not read my bookmarks or top sites by default?',
  'help.faq.a2':
    'To stay privacy-first, default permissions only include storage and unlimitedStorage. Bookmarks, top sites, and favicons are strictly opt-in.',
  'help.faq.q3': 'Why are JS sandbox widgets marked dormant or locked?',
  'help.faq.a3':
    'Sandboxed JS widgets are off by default for safety. Tap the version number 7 times in Theme Studio → Dotfiles to unlock developer options.',
  'help.faq.q4': 'Where are local videos and .pkg dynamic wallpapers stored?',
  'help.faq.a4':
    'Everything stays locally in your browser via IndexedDB and OPFS. Nothing is uploaded to any server.',
  'help.faq.q5': 'How do I migrate my setup to another computer?',
  'help.faq.a5':
    'Open Theme Studio → Dotfiles to export a JSON backup or copy a sanitized omt2: share code.',
  'help.faq.q6':
    'Why does the browser ask for permission when loading an online source?',
  'help.faq.a6':
    'OhMyTab requests optional_host_permissions per domain on demand so you always control which hosts it can reach.',

  'help.privacy.sectionTitle': 'Privacy & Permissions',
  'help.privacy.badgeZeroTelemetry': 'Zero Telemetry',
  'help.privacy.badgeNoBackground': 'No Background Script',
  'help.privacy.badgeMinimalPerms': 'Minimal Default Perms',
  'help.privacy.optionalPermsTitle': 'Optional Browser Permissions',
  'help.privacy.perm.bookmarks': 'Bookmarks (search & bookmarks widget)',
  'help.privacy.perm.topSites': 'Top Sites (frequently visited shortcuts)',
  'help.privacy.perm.favicon': 'Favicon (local browser site icons)',
  'help.privacy.granted': 'Granted',
  'help.privacy.notGranted': 'Not granted',
  'help.privacy.revoke': 'Revoke',
  'help.privacy.originsTitle': 'Granted Website Origins',
  'help.privacy.originsEmpty': 'No optional website origins granted.',
  'help.privacy.revokeAllOrigins': 'Revoke All',

  // Feedback & About Tab
  'help.aiFeedback.title': 'AI + Direct Portal',
  'help.aiFeedback.badge': 'No Login',
  'help.aiFeedback.bestFor':
    'Best for direct access without a GitHub account, or letting AI organize the details.',
  'help.aiFeedback.step1': 'Copy the sanitized prompt below.',
  'help.aiFeedback.step2': 'Chat with any AI to describe the issue.',
  'help.aiFeedback.step3': 'Paste the omt-feedback block into the portal.',
  'help.aiFeedback.previewToggle': 'Preview AI prompt',
  'help.aiFeedback.copyPrompt': 'Copy AI Prompt',
  'help.aiFeedback.copiedShort': 'Copied',
  'help.aiFeedback.openPortal': 'Open Portal',
  'help.aiFeedback.copied': 'AI feedback prompt copied. Paste it into any AI chat.',
  'help.aiFeedback.clipboardError':
    'Clipboard unavailable. Expand the preview above and copy manually.',
  'help.githubFeedback.title': 'GitHub + Manual',
  'help.githubFeedback.badge': 'Native Issue',
  'help.githubFeedback.bestFor':
    'Best if you have a GitHub account and prefer writing issues or joining discussions directly.',
  'help.feedback.title': 'Zero-Telemetry Feedback',
  'help.feedback.equalBadge': 'Same Queue · Equal Priority',
  'help.feedback.desc':
    'Pick whichever path fits you best. Both channels go to the exact same issue queue with equal priority.',
  'help.feedback.includeDiagnostics': 'Include sanitized summary (no personal data)',
  'help.feedback.previewToggle': 'Preview attached summary',
  'help.feedback.previewTruncated':
    'URL summary was shortened to fit browser limits. Full JSON is copied to clipboard.',
  'help.feedback.submitBug': 'Report Bug',
  'help.feedback.submitFeature': 'Feature',
  'help.feedback.discussions': 'Discussions',
  'help.feedback.copySummary': 'Copy Summary',
  'help.feedback.downloadJson': 'Download Diagnostics JSON',
  'help.feedback.copiedBug':
    'Copied full sanitized diagnostics JSON. Paste it in the GitHub issue if needed.',
  'help.feedback.copiedSummary': 'Environment summary copied to clipboard.',
  'help.feedback.downloaded': 'Sanitized diagnostics JSON downloaded.',
  'help.feedback.clipboardError':
    'Clipboard unavailable. Use Download Diagnostics JSON instead.',
  'help.about.title': 'About OhMyTab',
  'help.about.version': 'Version v{version}',
  'help.about.license': 'License: GPL-3.0-or-later',
  'help.about.repo': 'GitHub Repository',
  'help.about.releases': 'Changelog',
  'help.about.privacy': 'Privacy Policy',
  'help.about.checkUpdate': 'Check for Updates',
  'help.about.checking': 'Checking...',
  'help.about.upToDate': 'You are on the latest version.',
  'help.about.updateAvailable': 'New version v{version} available',
  'help.about.viewRelease': 'View Release',
  'help.about.updateCheckFailed': 'Could not check for updates right now.',
  'help.about.edgeReviewing':
    'Edge Add-ons review is in progress. Widgets and presets already sync via OTA; or install early from GitHub Releases (export/import Dotfiles to preserve data).',
  'help.about.chromeStoreOption': 'Or install from Chrome Web Store',
  'help.about.dismissUpdate': 'Dismiss update notice',
  'help.about.storeAutoUpdate': 'Managed by Store Auto-Update',
  'help.about.whatsNewNotice':
    'Updated to v{version} automatically. Check the release notes to see what changed.',
  'help.about.autoShowWhatsNew': "Automatically show What's New after an update",
  'help.about.autoCheckUpdates': 'Automatically check for updates & OTA content',
  'help.about.emergencyTitle': 'Critical Security Alert',
  'help.about.warningTitle': 'Important Notice',
  'help.about.noticeTitle': 'Announcement',
  'help.about.viewDetails': 'View Details',
  'help.about.dismissNotice': 'Dismiss notice',
} as const;
