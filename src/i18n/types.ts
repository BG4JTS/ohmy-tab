import type { EN_CORE } from './locales/en-US/core';
import type { EN_DEBUG } from './locales/en-US/debug';
import type { EN_DESKTOP } from './locales/en-US/desktop';
import type { EN_HELP } from './locales/en-US/help';
import type { EN_STORE } from './locales/en-US/store';
import type { EN_STUDIO } from './locales/en-US/studio';
import type { EN_STYLE_EDITOR } from './locales/en-US/style-editor';
import type { EN_WALLPAPER } from './locales/en-US/wallpaper';
import type { EN_WIDGETS } from './locales/en-US/widgets';

export const I18N_NAMESPACES = [
  'core',
  'desktop',
  'studio',
  'style-editor',
  'wallpaper',
  'store',
  'widgets',
  'debug',
  'help',
] as const;

export type I18nNamespace = (typeof I18N_NAMESPACES)[number];

export interface NamespaceMessagesMap {
  core: typeof EN_CORE;
  desktop: typeof EN_DESKTOP;
  studio: typeof EN_STUDIO;
  'style-editor': typeof EN_STYLE_EDITOR;
  wallpaper: typeof EN_WALLPAPER;
  store: typeof EN_STORE;
  widgets: typeof EN_WIDGETS;
  debug: typeof EN_DEBUG;
  help: typeof EN_HELP;
}

export type ExactNamespaceDict<T extends Record<string, string>> = {
  readonly [K in keyof T]: string;
};

export type NamespaceMessageKey<NS extends I18nNamespace> = NS extends I18nNamespace
  ? keyof NamespaceMessagesMap[NS] & string
  : never;

export type NoParamMessageKey<NS extends I18nNamespace = I18nNamespace> = {
  [K in NamespaceMessageKey<NS>]: [ExtractPlaceholderKeys<MessageTemplate<K>>] extends [
    never,
  ]
    ? K
    : never;
}[NamespaceMessageKey<NS>];

export type AllMessages = NamespaceMessagesMap['core'] &
  NamespaceMessagesMap['desktop'] &
  NamespaceMessagesMap['studio'] &
  NamespaceMessagesMap['style-editor'] &
  NamespaceMessagesMap['wallpaper'] &
  NamespaceMessagesMap['store'] &
  NamespaceMessagesMap['widgets'] &
  NamespaceMessagesMap['debug'] &
  NamespaceMessagesMap['help'];

export type MessageKey = keyof AllMessages & string;

export type MessageTemplate<K extends MessageKey> = AllMessages[K] & string;

type TrimSpace<S extends string> = S extends ` ${infer R}`
  ? TrimSpace<R>
  : S extends `${infer R} `
    ? TrimSpace<R>
    : S;

type TrimLeadingSpace<S extends string> = S extends ` ${infer R}`
  ? TrimLeadingSpace<R>
  : S;

type ConsumePluralRest<S extends string> =
  TrimLeadingSpace<S> extends `}${infer After}`
    ? After
    : S extends `${string}{${string}}${infer AfterBranch}`
      ? ConsumePluralRest<AfterBranch>
      : S;

export type ExtractPlaceholderKeys<S extends string> =
  S extends `${string}{${infer Param}}${infer Rest}`
    ? Param extends `${infer Name}, plural,${string}`
      ? TrimSpace<Name> | ExtractPlaceholderKeys<ConsumePluralRest<Rest>>
      : Param extends `${infer Name},${string}`
        ? TrimSpace<Name> | ExtractPlaceholderKeys<Rest>
        : TrimSpace<Param> | ExtractPlaceholderKeys<Rest>
    : never;

export type MessageParams<T extends string> = [ExtractPlaceholderKeys<T>] extends [
  never,
]
  ? []
  : [params: Record<ExtractPlaceholderKeys<T>, string | number>];

export type TranslateFn<K extends MessageKey = MessageKey> = <Key extends K>(
  key: Key,
  ...args: MessageParams<MessageTemplate<Key>>
) => string;
