import { AnimeSeries } from '../types/series';

export interface SpanishTrailerMatch {
  youtubeId?: string;
  isSpanishSource: boolean;
  channelName?: string;
}

interface SpanishTrailerEntry {
  youtubeId: string;
  channelName: string;
  malIds?: number[];
  aniListIds?: number[];
  keywords: string[];
}

interface ChannelFeedVideo {
  youtubeId: string;
  title: string;
  channelName: string;
}

const CHANNEL_FEED_CACHE_KEY = 'tenkai_radar_yt_es_feeds_v1';
const CHANNEL_FEED_TTL_MS = 1000 * 60 * 30;
const NOEMBED_CACHE_KEY = 'tenkai_radar_yt_noembed_v1';

const SPANISH_YT_CHANNELS = [
  { name: 'Crunchyroll en Español', channelId: 'UC-5MT-BUxTzkPTWMediyV0w' },
  { name: 'Netflix Latinoamérica', channelId: 'UC5ZiUaIJ2b5dYBYGf5iEUrA' },
  { name: 'SelectaVisión', channelId: 'UCwUeTOXP3DD9DIvHttowuSA' },
];

// IDs verificados de canales oficiales en español (Crunchyroll en Español, Netflix LATAM, SelectaVisión, Sony Pictures)
const SPANISH_TRAILER_REGISTRY: SpanishTrailerEntry[] = [
  {
    youtubeId: 'dR7DW4ykE8k',
    channelName: 'Crunchyroll en Español',
    malIds: [52299, 58567],
    aniListIds: [151807, 176496],
    keywords: ['solo leveling', 'ore dake level up'],
  },
  {
    youtubeId: '5_I0MuPfMb4',
    channelName: 'Crunchyroll en Español',
    malIds: [57334, 60543],
    aniListIds: [171018, 185660],
    keywords: ['dandadan', 'dan da dan'],
  },
  {
    youtubeId: 'OknvvwMcXa4',
    channelName: 'Crunchyroll en Español',
    malIds: [40748, 51009, 57658],
    aniListIds: [113415, 145064, 172463],
    keywords: ['jujutsu kaisen'],
  },
  {
    youtubeId: 'j6NeBGBv14Q',
    channelName: 'Sony Pictures Argentina',
    malIds: [44511, 57555],
    aniListIds: [127230, 171627],
    keywords: ['chainsaw man'],
  },
  {
    youtubeId: '9qz9U57bIOI',
    channelName: 'Netflix Latinoamérica',
    malIds: [21],
    aniListIds: [21],
    keywords: ['one piece'],
  },
  {
    youtubeId: 'UF4Fz5WKGCc',
    channelName: 'Netflix Latinoamérica',
    malIds: [58939, 60871],
    aniListIds: [177709],
    keywords: ['sakamoto days'],
  },
  {
    youtubeId: 'zZNHG3jP8a0',
    channelName: 'Crunchyroll en Español',
    malIds: [49596, 54865],
    aniListIds: [137822, 163146],
    keywords: ['blue lock', 'bluelock'],
  },
  {
    youtubeId: 'yeu8_V2mOPE',
    channelName: 'Sony Pictures España',
    malIds: [20583, 28891, 32935, 38883, 40776, 52742],
    aniListIds: [20464, 20992, 21698, 106625, 153800],
    keywords: ['haikyu', 'haikyuu'],
  },
  {
    youtubeId: 'w8GfwrRRbjc',
    channelName: 'Crunchyroll en Español',
    malIds: [37521, 49387],
    aniListIds: [101348, 136430],
    keywords: ['vinland saga'],
  },
  {
    youtubeId: '70tdB-1Lwqc',
    channelName: 'Crunchyroll en Español',
    malIds: [32182, 37510, 50172],
    aniListIds: [21507, 101338, 140439],
    keywords: ['mob psycho 100'],
  },
  {
    youtubeId: 'EjtYNhWHbuE',
    channelName: 'Crunchyroll en Español',
    malIds: [16498, 25777, 35760, 38524, 40028, 48583, 51535],
    aniListIds: [16498, 20958, 99147, 104578, 110277, 131681, 146984],
    keywords: ['attack on titan', 'shingeki no kyojin'],
  },
  {
    youtubeId: 'YT90RLBEB8M',
    channelName: 'SelectaVisión',
    malIds: [170, 45649],
    aniListIds: [170, 128207],
    keywords: ['slam dunk'],
  },
  {
    youtubeId: 'tZRpLrZgr6w',
    channelName: 'Netflix Latinoamérica',
    malIds: [14719, 20899, 31933, 37991, 48661],
    aniListIds: [14719, 20474, 21450, 102883, 131942],
    keywords: ['jojo'],
  },
  {
    youtubeId: 'MipptzUzDss',
    channelName: 'Crunchyroll en Español',
    malIds: [35507, 51096, 51180],
    aniListIds: [98659, 145545, 146066],
    keywords: ['classroom of the elite', 'youkoso jitsuryoku'],
  },
  {
    youtubeId: 'Pu4xBOR4QKw',
    channelName: 'Crunchyroll en Español',
    malIds: [223, 813, 30694, 56894],
    aniListIds: [223, 813, 21175, 170083],
    keywords: ['dragon ball'],
  },
  {
    youtubeId: 'ZfvXznt0UlA',
    channelName: 'Crunchyroll en Español',
    malIds: [52991, 59978],
    aniListIds: [154587, 182255],
    keywords: ['frieren', 'sousou no frieren'],
  },
  {
    youtubeId: 'SKQWT0As7oc',
    channelName: 'Crunchyroll en Español',
    malIds: [38000, 40456, 47778, 51019, 55701, 59192],
    aniListIds: [101922, 112151, 129874, 145139, 166240],
    keywords: ['kimetsu no yaiba', 'demon slayer'],
  },
  {
    youtubeId: '96LLgmoZDfI',
    channelName: 'Crunchyroll en Español',
    malIds: [52588, 59177],
    aniListIds: [153288, 178754],
    keywords: ['kaiju no. 8', 'kaiju no 8', 'kaijuu 8-gou'],
  },
  {
    youtubeId: '12_GkVgHcDQ',
    channelName: 'Crunchyroll en Español',
    malIds: [50265, 50602, 53887, 59027],
    aniListIds: [140960, 142838, 158927, 177937],
    keywords: ['spy x family', 'spy×family'],
  },
];

