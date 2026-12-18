import type { ExactNamespaceDict } from '../../types';
import type { EN_STORE } from '../en-US/store';

export const ZH_STORE = {
  'desktop.closeGallery': '关闭组件库',
  'desktop.tabWidgets': '桌面小组件',
  'desktop.tabApp': '应用图标',
  'desktop.addAppBtn': '添加应用图标',
  'desktop.appColor': '图标底色',
} as const satisfies ExactNamespaceDict<typeof EN_STORE>;
