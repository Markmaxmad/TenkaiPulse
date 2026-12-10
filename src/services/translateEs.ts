const ES_TRANSLATION_CACHE_KEY = 'tenkai_radar_es_synopsis_v1';
const MAX_CACHE_ENTRIES = 250;

const inFlightTranslations = new Map<string, Promise<string>>();

function hashTextKey(text: string): string {
  let hash = 2166136261;
  for (let i = 0; i < text.length; i++) {
    hash ^= text.charCodeAt(i);
    hash = Math.imul(hash, 16777619);
  }
  return `${text.length}_${(hash >>> 0).toString(36)}`;
}

function readTranslationCache(): Record<string, string> {
  try {
    const raw = localStorage.getItem(ES_TRANSLATION_CACHE_KEY);
    if (!raw) return {};
    return JSON.parse(raw) as Record<string, string>;
  } catch {
    return {};
  }
}

function writeTranslationCacheEntry(key: string, translated: string) {
  try {
    const cache = readTranslationCache();
    const keys = Object.keys(cache);
    if (keys.length >= MAX_CACHE_ENTRIES) {
      for (const oldKey of keys.slice(0, 50)) {
        delete cache[oldKey];
      }
    }
    cache[key] = translated;
    localStorage.setItem(ES_TRANSLATION_CACHE_KEY, JSON.stringify(cache));
  } catch {
    // Ignorar límite de almacenamiento
  }
}

export function cleanAniListDescription(raw?: string | null): string {
  if (!raw) return '';
  return raw
    .replace(/<br\s*\/?>/gi, ' ')
    .replace(/<[^>]+>/g, '')
    .replace(/&nbsp;/g, ' ')
    .replace(/&amp;/g, '&')
    .replace(/&quot;/g, '"')
    .replace(/&#0*39;|&apos;/g, "'")
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&mdash;/g, '—')
    .replace(/&ndash;/g, '–')
    .replace(/\(Source:\s*[^)]+\)/gi, '')
    .replace(/\[Written by [^\]]+\]/gi, '')
    .replace(/\s+/g, ' ')
    .trim();
}

export function trimAtSentenceBoundary(text: string, maxLen = 460): string {
  if (text.length <= maxLen) return text;
  const slice = text.slice(0, maxLen);
  const lastSentenceEnd = Math.max(
    slice.lastIndexOf('. '),
    slice.lastIndexOf('! '),
    slice.lastIndexOf('? ')
  );
  if (lastSentenceEnd > maxLen * 0.45) {
    return slice.slice(0, lastSentenceEnd + 1).trim();
  }
  const lastSpace = slice.lastIndexOf(' ');
  return `${(lastSpace > 40 ? slice.slice(0, lastSpace) : slice).trim()}...`;
}

export function looksSpanish(text: string): boolean {
  const trimmed = text.trim();
  if (!trimmed) return true;
  if (/[áéíóúüñ¿¡]/i.test(trimmed)) return true;

  const spanishMatches = trimmed.match(
    /\b(el|la|los|las|un|una|unos|unas|del|al|para|con|por|entre|hacia|desde|sobre|mientras|cuando|tras|durante|pero|como|su|sus|que|es|son|fue|sin|hasta|historia|joven|mundo|poder|vida|amigos|escuela|serie|anime|temporada)\b/gi
  );
  const englishMatches = trimmed.match(
    /\b(the|and|with|from|into|their|they|his|her|she|he|who|which|that|this|for|after|before|when|while|world|story|young|power|life|school|high|becomes|discovers)\b/gi
  );

  const esCount = spanishMatches?.length ?? 0;
  const enCount = englishMatches?.length ?? 0;
  return esCount >= 3 && esCount >= enCount;
}

function splitIntoChunks(text: string, maxChunkLen = 440): string[] {
  if (text.length <= maxChunkLen) return [text];

  const sentences = text.match(/[^.!?]+[.!?]+(\s|$)|[^.!?]+$/g) || [text];
  const chunks: string[] = [];
  let current = '';

  for (const sentence of sentences) {
    const cleanSentence = sentence.trim();
    if (!cleanSentence) continue;
    if ((current ? `${current} ${cleanSentence}` : cleanSentence).length <= maxChunkLen) {
      current = current ? `${current} ${cleanSentence}` : cleanSentence;
    } else {
      if (current) chunks.push(current);
      if (cleanSentence.length <= maxChunkLen) {
        current = cleanSentence;
      } else {
        chunks.push(trimAtSentenceBoundary(cleanSentence, maxChunkLen));
        current = '';
      }
      if (chunks.length >= 2) break;
    }
  }

  if (current && chunks.length < 2) {
    chunks.push(current);
  }

  return chunks.slice(0, 2);
}

async function translateChunkEnToEs(chunk: string, signal?: AbortSignal): Promise<string | null> {
  const url = `https://api.mymemory.translated.net/get?q=${encodeURIComponent(chunk)}&langpair=en|es`;
  const res = await fetch(url, { signal });
  if (!res.ok) return null;

  const json = (await res.json()) as {
    responseStatus?: number;
    responseData?: { translatedText?: string };
  };

  if (json.responseStatus !== 200) return null;
  const translated = json.responseData?.translatedText?.trim();
  if (!translated || translated.toUpperCase().includes('MYMEMORY WARNING')) {
    return null;
  }
  return cleanAniListDescription(translated);
}

/**
 * Traduce automáticamente al español textos o sinopsis provenientes de APIs en inglés,
 * usando caché persistente en localStorage y deduplicación de peticiones.
 */
export async function translateTextToSpanish(
  rawText?: string | null,
  signal?: AbortSignal
): Promise<string> {
  const cleaned = cleanAniListDescription(rawText);
  if (!cleaned) return '';
  if (looksSpanish(cleaned)) return cleaned;

  const trimmedSource = trimAtSentenceBoundary(cleaned, 780);
  const cacheKey = hashTextKey(trimmedSource);
  const cached = readTranslationCache()[cacheKey];
  if (cached) return cached;

  const existingPromise = inFlightTranslations.get(cacheKey);
  if (existingPromise) return existingPromise;

  const work = (async () => {
    try {
      const chunks = splitIntoChunks(trimmedSource, 440);
      const results = await Promise.all(
        chunks.map((chunk) => translateChunkEnToEs(chunk, signal))
      );

      const validParts = results.filter((part): part is string => Boolean(part));
      if (validParts.length === 0) return trimmedSource;

      const joined = validParts.join(' ').replace(/\s+/g, ' ').trim();
      if (joined) {
        writeTranslationCacheEntry(cacheKey, joined);
        return joined;
      }
      return trimmedSource;
    } catch {
      return trimmedSource;
    } finally {
      inFlightTranslations.delete(cacheKey);
    }
  })();

  inFlightTranslations.set(cacheKey, work);
  return work;
}
