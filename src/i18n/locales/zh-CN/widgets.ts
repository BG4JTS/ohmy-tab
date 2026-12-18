import type { ExactNamespaceDict } from '../../types';
import type { EN_WIDGETS } from '../en-US/widgets';

export const ZH_WIDGETS = {
  'quickLinks.titleLabel': '名称',
  'quickLinks.titlePlaceholder': '例如 Linear',
  'quickLinks.urlLabel': '目标网址',
  'quickLinks.urlPlaceholder': 'https://linear.app',
} as const satisfies ExactNamespaceDict<typeof EN_WIDGETS>;
