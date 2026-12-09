import { fetchMangaCoverByMalId } from './anilistApi';

const MANGA_CACHE_KEY = 'tenkai_pulse_manga_covers_v4';
const CACHE_TTL_MS = 1000 * 60 * 60 * 24 * 7;

function readCachedMangaCover(mangaMalId: number): string | undefined {
  try {
    const raw = localStorage.getItem(MANGA_CACHE_KEY);
    if (!raw) return undefined;
    const map = JSON.parse(raw) as Record<string, { url: string; ts: number }>;
    const entry = map[String(mangaMalId)];
    if (!entry || Date.now() - entry.ts > CACHE_TTL_MS) return undefined;
    return entry.url;
  } catch {
    return undefined;
  }
}

function writeCachedMangaCover(mangaMalId: number, url: string) {
  try {
    const raw = localStorage.getItem(MANGA_CACHE_KEY);
    const map = raw ? (JSON.parse(raw) as Record<string, { url: string; ts: number }>) : {};
    map[String(mangaMalId)] = { url, ts: Date.now() };
    localStorage.setItem(MANGA_CACHE_KEY, JSON.stringify(map));
  } catch {
    // Ignore storage quota
  }
}

/**
 * Obtiene la portada oficial del Tomo del Manga:
 * 1) AniList GraphQL por idMal (rápido y HD)
 * 2) Jikan v4 /manga/{id} como respaldo
 */
export async function fetchMangaCoverWithFallback(mangaMalId?: number): Promise<string | undefined> {
  if (!mangaMalId) return undefined;

  const cached = readCachedMangaCover(mangaMalId);
  if (cached) return cached;

  const aniUrl = await fetchMangaCoverByMalId(mangaMalId);
  if (aniUrl) {
    writeCachedMangaCover(mangaMalId, aniUrl);
    return aniUrl;
  }

  try {
    const res = await fetch(`https://api.jikan.moe/v4/manga/${mangaMalId}`);
    if (res.ok) {
      const json = await res.json();
      const url: string | undefined =
        json?.data?.images?.webp?.large_image_url || json?.data?.images?.jpg?.large_image_url;
      if (url) {
        writeCachedMangaCover(mangaMalId, url);
        return url;
      }
    }
  } catch {
    // Ignore
  }

  return undefined;
}