function normalizeText(value: string): string {
  return value
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-z0-9\s]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

function extractYoutubeIdFromUrl(url: string): string | null {
  const match = url.match(/(?:v=|\/embed\/|youtu\.be\/)([A-Za-z0-9_-]{6,20})/);
  return match ? match[1] : null;
}

export function isSpanishYouTubeChannelOrTitle(authorName?: string, videoTitle?: string): boolean {
  const author = normalizeText(authorName || '');
  const title = normalizeText(videoTitle || '');

  const spanishChannelPatterns = [
    'crunchyroll en espanol',
    'crunchyroll es',
    'crunchyroll la',
    'netflix latinoamerica',
    'netflix espana',
    'selectavision',
    'selecta vision',
    'anime onegai',
    'prime video latinoamerica',
    'prime video espana',
    'disney+ latinoamerica',
    'disney plus latinoamerica',
    'sony pictures argentina',
    'sony pictures mexico',
    'sony pictures espana',
    'sony pictures latinoamerica',
    'jonu media',
    'anime box',
    'konnichiwa',
  ];

  if (spanishChannelPatterns.some((p) => author.includes(p))) {
    return true;
  }

  const spanishTitlePatterns = [
    'trailer oficial',
    'sub espanol',
    'subtitulado al espanol',
    'doblaje',
    'espanol latino',
    'castellano',
    'en espanol',
    'avance oficial',
  ];

  return spanishTitlePatterns.some((p) => title.includes(p));
}

export function getVerifiedSpanishTrailerSync(series: AnimeSeries): SpanishTrailerMatch | null {
  const titleNorm = normalizeText(series.title);
  const altNorm = normalizeText(series.altTitle || '');

  for (const entry of SPANISH_TRAILER_REGISTRY) {
    if (entry.malIds?.includes(series.animeMalId)) {
      return {
        youtubeId: entry.youtubeId,
        isSpanishSource: true,
        channelName: entry.channelName,
      };
    }
    if (series.aniListId && entry.aniListIds?.includes(series.aniListId)) {
      return {
        youtubeId: entry.youtubeId,
        isSpanishSource: true,
        channelName: entry.channelName,
      };
    }
    if (
      entry.keywords.some(
        (kw) => titleNorm.includes(kw) || (altNorm && altNorm.includes(kw))
      )
    ) {
      return {
        youtubeId: entry.youtubeId,
        isSpanishSource: true,
        channelName: entry.channelName,
      };
    }
  }

  return null;
}

let inFlightFeedsPromise: Promise<ChannelFeedVideo[]> | null = null;

async function fetchSpanishChannelFeeds(signal?: AbortSignal): Promise<ChannelFeedVideo[]> {
  try {
    const raw = localStorage.getItem(CHANNEL_FEED_CACHE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as { ts: number; data: ChannelFeedVideo[] };
      if (Date.now() - parsed.ts < CHANNEL_FEED_TTL_MS && parsed.data.length > 0) {
        return parsed.data;
      }
    }
  } catch {
    // Ignorar error de caché
  }

  if (inFlightFeedsPromise) return inFlightFeedsPromise;

  inFlightFeedsPromise = (async () => {
    try {
      const feedResults = await Promise.all(
        SPANISH_YT_CHANNELS.map(async (channel) => {
          try {
            const rssUrl = `https://www.youtube.com/feeds/videos.xml?channel_id=${channel.channelId}`;
            const res = await fetch(
              `https://api.rss2json.com/v1/api.json?rss_url=${encodeURIComponent(rssUrl)}`,
              { signal }
            );
            if (!res.ok) return [];
            const json = (await res.json()) as {
              status?: string;
              items?: Array<{ title?: string; link?: string }>;
            };
            if (json.status !== 'ok' || !json.items?.length) return [];

            return json.items
              .map((item) => {
                const ytId = item.link ? extractYoutubeIdFromUrl(item.link) : null;
                if (!ytId || !item.title) return null;
                return {
                  youtubeId: ytId,
                  title: item.title,
                  channelName: channel.name,
                };
              })
              .filter((v): v is ChannelFeedVideo => Boolean(v));
          } catch {
            return [];
          }
        })
      );

      const merged = feedResults.flat();
      if (merged.length > 0) {
        try {
          localStorage.setItem(
            CHANNEL_FEED_CACHE_KEY,
            JSON.stringify({ ts: Date.now(), data: merged })
          );
        } catch {
          // Ignorar límite de almacenamiento
        }
      }
      return merged;
    } finally {
      inFlightFeedsPromise = null;
    }
  })();

  return inFlightFeedsPromise;
}

