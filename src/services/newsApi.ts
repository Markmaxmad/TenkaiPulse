import { AnimeNewsItem } from '../types/series';

const NEWS_CACHE_KEY = 'tenkai_pulse_rss_news_es_v2';
const NEWS_TTL_MS = 1000 * 60 * 20; // 20 minutos

interface Rss2JsonResponse {
  status: string;
  items?: Array<{
    title: string;
    link: string;
    pubDate: string;
    thumbnail?: string;
    description?: string;
    enclosure?: { link?: string };
  }>;
}

function stripHtml(raw: string): string {
  return raw
    .replace(/<[^>]+>/g, '')
    .replace(/&nbsp;/g, ' ')
    .replace(/&amp;/g, '&')
    .replace(/&quot;/g, '"')
    .replace(/&#0*39;|&apos;/g, "'")
    .replace(/&#8217;/g, '’')
    .replace(/&#8220;|&#8221;/g, '"')
    .replace(/&#8230;/g, '...')
    .replace(/\s+/g, ' ')
    .trim();
}

export async function fetchAnimeNews(signal?: AbortSignal): Promise<AnimeNewsItem[]> {
  try {
    const cachedRaw = localStorage.getItem(NEWS_CACHE_KEY);
    if (cachedRaw) {
      const parsed = JSON.parse(cachedRaw) as { ts: number; data: AnimeNewsItem[] };
      if (Date.now() - parsed.ts < NEWS_TTL_MS && parsed.data.length > 0) {
        return parsed.data;
      }
    }
  } catch {
    // Ignore
  }

  const feeds = [
    {
      source: 'Ramen Para Dos',
      url: 'https://ramenparados.com/feed/',
    },
    {
      source: 'Areajugones Anime',
      url: 'https://areajugones.sport.es/anime/feed/',
    },
    {
      source: 'ANMTV',
      url: 'https://www.anmtvla.com/feeds/posts/default?alt=rss',
    },
  ];

  for (const feed of feeds) {
    try {
      const res = await fetch(
        `https://api.rss2json.com/v1/api.json?rss_url=${encodeURIComponent(feed.url)}`,
        { signal }
      );
      if (!res.ok) continue;
      const json = (await res.json()) as Rss2JsonResponse;
      if (json.status !== 'ok' || !json.items?.length) continue;

      const items: AnimeNewsItem[] = json.items.slice(0, 12).map((item, idx) => ({
        id: `${feed.source}-${idx}-${item.link}`,
        title: stripHtml(item.title),
        link: item.link,
        pubDate: item.pubDate,
        source: feed.source,
        thumbnail: item.thumbnail || item.enclosure?.link || undefined,
        excerpt: stripHtml(item.description || '').slice(0, 160),
      }));

      try {
        localStorage.setItem(NEWS_CACHE_KEY, JSON.stringify({ ts: Date.now(), data: items }));
      } catch {
        // Ignore
      }
      return items;
    } catch {
      // Try next feed
    }
  }

  return [];
}
