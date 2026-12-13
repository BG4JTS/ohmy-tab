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
  | 'pexels';

export type WallpaperMediaKind = 'image' | 'video';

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
  bingIndex?: number;
}

export interface WallpaperQuery {
  query?: string;
  category?: Exclude<OnlineWallpaperCategory, 'custom'> | 'all';
  page?: number;
  bingMarket?: BingMarket;
  bingResolution?: BingResolution;
  mediaKind?: 'image' | 'video' | 'all';
  apiKey?: string;
  registryBaseUrl?: string;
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