function findTrailerInSpanishFeeds(
  series: AnimeSeries,
  videos: ChannelFeedVideo[]
): SpanishTrailerMatch | null {
  const candidates = [series.title, series.altTitle]
    .filter((v): v is string => Boolean(v))
    .map(normalizeText)
    .filter((t) => t.length >= 4);

  if (candidates.length === 0) return null;

  const trailerWords = ['trailer', 'avance', 'adelanto', 'teaser', 'pv'];

  const matching = videos.filter((video) => {
    const vTitle = normalizeText(video.title);
    const hasTitle = candidates.some((c) => {
      if (vTitle.includes(c)) return true;
      const baseTitle = c.replace(/\b(season|temporada|part|parte)\s*\d+\b/g, '').trim();
      return baseTitle.length >= 6 && vTitle.includes(baseTitle);
    });
    if (!hasTitle) return false;
    return trailerWords.some((w) => vTitle.includes(w));
  });

  if (matching.length === 0) return null;
  return {
    youtubeId: matching[0].youtubeId,
    isSpanishSource: true,
    channelName: matching[0].channelName,
  };
}

async function inspectYouTubeVideoMeta(
  youtubeId: string,
  signal?: AbortSignal
): Promise<{ title?: string; authorName?: string } | null> {
  try {
    const raw = localStorage.getItem(NOEMBED_CACHE_KEY);
    if (raw) {
      const cache = JSON.parse(raw) as Record<
        string,
        { title?: string; authorName?: string }
      >;
      if (cache[youtubeId]) return cache[youtubeId];
    }
  } catch {
    // Ignorar
  }

  try {
    const res = await fetch(
      `https://noembed.com/embed?url=${encodeURIComponent(
        `https://www.youtube.com/watch?v=${youtubeId}`
      )}`,
      { signal }
    );
    if (!res.ok) return null;
    const json = (await res.json()) as {
      title?: string;
      author_name?: string;
      error?: string;
    };
    if (json.error) return null;

    const meta = { title: json.title, authorName: json.author_name };
    try {
      const raw = localStorage.getItem(NOEMBED_CACHE_KEY);
      const cache = raw ? (JSON.parse(raw) as Record<string, typeof meta>) : {};
      cache[youtubeId] = meta;
      localStorage.setItem(NOEMBED_CACHE_KEY, JSON.stringify(cache));
    } catch {
      // Ignorar
    }
    return meta;
  } catch {
    return null;
  }
}

/**
 * Resuelve el mejor tráiler de YouTube priorizando cuentas oficiales en español
 * (Crunchyroll en Español, Netflix Latinoamérica, SelectaVisión, Sony Pictures)
 * para garantizar subtítulos y textos propios del video en español.
 */
export async function resolveSpanishTrailer(
  series: AnimeSeries,
  fallbackAniListYoutubeId?: string,
  signal?: AbortSignal
): Promise<SpanishTrailerMatch> {
  // 1. Registro verificado de canales oficiales en español
  const syncMatch = getVerifiedSpanishTrailerSync(series);
  if (syncMatch) return syncMatch;

  // 2. Búsqueda en feeds en vivo de Crunchyroll en Español, Netflix LATAM y SelectaVisión
  try {
    const feedVideos = await fetchSpanishChannelFeeds(signal);
    const feedMatch = findTrailerInSpanishFeeds(series, feedVideos);
    if (feedMatch) return feedMatch;
  } catch {
    // Continuar con verificación de respaldo
  }

  // 3. Verificar si el tráiler de AniList pertenece a una cuenta en español
  const candidateId = fallbackAniListYoutubeId || series.trailerYoutubeId;
  if (!candidateId) {
    return { isSpanishSource: false };
  }

  const meta = await inspectYouTubeVideoMeta(candidateId, signal);
  if (meta && isSpanishYouTubeChannelOrTitle(meta.authorName, meta.title)) {
    return {
      youtubeId: candidateId,
      isSpanishSource: true,
      channelName: meta.authorName,
    };
  }

  return {
    youtubeId: candidateId,
    isSpanishSource: false,
    channelName: meta?.authorName,
  };
}
