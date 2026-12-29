export const SITE_CONFIG = {
  brandName: 'OhMyTab',
  canonicalOrigin: 'https://bg4jts.github.io/ohmy-tab/',
  edgeStoreUrl:
    'https://microsoftedge.microsoft.com/addons/detail/ohmytab/loificcpdpeijdiobkndeajbemeegkka',
  /** Published Chrome Web Store listing (Full edition). */
  chromeStoreUrl:
    'https://chromewebstore.google.com/detail/ohmytab/miikiiikflnppfcmegijpijmkefaogfe' as
      | string
      | null,
  githubRepoUrl: 'https://github.com/BG4JTS/ohmy-tab',
  githubReleasesUrl: 'https://github.com/BG4JTS/ohmy-tab/releases',
  githubIssuesUrl:
    'https://github.com/BG4JTS/ohmy-tab/issues/new?labels=widget-wish&title=%5BWidget+Wish%5D+',
  feedbackPortalUrl: 'https://fb.bg4jts.cn/ohmy-tab/issues',
  docsUrlEn: 'https://docs.bg4jts.cn/ohmytab/',
  docsUrlZh: 'https://docs.bg4jts.cn/zh/ohmytab/',
  /** Fill with published Bilibili BV URL once Phase 4 video goes live. */
  bilibiliVideoUrl: null as string | null,
  registryCdnBase: 'https://cdn.jsdelivr.net/gh/BG4JTS/ohmy-tab@main/registry',
} as const;

export function withBase(relativePath: string): string {
  const base = import.meta.env.BASE_URL || '/';
  const normalizedBase = base.endsWith('/') ? base : `${base}/`;
  const normalizedPath = relativePath.replace(/^\/+/, '');
  return `${normalizedBase}${normalizedPath}`;
}

export function detectBrowserChannel(): 'edge' | 'chrome' | 'other' {
  if (typeof navigator === 'undefined') return 'other';
  const ua = navigator.userAgent;
  if (/Edg\//i.test(ua)) return 'edge';
  if (/Chrome\//i.test(ua)) return 'chrome';
  return 'other';
}
