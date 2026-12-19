export type OptionalPermissionName = 'bookmarks' | 'topSites' | 'favicon';

export interface BrowserBookmarkEntry {
  id: string;
  title: string;
  url: string;
  folder?: string;
}

interface ChromePermissionsApi {
  contains: (perms: { permissions?: string[]; origins?: string[] }) => Promise<boolean>;
  request: (perms: { permissions?: string[]; origins?: string[] }) => Promise<boolean>;
  remove?: (perms: { permissions?: string[]; origins?: string[] }) => Promise<boolean>;
  getAll?: () => Promise<{ permissions?: string[]; origins?: string[] }>;
}

interface ChromeBookmarkNode {
  id: string;
  title: string;
  url?: string;
  children?: ChromeBookmarkNode[];
}

interface ChromeGlobalLike {
  permissions?: ChromePermissionsApi;
  bookmarks?: {
    getTree: () => Promise<ChromeBookmarkNode[]>;
  };
  topSites?: {
    get: () => Promise<Array<{ title?: string; url?: string }>>;
  };
  runtime?: {
    getURL?: (path: string) => string;
  };
}

function getChromeApi(): ChromeGlobalLike | null {
  return (globalThis as unknown as { chrome?: ChromeGlobalLike }).chrome ?? null;
}

export async function hasOptionalPermission(
  permission: OptionalPermissionName,
): Promise<boolean> {
  const api = getChromeApi()?.permissions;
  if (!api) return false;
  try {
    return await api.contains({ permissions: [permission] });
  } catch {
    return false;
  }
}

export async function requestOptionalPermission(
  permission: OptionalPermissionName,
): Promise<boolean> {
  const api = getChromeApi()?.permissions;
  if (!api) return false;
  try {
    return await api.request({ permissions: [permission] });
  } catch {
    return false;
  }
}

export async function hasOptionalOriginPermission(
  originPattern: string,
): Promise<boolean> {
  const api = getChromeApi()?.permissions;
  if (!api) return false;
  try {
    return await api.contains({ origins: [originPattern] });
  } catch {
    return false;
  }
}

export async function requestOptionalOriginPermission(
  originPattern: string,
): Promise<boolean> {
  const api = getChromeApi()?.permissions;
  if (!api) return false;
  try {
    return await api.request({ origins: [originPattern] });
  } catch {
    return false;
  }
}

export async function removeOptionalPermission(
  permission: OptionalPermissionName,
): Promise<boolean> {
  const api = getChromeApi()?.permissions;
  if (!api?.remove) return false;
  try {
    return await api.remove({ permissions: [permission] });
  } catch {
    return false;
  }
}

export async function removeOptionalOriginPermission(
  originPattern: string,
): Promise<boolean> {
  const api = getChromeApi()?.permissions;
  if (!api?.remove) return false;
  try {
    return await api.remove({ origins: [originPattern] });
  } catch {
    return false;
  }
}

export async function getAllGrantedPermissions(): Promise<{
  permissions: string[];
  origins: string[];
}> {
  const api = getChromeApi()?.permissions;
  if (!api?.getAll) return { permissions: [], origins: [] };
  try {
    const res = await api.getAll();
    return {
      permissions: Array.isArray(res?.permissions) ? res.permissions : [],
      origins: Array.isArray(res?.origins) ? res.origins : [],
    };
  } catch {
    return { permissions: [], origins: [] };
  }
}

export function getExtensionFaviconUrl(pageUrl: string): string | null {
  const getURL = getChromeApi()?.runtime?.getURL;
  if (!getURL) return null;
  try {
    const url = new URL(getURL('/_favicon/'));
    url.searchParams.set('pageUrl', pageUrl);
    url.searchParams.set('size', '32');
    return url.toString();
  } catch {
    return null;
  }
}

export async function fetchBrowserBookmarks(): Promise<BrowserBookmarkEntry[]> {
  const api = getChromeApi()?.bookmarks;
  if (!api) return [];
  try {
    const tree = await api.getTree();
    const results: BrowserBookmarkEntry[] = [];

    const walk = (nodes: ChromeBookmarkNode[], folder?: string) => {
      for (const node of nodes) {
        if (node.url && /^https?:\/\//i.test(node.url)) {
          results.push({
            id: node.id,
            title: node.title || node.url,
            url: node.url,
            folder,
          });
        }
        if (node.children) {
          walk(node.children, node.title || folder);
        }
      }
    };

    walk(tree);
    return results;
  } catch {
    return [];
  }
}

export async function fetchTopSites(): Promise<Array<{ title: string; url: string }>> {
  const api = getChromeApi()?.topSites;
  if (!api) return [];
  try {
    const sites = await api.get();
    return sites
      .filter((s): s is { title: string; url: string } =>
        Boolean(s.url && /^https?:\/\//i.test(s.url)),
      )
      .map((s) => ({ title: s.title || s.url, url: s.url }));
  } catch {
    return [];
  }
}
