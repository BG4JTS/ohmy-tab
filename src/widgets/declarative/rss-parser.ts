import { isSafeHttpsUrl } from '@/marketplace/registry-schema';

export interface SafeFeedItem {
  title: string;
  link: string;
  published: string;
  summary: string;
}

function stripTagsAndTrim(raw: string | null | undefined, maxLen = 180): string {
  if (!raw) return '';
  return raw
    .replace(/<[^>]*>/g, ' ')
    .replace(/\s+/g, ' ')
    .trim()
    .slice(0, maxLen);
}

function formatDateLabel(raw: string | null | undefined): string {
  if (!raw) return '';
  const ts = Date.parse(raw.trim());
  if (Number.isNaN(ts)) return raw.trim().slice(0, 24);
  return new Date(ts).toLocaleDateString(undefined, {
    month: 'short',
    day: 'numeric',
  });
}

function pickSafeLink(candidate: string | null | undefined): string {
  const trimmed = candidate?.trim() ?? '';
  return isSafeHttpsUrl(trimmed) ? trimmed : '';
}

/**
 * Parses RSS 2.0 and Atom XML feeds safely via browser-native `DOMParser('application/xml')`.
 * Extracts strictly plain text fields and validated `https://` links (zero HTML execution).
 */
export function parseRssOrAtomXml(xmlText: string, maxItems = 12): SafeFeedItem[] {
  if (typeof DOMParser === 'undefined' || !xmlText.trim()) {
    return [];
  }

  try {
    const parser = new DOMParser();
    const doc = parser.parseFromString(xmlText, 'application/xml');
    if (doc.querySelector('parsererror')) {
      return [];
    }

    const rssNodes = Array.from(doc.querySelectorAll('item'));
    if (rssNodes.length > 0) {
      return rssNodes
        .slice(0, maxItems)
        .map((node) => ({
          title: stripTagsAndTrim(node.querySelector('title')?.textContent, 140),
          link: pickSafeLink(node.querySelector('link')?.textContent),
          published: formatDateLabel(
            node.querySelector('pubDate')?.textContent ??
              node.querySelector('date')?.textContent,
          ),
          summary: stripTagsAndTrim(
            node.querySelector('description')?.textContent,
            180,
          ),
        }))
        .filter((item) => item.title.length > 0);
    }

    const atomNodes = Array.from(doc.querySelectorAll('entry'));
    return atomNodes
      .slice(0, maxItems)
      .map((node) => {
        const linkEl =
          node.querySelector('link[rel="alternate"][href]') ??
          node.querySelector('link[href]');
        const href = linkEl?.getAttribute('href') ?? linkEl?.textContent;
        return {
          title: stripTagsAndTrim(node.querySelector('title')?.textContent, 140),
          link: pickSafeLink(href),
          published: formatDateLabel(
            node.querySelector('updated')?.textContent ??
              node.querySelector('published')?.textContent,
          ),
          summary: stripTagsAndTrim(
            node.querySelector('summary')?.textContent ??
              node.querySelector('content')?.textContent,
            180,
          ),
        };
      })
      .filter((item) => item.title.length > 0);
  } catch {
    return [];
  }
}
