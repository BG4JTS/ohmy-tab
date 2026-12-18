export const EN_WIDGETS = {
  // Clock Widget
  'clock.title': 'Clock',

  // QuickLinks
  'quickLinks.title': 'Quick Links',
  'quickLinks.add': 'Add Link',
  'quickLinks.cancel': 'Cancel',
  'quickLinks.save': 'Save',
  'quickLinks.update': 'Update',
  'quickLinks.titleLabel': 'Title',
  'quickLinks.titlePlaceholder': 'e.g. Linear',
  'quickLinks.urlLabel': 'Destination URL',
  'quickLinks.urlPlaceholder': 'https://linear.app',
  'quickLinks.groupLabel': 'Group',
  'quickLinks.allGroup': 'All',
  'quickLinks.newGroupPlaceholder': 'New group...',
  'quickLinks.addGroup': 'Add group',
  'quickLinks.emptyTitle': 'No quick links in this group',
  'quickLinks.emptyDesc':
    'Add your daily workspaces above. Zero affiliate or sponsored links.',
  'quickLinks.edit': 'Edit {title}',
  'quickLinks.remove': 'Remove {title}',
  'quickLinks.dragHint': 'Drag to reorder',
  'quickLinks.importBookmarks': 'Import',
  'quickLinks.enableFavicons': 'Icons',
  'quickLinks.faviconsEnabled': 'Favicons on',
  'quickLinks.importDone': 'Imported {count} links.',
  'quickLinks.importUnavailable': 'Browser API unavailable or permission declined.',

  // Scratchpad
  'scratchpad.title': 'Scratchpad',
  'scratchpad.newNote': 'New note',
  'scratchpad.deleteNote': 'Delete note',
  'scratchpad.preview': 'Preview',
  'scratchpad.edit': 'Edit',
  'scratchpad.copy': 'Copy',
  'scratchpad.exportMd': 'Export .md',
  'scratchpad.placeholder': 'Capture thoughts, Markdown, or checklists (- [ ] task)...',
  'scratchpad.untitled': 'Note {n}',

  // Todo Widget
  'todo.title': 'Daily Focus',
  'todo.placeholder': 'Add a key task for today...',
  'todo.add': 'Add',
  'todo.clearDone': 'Clear done',
  'todo.empty': 'What matters most today?',
  'todo.progress': '{done}/{total} done',

  // Pomodoro Widget
  'pomodoro.title': 'Pomodoro',
  'pomodoro.focus': 'Focus',
  'pomodoro.break': 'Break',
  'pomodoro.start': 'Start',
  'pomodoro.pause': 'Pause',
  'pomodoro.reset': 'Reset',
  'pomodoro.minSuffix': 'm',

  // Countdown & World Clock Widget
  'countdown.title': 'World & Countdowns',
  'countdown.worldTab': 'World Clock',
  'countdown.eventsTab': 'Countdowns',
  'countdown.addEvent': 'Add Event',
  'countdown.eventTitle': 'Event name',
  'countdown.eventDate': 'Target date',
  'countdown.daysLeft': '{days}d left',
  'countdown.today': 'Today',
  'countdown.passed': '{days}d ago',
  'countdown.emptyEvents': 'No countdowns yet. Add a release date or trip.',
  'countdown.addZone': 'Add city',

  // Weather Widget
  'weather.title': 'Weather',
  'weather.optInDesc':
    'Opt-in local weather via Open-Meteo (zero tracking, no API key).',
  'weather.cityPlaceholder': 'City name (e.g. Tokyo, Shanghai)',
  'weather.setCity': 'Set City',
  'weather.loading': 'Loading weather...',
  'weather.error': 'Could not fetch weather for this city.',
  'weather.feelsLike': 'Feels like {temp}',
  'weather.humidity': 'Humidity {val}%',
  'weather.refresh': 'Refresh weather',

  // Bookmarks Widget
  'bookmarks.title': 'Bookmarks',
  'bookmarks.grantTitle': 'Optional Permission Required',
  'bookmarks.grantDesc':
    'OhMyTab never requests bookmarks by default. Grant optional read access to browse your bookmarks here.',
  'bookmarks.grantBtn': 'Grant Bookmarks Access',
  'bookmarks.searchPlaceholder': 'Filter bookmarks...',
  'bookmarks.empty': 'No matching bookmarks found.',
  'bookmarks.unavailable':
    'Chrome/Edge bookmarks API is unavailable in this environment.',
} as const;
