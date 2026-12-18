import { type ComponentType, lazy } from 'react';
import type { NoParamMessageKey } from '@/i18n/types';
import type { WidgetId, WidgetInstanceConfig } from '@/schemas/dotfiles';

export interface WidgetRuntimeProps {
  itemId?: string;
  instanceConfig?: WidgetInstanceConfig;
}

const LazyClockDesktopWidget = lazy(() => import('./clock/ClockDesktopWidget'));
const LazyQuickLinksWidget = lazy(() => import('./quick-links/QuickLinksWidget'));
const LazyScratchpadWidget = lazy(() => import('./scratchpad/ScratchpadWidget'));
const LazyTodoWidget = lazy(() => import('./todo/TodoWidget'));
const LazyPomodoroWidget = lazy(() => import('./pomodoro/PomodoroWidget'));
const LazyCountdownWidget = lazy(() => import('./countdown/CountdownWidget'));
const LazyWeatherWidget = lazy(() => import('./weather/WeatherWidget'));
const LazyBookmarksWidget = lazy(() => import('./bookmarks/BookmarksWidget'));

export interface WidgetRegistryEntry {
  id: WidgetId;
  titleKey: NoParamMessageKey<'widgets'>;
  component: ComponentType<WidgetRuntimeProps>;
}

export const WIDGET_REGISTRY: Record<WidgetId, WidgetRegistryEntry> = {
  clock: {
    id: 'clock',
    titleKey: 'clock.title',
    component: LazyClockDesktopWidget,
  },
  'quick-links': {
    id: 'quick-links',
    titleKey: 'quickLinks.title',
    component: LazyQuickLinksWidget,
  },
  scratchpad: {
    id: 'scratchpad',
    titleKey: 'scratchpad.title',
    component: LazyScratchpadWidget,
  },
  todo: {
    id: 'todo',
    titleKey: 'todo.title',
    component: LazyTodoWidget,
  },
  pomodoro: {
    id: 'pomodoro',
    titleKey: 'pomodoro.title',
    component: LazyPomodoroWidget,
  },
  countdown: {
    id: 'countdown',
    titleKey: 'countdown.title',
    component: LazyCountdownWidget,
  },
  weather: {
    id: 'weather',
    titleKey: 'weather.title',
    component: LazyWeatherWidget,
  },
  bookmarks: {
    id: 'bookmarks',
    titleKey: 'bookmarks.title',
    component: LazyBookmarksWidget,
  },
};
