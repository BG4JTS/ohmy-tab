export type WidgetTileSize = '2x1' | '2x2' | '4x2' | '4x3';
export type ThemeMode = 'light' | 'dark';
export type ThemeParadigm = 'zen-bento' | 'material-you-m3' | 'terminal-mono';
export interface OmtThemePayload {
  paradigm: ThemeParadigm;
  mode: ThemeMode;
  tokens: Record<string, string>;
}
export interface OmtSizePayload {
  tileSize: WidgetTileSize;
  width: number;
  height: number;
}
export interface OmtLifecyclePayload {
  visible: boolean;
  reducedMotion: boolean;
}
export type OmtConfigPayload = Record<string, string | number | boolean>;
export interface OmtContext {
  instanceId: string;
  size: OmtSizePayload;
  locale: 'zh-CN' | 'en-US' | (string & {});
  theme: OmtThemePayload;
  config: OmtConfigPayload;
  lifecycle: OmtLifecyclePayload;
}
export interface OmtFetchInit {
  method?: 'GET' | 'HEAD';
  headers?: Record<string, string>;
  timeoutMs?: number;
}
export interface OmtFetchResponse {
  status: number;
  ok: boolean;
  headers: Record<string, string>;
  body: string;
  json<T = unknown>(): T;
}
export interface OmtInitOptions {
  timeoutMs?: number;
}
type Unsubscribe = () => void;
export declare const omt: {
  init(options?: OmtInitOptions): Promise<OmtContext>;
  getContext(): OmtContext | null;
  onTheme(cb: (theme: OmtThemePayload) => void): Unsubscribe;
  onResize(cb: (size: OmtSizePayload) => void): Unsubscribe;
  onLifecycle(cb: (lifecycle: OmtLifecyclePayload) => void): Unsubscribe;
  onConfig(cb: (config: OmtConfigPayload) => void): Unsubscribe;
  storage: {
    get<T = unknown>(key: string): Promise<T | null>;
    set(key: string, value: unknown): Promise<void>;
    remove(key: string): Promise<void>;
    clear(): Promise<void>;
  };
  fetch(url: string, init?: OmtFetchInit): Promise<OmtFetchResponse>;
};
