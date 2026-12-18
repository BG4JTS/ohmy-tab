import type {
  BingMarket,
  BingResolution,
  OnlineWallpaperCategory,
} from '@/schemas/dotfiles-defaults';

export type WallpaperProviderId =
  | 'bing'
  | 'unsplash'
  | 'wallhaven'
  | 'nasa-wikimedia'
  | 'pexels'
  | 'custom-json';

export type WallpaperMediaKind = 'image' | 'video';

export type WallpaperAspectRatioFilter = 'all' | '16:9' | '21:9' | '4:3' | 'portrait';

export type BingQueryMode = 'recent' | 'date' | 'on-this-day' | 'random';

export interface WallpaperItem {
  id: string;
  provider: WallpaperProviderId;
  title: string;
  author: string;
  attributionUrl: string;
  thumbUrl: string;
  fullUrl: string;
  resolution: string;
  dominantColor: string;
  mediaKind: WallpaperMediaKind;
  category?: Exclude<OnlineWallpaperCategory, 'custom'>;
  tags?: string[];
  aspectRatio?: Exclude<WallpaperAspectRatioFilter, 'all'>;
  bingIndex?: number;
  bingDate?: string;
}

export interface WallpaperQuery {
  query?: string;
  category?: Exclude<OnlineWallpaperCategory, 'custom'> | 'all';
  tags?: string[];
  aspectRatio?: WallpaperAspectRatioFilter;
  harmonySeedHex?: string;
  page?: number;
  bingMarket?: BingMarket;
  bingResolution?: BingResolution;
  bingDate?: string;
  bingMode?: BingQueryMode;
  mediaKind?: 'image' | 'video' | 'all';
  apiKey?: string;
  registryBaseUrl?: string;
  registryMirrorUrl?: string;
  imageProxyBaseUrl?: string;
  customSourceUrl?: string;
}

export interface WallpaperProviderResult {
  items: WallpaperItem[];
  fromCache?: boolean;
  requiresPermissionOrigin?: string;
  usedFallback?: boolean;
  notice?: string;
}

export interface WallpaperApiKeys {
  unsplash?: string;
  pexels?: string;
  wallhaven?: string;
}
