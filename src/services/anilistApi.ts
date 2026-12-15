import {
  AiringScheduleEntry,
  AniListRelationItem,
  AnimeCharacterCredit,
  AnimeRecommendationItem,
  AnimeSeries,
  AnimeTagItem,
  AnimeTechnicalInfo,
  ExternalStreamingLink,
  PersonalTrackerItem,
  SeriesStatus,
  StreamingPlatform,
  ThemeFilter,
  WatchStatus,
} from '../types/series';
import {
  cleanAniListDescription,
  translateTextToSpanish,
  trimAtSentenceBoundary,
} from './translateEs';
import {
  getVerifiedSpanishTrailerSync,
  resolveSpanishTrailer,
} from './spanishTrailers';
import {
  expandSearchTermsForApi,
  rankAndFilterSearchResults,
} from '../utils/searchMatch';

const ANILIST_ENDPOINT = 'https://graphql.anilist.co';
const ANILIST_CACHE_KEY = 'tenkai_radar_anilist_cache_v10';
const CACHE_TTL_MS = 1000 * 60 * 15; // 15 minutos para mantener emisiones al día y carga rápida

export const CRUNCHYROLL_CATEGORIES: ThemeFilter[] = [
  { id: 'action', labelEs: 'Acción', anilistGenre: 'Action' },
  { id: 'adventure', labelEs: 'Aventura', anilistGenre: 'Adventure' },
  { id: 'comedy', labelEs: 'Comedia', anilistGenre: 'Comedy' },
  { id: 'drama', labelEs: 'Drama', anilistGenre: 'Drama' },
  { id: 'fantasy', labelEs: 'Fantasía', anilistGenre: 'Fantasy' },
  { id: 'music', labelEs: 'Musical', anilistGenre: 'Music' },
  { id: 'romance', labelEs: 'Romance', anilistGenre: 'Romance' },
  { id: 'scifi', labelEs: 'Ciencia Ficción', anilistGenre: 'Sci-Fi' },
  { id: 'seinen', labelEs: 'Seinen', anilistTag: 'Seinen' },
  { id: 'shoujo', labelEs: 'Shoujo', anilistTag: 'Shoujo' },
  { id: 'shounen', labelEs: 'Shounen', anilistTag: 'Shounen' },
  { id: 'slice-of-life', labelEs: 'Recuentos de la Vida', anilistGenre: 'Slice of Life' },
  { id: 'sports', labelEs: 'Deportes', anilistGenre: 'Sports' },
  { id: 'supernatural', labelEs: 'Sobrenatural', anilistGenre: 'Supernatural' },
  { id: 'thriller', labelEs: 'Suspenso', anilistGenre: 'Thriller' },
  { id: 'villains', labelEs: 'Villanos', anilistTag: 'Villainess' },
];

const GENRE_ES_MAP: Record<string, string> = {
  Action: 'Acción',
  Adventure: 'Aventura',
  Comedy: 'Comedia',
  Drama: 'Drama',
  Ecchi: 'Ecchi',
  Fantasy: 'Fantasía',
  Horror: 'Terror',
  MahouShoujo: 'Chicas Mágicas',
  'Mahou Shoujo': 'Chicas Mágicas',
  Mecha: 'Mecha',
  Music: 'Musical',
  Mystery: 'Misterio',
  Psychological: 'Psicológico',
  Romance: 'Romance',
  'Sci-Fi': 'Ciencia Ficción',
  'Slice of Life': 'Recuentos de la Vida',
  Sports: 'Deportes',
  Supernatural: 'Sobrenatural',
  Thriller: 'Suspenso',
  TV: 'Serie TV',
  MOVIE: 'Película',
  OVA: 'OVA',
  ONA: 'ONA',
  SPECIAL: 'Especial',
  TV_SHORT: 'Corto TV',
  ANIME: 'Anime',
  MANGA: 'Manga',
  NOVEL: 'Novela ligera',
  ONE_SHOT: 'Capítulo único',
};

export function translateGenresToEs(genres: string[]): string[] {
  return genres.map((g) => GENRE_ES_MAP[g] || g);
}

const RELATION_FORMAT_ES: Record<string, string> = {
  TV: 'Serie TV',
  MOVIE: 'Película',
  OVA: 'OVA',
  ONA: 'ONA',
  SPECIAL: 'Especial',
  TV_SHORT: 'Corto TV',
  MANGA: 'Manga',
  NOVEL: 'Novela ligera',
  ONE_SHOT: 'Capítulo único',
  ANIME: 'Anime',
};

export function translateFormatToEs(format?: string | null): string {
  if (!format) return 'Anime';
  return RELATION_FORMAT_ES[format] || format;
}

const SOURCE_ES_MAP: Record<string, string> = {
  MANGA: 'Adaptado de Manga',
  LIGHT_NOVEL: 'Adaptado de Novela ligera',
  ORIGINAL: 'Obra original',
  WEB_NOVEL: 'Adaptado de Novela web',
  VISUAL_NOVEL: 'Adaptado de Novela visual',
  VIDEO_GAME: 'Adaptado de Videojuego',
  NOVEL: 'Adaptado de Novela',
  OTHER: 'Adaptación mixta',
};

export function translateSourceToEs(source?: string | null): string {
  if (!source) return 'Adaptado de Manga';
  return SOURCE_ES_MAP[source] || source;
}

const TAG_ES_MAP: Record<string, string> = {
  Magic: 'Magia',
  'Dark Fantasy': 'Fantasía oscura',
  'Super Power': 'Superpoderes',
  Swordplay: 'Espadas',
  Demons: 'Demonios',
  Tragedy: 'Tragedia',
  Revenge: 'Venganza',
  Survival: 'Supervivencia',
  'Coming of Age': 'Superación',
  'Martial Arts': 'Artes marciales',
  'Anti-Hero': 'Antihéroe',
  School: 'Escolar',
  'Ensemble Cast': 'Elenco coral',
  'Male Protagonist': 'Protagonista masculino',
  'Female Protagonist': 'Protagonista femenino',
  Shounen: 'Shōnen',
  Seinen: 'Seinen',
  Shoujo: 'Shōjo',
  Gore: 'Violencia explícita',
  Conspiracy: 'Conspiración',
  Politics: 'Política',
  Pirates: 'Piratas',
  Aliens: 'Extraterrestres',
  Ghost: 'Fantasmas',
  Volleyball: 'Voleibol',
  Basketball: 'Baloncesto',
  Football: 'Fútbol',
  Military: 'Militar',
  Dystopian: 'Distopía',
  Isekai: 'Isekai',
  Reincarnation: 'Reencarnación',
  'Time Manipulation': 'Viajes en el tiempo',
  Mythology: 'Mitología',
  'Urban Fantasy': 'Fantasía urbana',
  'Monster Boy': 'Monstruos',
  Assassins: 'Asesinos',
  Crime: 'Crimen',
  Detective: 'Detectives',
  Delinquents: 'Delincuentes',
  Yakuza: 'Yakuza',
  Work: 'Trabajo',
  'Found Family': 'Familia elegida',
  Rivalry: 'Rivalidad',
  'Battle Royale': 'Supervivencia grupal',
  'Historical': 'Histórico',
  Samurai: 'Samurái',
  Ninja: 'Ninja',
  Space: 'Espacio',
  Monsters: 'Monstruos',
  Vampire: 'Vampiros',
  Alchemy: 'Alquimia',
  Cultivation: 'Artes místicas',
  'Video Games': 'Videojuegos',
  'Post-Apocalyptic': 'Postapocalíptico',
  Philosophy: 'Filosófico',
  Memory: 'Memoria',
};

export function translateTagToEs(name: string): string {
  return TAG_ES_MAP[name] || GENRE_ES_MAP[name] || name;
}

interface RawAniListMedia {
  id: number;
  idMal?: number | null;
  title?: {
    romaji?: string | null;
    english?: string | null;
    native?: string | null;
  };
  synonyms?: string[] | null;
  status?: SeriesStatus | null;
  format?: string | null;
  source?: string | null;
  countryOfOrigin?: string | null;
  isAdult?: boolean | null;
  duration?: number | null;
  season?: string | null;
  seasonYear?: number | null;
  startDate?: { year?: number | null; month?: number | null; day?: number | null } | null;
  endDate?: { year?: number | null } | null;
  episodes?: number | null;
  averageScore?: number | null;
  popularity?: number | null;
  trending?: number | null;
  rankings?: Array<{
    rank?: number | null;
    type?: string | null;
    allTime?: boolean | null;
  }> | null;
  genres?: string[];
  tags?: Array<{
    name?: string | null;
    rank?: number | null;
    isGeneralSpoiler?: boolean | null;
    isMediaSpoiler?: boolean | null;
  }> | null;
  description?: string | null;
  coverImage?: {
    extraLarge?: string | null;
    large?: string | null;
  };
  bannerImage?: string | null;
  trailer?: {
    id?: string | null;
    site?: string | null;
  } | null;
  nextAiringEpisode?: {
    airingAt: number;
    episode: number;
  } | null;
  externalLinks?: Array<{
    site?: string | null;
    type?: string | null;
    url?: string | null;
    color?: string | null;
  }>;
  studios?: {
    nodes?: Array<{
      name?: string | null;
    }>;
  };
  staff?: {
    edges?: Array<{
      role?: string | null;
      node?: {
        id: number;
        name?: {
          full?: string | null;
        };
      };
    }>;
  };
  characters?: {
    edges?: Array<{
      role?: string | null;
      node?: {
        id: number;
        name?: {
          full?: string | null;
        };
        image?: {
          large?: string | null;
          medium?: string | null;
        };
      };
      voiceActors?: Array<{
        id: number;
        name?: {
          full?: string | null;
        };
        image?: {
          medium?: string | null;
        };
      }>;
    }>;
  };
  recommendations?: {
    nodes?: Array<{
      rating?: number | null;
      mediaRecommendation?: {
        id: number;
        idMal?: number | null;
        format?: string | null;
        status?: SeriesStatus | null;
        episodes?: number | null;
        averageScore?: number | null;
        title?: {
          romaji?: string | null;
          english?: string | null;
        };
        coverImage?: {
          extraLarge?: string | null;
          large?: string | null;
        };
      } | null;
    }>;
  };
  relations?: {
    edges?: Array<{
      relationType?: string;
      node?: {
        id: number;
        idMal?: number | null;
        type?: 'ANIME' | 'MANGA';
        format?: string | null;
        status?: SeriesStatus | null;
        title?: {
          romaji?: string | null;
          english?: string | null;
        };
        coverImage?: {
          extraLarge?: string | null;
          large?: string | null;
        };
      };
    }>;
  };
}

const MEDIA_FRAGMENT = `
  id
  idMal
  title {
    romaji
    english
    native
  }
  synonyms
  status
  format
  season
  seasonYear
  startDate {
    year
    month
    day
  }
  episodes
  averageScore
  popularity
  trending
  genres
  description(asHtml: false)
  coverImage {
    extraLarge
    large
  }
  bannerImage
  trailer {
    id
    site
  }
  nextAiringEpisode {
    airingAt
    episode
  }
  externalLinks {
    site
    type
    url
    color
  }
`;

const MEDIA_WITH_RELATIONS_FRAGMENT = `
  ${MEDIA_FRAGMENT}
  source
  countryOfOrigin
  isAdult
  duration
  endDate {
    year
  }
  rankings {
    rank
    type
    allTime
  }
  tags {
    name
    rank
    isGeneralSpoiler
    isMediaSpoiler
  }
  studios(isMain: true) {
    nodes {
      name
    }
  }
  staff(sort: [RELEVANCE, ID], perPage: 10) {
    edges {
      role
      node {
        id
        name {
          full
        }
      }
    }
  }
  characters(sort: [ROLE, RELEVANCE, ID], perPage: 16) {
    edges {
      role
      node {
        id
        name {
          full
        }
        image {
          large
          medium
        }
      }
      voiceActors(language: JAPANESE, sort: RELEVANCE) {
        id
        name {
          full
        }
        image {
          medium
        }
      }
    }
  }
  recommendations(sort: [RATING_DESC, ID], perPage: 6) {
    nodes {
      rating
      mediaRecommendation {
        id
        idMal
        format
        status
        episodes
        averageScore
        title {
          romaji
          english
        }
        coverImage {
          extraLarge
          large
        }
      }
    }
  }
  relations {
    edges {
      relationType
      node {
        id
        idMal
        type
        format
        status
        title {
          romaji
          english
        }
        coverImage {
          extraLarge
          large
        }
      }
    }
  }
`;

function stripHtmlTags(text?: string | null): string {
  return cleanAniListDescription(text);
}

function readCache<T>(key: string, allowExpired = false): T | null {
  try {
    const raw = localStorage.getItem(`${ANILIST_CACHE_KEY}_${key}`);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as { ts: number; data: T };
    const isOffline = typeof navigator !== 'undefined' && !navigator.onLine;
    if (!allowExpired && !isOffline && Date.now() - parsed.ts > CACHE_TTL_MS) return null;
    return parsed.data;
  } catch {
    return null;
  }
}

function writeCache<T>(key: string, data: T) {
  try {
    localStorage.setItem(`${ANILIST_CACHE_KEY}_${key}`, JSON.stringify({ ts: Date.now(), data }));
  } catch {
    // Ignore storage quota
  }
}

async function queryAniList<T>(query: string, variables: Record<string, unknown>, signal?: AbortSignal): Promise<T> {
  const res = await fetch(ANILIST_ENDPOINT, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Accept: 'application/json',
    },
    body: JSON.stringify({ query, variables }),
    signal,
  });

  if (!res.ok) {
    throw new Error(`AniList HTTP ${res.status}`);
  }

  const json = await res.json();
  if (json.errors?.length) {
    throw new Error(json.errors[0].message || 'Error en AniList GraphQL');
  }
  return json.data as T;
}

function detectKnownPlatform(siteRaw: string): StreamingPlatform | undefined {
  const site = siteRaw.toLowerCase();
  if (site.includes('crunchyroll')) return 'Crunchyroll';
  if (site.includes('netflix')) return 'Netflix';
  if (site.includes('amazon') || site.includes('prime video')) return 'Prime Video';
  if (site.includes('disney')) return 'Disney+';
  if (site === 'max' || site.includes('hbo max')) return 'Max';
  if (site.includes('hidive')) return 'HIDIVE';
  if (site.includes('hulu')) return 'Hulu';
  return undefined;
}

function mapExternalLinksToPlatforms(
  links?: Array<{ site?: string | null; type?: string | null; url?: string | null; color?: string | null }>
): StreamingPlatform[] {
  if (!links || links.length === 0) return [];
  const detected = new Set<StreamingPlatform>();

  for (const link of links) {
    if (link.type && link.type !== 'STREAMING') continue;
    const matched = detectKnownPlatform(link.site || '');
    if (matched) detected.add(matched);
  }

  return Array.from(detected);
}

function mapExternalStreamingLinks(
  links?: Array<{ site?: string | null; type?: string | null; url?: string | null; color?: string | null }>
): ExternalStreamingLink[] {
  if (!links || links.length === 0) return [];
  const result: ExternalStreamingLink[] = [];
  const seenUrls = new Set<string>();

  for (const link of links) {
    if (link.type !== 'STREAMING' || !link.url || !link.site) continue;
    if (seenUrls.has(link.url)) continue;
    seenUrls.add(link.url);
    result.push({
      platform: detectKnownPlatform(link.site),
      site: link.site,
      url: link.url,
      color: link.color || undefined,
    });
  }

  return result;
}

function mapRelations(media: RawAniListMedia): AniListRelationItem[] {
  const edges = media.relations?.edges || [];
  const allowed = new Set(['PREQUEL', 'SEQUEL', 'ADAPTATION', 'SIDE_STORY', 'PARENT']);

  return edges
    .filter((e) => e.node && e.relationType && allowed.has(e.relationType))
    .map((e) => {
      const node = e.node!;
      return {
        id: node.id,
        malId: node.idMal ?? undefined,
        title: node.title?.english || node.title?.romaji || 'Título relacionado',
        relationType: (e.relationType || 'OTHER') as AniListRelationItem['relationType'],
        format: translateFormatToEs(node.format || node.type || 'ANIME'),
        status: node.status || 'FINISHED',
        coverUrl: node.coverImage?.extraLarge || node.coverImage?.large || undefined,
        type: node.type || 'ANIME',
      };
    });
}

export function mapAniListToSeries(media: RawAniListMedia): AnimeSeries {
  const title = media.title?.english || media.title?.romaji || 'Anime';
  const altTitle =
    media.title?.romaji && media.title.romaji !== title ? media.title.romaji : undefined;
  const status: SeriesStatus = media.status || 'FINISHED';
  const score100 = media.averageScore || 75;
  const malScore = Number((score100 / 10).toFixed(2));
  const aniListTrailerId =
    media.trailer?.site === 'youtube' && media.trailer.id ? media.trailer.id : undefined;

  const relations = mapRelations(media);
  const mangaAdapt = relations.find((r) => r.relationType === 'ADAPTATION' && r.type === 'MANGA');

  const cleanedDescription = stripHtmlTags(media.description);
  const synopsis =
    trimAtSentenceBoundary(cleanedDescription, 520) ||
    'Información sincronizada en tiempo real desde AniList.';

  const spanishTrailer = getVerifiedSpanishTrailerSync({
    id: `al-${media.id}`,
    aniListId: media.id,
    animeMalId: media.idMal || media.id,
    title,
    altTitle,
    status,
    nextAiringEpisode: null,
    hypeScore: 0,
    malScore,
    demographics: [],
    genres: [],
    shortSynopsisSafe: synopsis,
    mangaBridge: {
      volumeLabel: '',
      chapterLabel: '',
      format: 'Manga',
      totalEpisodes: null,
      rows: [],
    },
    fillerGuide: {
      canonPercentage: 100,
      fillerPercentage: 0,
      isFillerFree: true,
      skippableEpisodes: [],
    },
    isCurated: false,
  });

  return {
    id: `al-${media.id}`,
    aniListId: media.id,
    animeMalId: media.idMal || media.id,
    mangaMalId: mangaAdapt?.malId,
    title,
    altTitle,
    searchKeywords: Array.from(
      new Set(
        [
          media.title?.romaji,
          media.title?.english,
          media.title?.native,
          ...(media.synonyms || []),
        ].filter((v): v is string => Boolean(v && v.trim()))
      )
    ),
    status,
    format: media.format || undefined,
    popularity: media.popularity ?? undefined,
    trending: media.trending ?? undefined,
    season: media.season ?? undefined,
    seasonYear: media.seasonYear ?? undefined,
    startDate: media.startDate ?? undefined,
    nextAiringEpisode:
      status === 'RELEASING' && media.nextAiringEpisode
        ? {
            airingAt: media.nextAiringEpisode.airingAt,
            episode: media.nextAiringEpisode.episode,
          }
        : null,
    hypeScore: Math.min(99, Math.max(60, score100 + 8)),
    malScore,
    demographics: [],
    genres: translateGenresToEs((media.genres || []).slice(0, 3)),
    platforms: mapExternalLinksToPlatforms(media.externalLinks),
    externalStreamingLinks: mapExternalStreamingLinks(media.externalLinks),
    shortSynopsisSafe: synopsis,
    trailerYoutubeId: spanishTrailer?.youtubeId || aniListTrailerId,
    coverUrl: media.coverImage?.extraLarge || media.coverImage?.large || undefined,
    mangaCoverUrl: mangaAdapt?.coverUrl,
    backdropUrl: media.bannerImage || media.coverImage?.extraLarge || media.coverImage?.large || undefined,
    relations,
    mangaBridge: {
      volumeLabel: mangaAdapt ? 'Obra original' : 'Ficha AniList',
      chapterLabel: status === 'RELEASING' ? 'En emisión' : 'Completa',
      format: mangaAdapt?.format === 'NOVEL' ? 'Novela ligera' : 'Manga',
      totalEpisodes: media.episodes ?? null,
      rows: [
        {
          season: status === 'RELEASING' ? 'Temporada en emisión' : 'Serie principal',
          episodes: media.episodes ? `Ep. 1 – ${media.episodes}` : 'En emisión',
          readFrom: mangaAdapt ? mangaAdapt.title : 'Consultar relación',
        },
      ],
    },
    fillerGuide: {
      canonPercentage: 100,
      fillerPercentage: 0,
      isFillerFree: true,
      skippableEpisodes: [],
    },
    isCurated: false,
  };
}

/**
 * Hidrata todas las series curadas con el estado REAL de AniList en una sola petición GraphQL
 * (cero fechas inventadas: si AniList devuelve FINISHED, nunca habrá contador).
 */
export async function hydrateCuratedWithAniList(
  curated: AnimeSeries[],
  signal?: AbortSignal
): Promise<AnimeSeries[]> {
  const cacheKey = 'hydrated_curated';
  const cachedMap = readCache<Record<number, RawAniListMedia>>(cacheKey);

  const applyMap = (map: Record<number, RawAniListMedia>) =>
    curated.map((item) => {
      const live = map[item.animeMalId];
      if (!live) return item;

      const realStatus: SeriesStatus = live.status || item.status;
      const relations = mapRelations(live);
      const mangaRel = relations.find((r) => r.relationType === 'ADAPTATION' && r.type === 'MANGA');
      const livePlatforms = mapExternalLinksToPlatforms(live.externalLinks);
      const liveExternalLinks = mapExternalStreamingLinks(live.externalLinks);

      return {
        ...item,
        aniListId: live.id,
        status: realStatus,
        format: live.format || item.format,
        popularity: live.popularity ?? item.popularity,
        trending: live.trending ?? item.trending,
        season: live.season ?? item.season,
        seasonYear: live.seasonYear ?? item.seasonYear,
        startDate: live.startDate ?? item.startDate,
        platforms: livePlatforms.length > 0 ? livePlatforms : item.platforms,
        externalStreamingLinks:
          liveExternalLinks.length > 0 ? liveExternalLinks : item.externalStreamingLinks,
        // Solo asignamos nextAiringEpisode si realmente está RELEASING y AniList nos da un timestamp real
        nextAiringEpisode:
          realStatus === 'RELEASING' && live.nextAiringEpisode
            ? {
                airingAt: live.nextAiringEpisode.airingAt,
                episode: live.nextAiringEpisode.episode,
              }
            : null,
        malScore: live.averageScore ? Number((live.averageScore / 10).toFixed(2)) : item.malScore,
        coverUrl: live.coverImage?.extraLarge || live.coverImage?.large || item.coverUrl,
        mangaCoverUrl: mangaRel?.coverUrl || item.mangaCoverUrl,
        backdropUrl: live.bannerImage || live.coverImage?.extraLarge || item.backdropUrl,
        trailerYoutubeId:
          item.trailerYoutubeId ||
          getVerifiedSpanishTrailerSync(item)?.youtubeId ||
          (live.trailer?.site === 'youtube' && live.trailer.id ? live.trailer.id : undefined),
        relations: relations.length > 0 ? relations : item.relations,
        mangaBridge: {
          ...item.mangaBridge,
          totalEpisodes: live.episodes ?? item.mangaBridge.totalEpisodes,
        },
      };
    });

  if (cachedMap) {
    return applyMap(cachedMap);
  }

  const malIds = curated.map((c) => c.animeMalId);
  const query = `
    query ($malIds: [Int]) {
      Page(page: 1, perPage: 30) {
        media(idMal_in: $malIds, type: ANIME) {
          ${MEDIA_WITH_RELATIONS_FRAGMENT}
        }
      }
    }
  `;

  try {
    const data = await queryAniList<{ Page: { media: RawAniListMedia[] } }>(
      query,
      { malIds },
      signal
    );
    const map: Record<number, RawAniListMedia> = {};
    for (const m of data.Page.media || []) {
      if (m.idMal) map[m.idMal] = m;
    }
    writeCache(cacheKey, map);
    return applyMap(map);
  } catch {
    const staleMap = readCache<Record<number, RawAniListMedia>>(cacheKey, true);
    return staleMap ? applyMap(staleMap) : curated;
  }
}

/**
 * Obtiene en vivo los animes REALES en emisión esta temporada (status: RELEASING).
 */
export async function fetchReleasingAnime(signal?: AbortSignal): Promise<AnimeSeries[]> {
  const cached = readCache<RawAniListMedia[]>('releasing_now');
  if (cached) return cached.map(mapAniListToSeries);

  const query = `
    query {
      Page(page: 1, perPage: 24) {
        media(type: ANIME, status: RELEASING, sort: POPULARITY_DESC, isAdult: false) {
          ${MEDIA_FRAGMENT}
        }
      }
    }
  `;

  try {
    const data = await queryAniList<{ Page: { media: RawAniListMedia[] } }>(query, {}, signal);
    const list = data.Page.media || [];
    writeCache('releasing_now', list);
    return list.map(mapAniListToSeries);
  } catch (err) {
    const stale = readCache<RawAniListMedia[]>('releasing_now', true);
    if (stale) return stale.map(mapAniListToSeries);
    throw err;
  }
}

/**
 * Obtiene próximos estrenos reales (status: NOT_YET_RELEASED).
 */
export async function fetchUpcomingAnime(signal?: AbortSignal): Promise<AnimeSeries[]> {
  const cached = readCache<RawAniListMedia[]>('upcoming_now');
  if (cached) return cached.map(mapAniListToSeries);

  const query = `
    query {
      Page(page: 1, perPage: 16) {
        media(type: ANIME, status: NOT_YET_RELEASED, sort: POPULARITY_DESC, isAdult: false) {
          ${MEDIA_FRAGMENT}
        }
      }
    }
  `;

  try {
    const data = await queryAniList<{ Page: { media: RawAniListMedia[] } }>(query, {}, signal);
    const list = data.Page.media || [];
    writeCache('upcoming_now', list);
    return list.map(mapAniListToSeries);
  } catch (err) {
    const stale = readCache<RawAniListMedia[]>('upcoming_now', true);
    if (stale) return stale.map(mapAniListToSeries);
    throw err;
  }
}

/**
 * Calendario semanal real de 7 días (Lunes a Domingo en la hora local del usuario).
 */
export async function fetchWeeklyAiringSchedule(signal?: AbortSignal): Promise<AiringScheduleEntry[]> {
  const cached = readCache<Array<{ id: number; airingAt: number; episode: number; media: RawAniListMedia }>>(
    'weekly_schedule'
  );

  const mapSchedule = (
    items: Array<{ id: number; airingAt: number; episode: number; media: RawAniListMedia }>
  ): AiringScheduleEntry[] =>
    items
      .filter((item) => item.media)
      .map((item) => ({
        id: item.id,
        airingAt: item.airingAt,
        episode: item.episode,
        series: mapAniListToSeries(item.media),
      }));

  if (cached) return mapSchedule(cached);

  // Calcular inicio y fin de los 7 días de la semana actual en hora local
  const now = new Date();
  const dayOfWeek = now.getDay(); // 0 = Dom, 1 = Lun
  const diffToMonday = dayOfWeek === 0 ? -6 : 1 - dayOfWeek;
  const mondayStart = new Date(now.getFullYear(), now.getMonth(), now.getDate() + diffToMonday, 0, 0, 0);
  const sundayEnd = new Date(mondayStart.getTime() + 7 * 24 * 60 * 60 * 1000 - 1000);

  const startSec = Math.floor(mondayStart.getTime() / 1000);
  const endSec = Math.floor(sundayEnd.getTime() / 1000);

  const query = `
    query ($start: Int, $end: Int) {
      Page(page: 1, perPage: 50) {
        airingSchedules(airingAt_greater: $start, airingAt_lesser: $end, sort: TIME) {
          id
          airingAt
          episode
          media {
            ${MEDIA_FRAGMENT}
          }
        }
      }
    }
  `;

  try {
    const data = await queryAniList<{
      Page: {
        airingSchedules: Array<{
          id: number;
          airingAt: number;
          episode: number;
          media: RawAniListMedia & { isAdult?: boolean };
        }>;
      };
    }>(query, { start: startSec, end: endSec }, signal);

    const clean = (data.Page.airingSchedules || []).filter(
      (s) => s.media && !s.media.genres?.includes('Hentai')
    );
    writeCache('weekly_schedule', clean);
    return mapSchedule(clean);
  } catch (err) {
    const stale = readCache<Array<{ id: number; airingAt: number; episode: number; media: RawAniListMedia }>>(
      'weekly_schedule',
      true
    );
    if (stale) return mapSchedule(stale);
    throw err;
  }
}

/**
 * Obtiene episodios reales que se emiten dentro de los próximos 60 minutos en AniList.
 */
export async function fetchImminentAiringSchedules(
  signal?: AbortSignal
): Promise<AiringScheduleEntry[]> {
  const nowSec = Math.floor(Date.now() / 1000);
  const startSec = nowSec - 30;
  const endSec = nowSec + 60 * 60;

  const query = `
    query ($start: Int, $end: Int) {
      Page(page: 1, perPage: 30) {
        airingSchedules(airingAt_greater: $start, airingAt_lesser: $end, sort: TIME) {
          id
          airingAt
          episode
          media {
            ${MEDIA_FRAGMENT}
          }
        }
      }
    }
  `;

  const data = await queryAniList<{
    Page: {
      airingSchedules: Array<{
        id: number;
        airingAt: number;
        episode: number;
        media: RawAniListMedia & { isAdult?: boolean };
      }>;
    };
  }>(query, { start: startSec, end: endSec }, signal);

  return (data.Page.airingSchedules || [])
    .filter((s) => s.media && !s.media.isAdult && !s.media.genres?.includes('Hentai'))
    .map((item) => ({
      id: item.id,
      airingAt: item.airingAt,
      episode: item.episode,
      series: mapAniListToSeries(item.media),
    }));
}

/**
 * Filtra en vivo desde AniList por tema/género o etiqueta del Mega-Menú.
 */
export async function fetchAnimeByTheme(theme: ThemeFilter, signal?: AbortSignal): Promise<AnimeSeries[]> {
  const cacheKey = `theme_${theme.id}`;
  const cached = readCache<RawAniListMedia[]>(cacheKey);
  if (cached) return cached.map(mapAniListToSeries);

  const query = `
    query ($genre: String, $tag: String) {
      Page(page: 1, perPage: 24) {
        media(
          type: ANIME
          genre: $genre
          tag: $tag
          sort: POPULARITY_DESC
          isAdult: false
        ) {
          ${MEDIA_FRAGMENT}
        }
      }
    }
  `;

  const data = await queryAniList<{ Page: { media: RawAniListMedia[] } }>(
    query,
    {
      genre: theme.anilistGenre ?? null,
      tag: theme.anilistTag ?? null,
    },
    signal
  );

  const list = data.Page.media || [];
  writeCache(cacheKey, list);
  return list.map(mapAniListToSeries);
}

/**
 * Directorio alfabético A-Z desde AniList.
 */
export async function fetchAnimeDirectoryAZ(letter: string, signal?: AbortSignal): Promise<AnimeSeries[]> {
  const query = `
    query ($search: String) {
      Page(page: 1, perPage: 30) {
        media(type: ANIME, search: $search, sort: TITLE_ROMAJI, isAdult: false) {
          ${MEDIA_FRAGMENT}
        }
      }
    }
  `;

  const data = await queryAniList<{ Page: { media: RawAniListMedia[] } }>(
    query,
    { search: letter === 'Todos' ? null : letter },
    signal
  );
  return (data.Page.media || []).map(mapAniListToSeries);
}

/**
 * Búsqueda instantánea en vivo en AniList GraphQL.
 */
export async function searchAnimeAniList(search: string, signal?: AbortSignal): Promise<AnimeSeries[]> {
  const trimmed = search.trim();
  if (trimmed.length < 2) return [];

  const expandedAliases = expandSearchTermsForApi(trimmed);
  const hasAlias = expandedAliases.length > 0;

  const query = `
    query ($search: String${hasAlias ? ', $alias: String' : ''}) {
      popular: Page(page: 1, perPage: 50) {
        media(type: ANIME, search: $search, sort: POPULARITY_DESC, isAdult: false) {
          ${MEDIA_FRAGMENT}
        }
      }
      exact: Page(page: 1, perPage: 35) {
        media(type: ANIME, search: $search, sort: SEARCH_MATCH, isAdult: false) {
          ${MEDIA_FRAGMENT}
        }
      }
      ${
        hasAlias
          ? `aliasMatch: Page(page: 1, perPage: 20) {
        media(type: ANIME, search: $alias, sort: POPULARITY_DESC, isAdult: false) {
          ${MEDIA_FRAGMENT}
        }
      }`
          : ''
      }
    }
  `;

  const variables: Record<string, unknown> = { search: trimmed };
  if (hasAlias) {
    variables.alias = expandedAliases[0];
  }

  const data = await queryAniList<{
    popular?: { media: RawAniListMedia[] };
    exact?: { media: RawAniListMedia[] };
    aliasMatch?: { media: RawAniListMedia[] };
  }>(query, variables, signal);

  const uniqueById = new Map<number, RawAniListMedia>();
  for (const group of [
    data.popular?.media || [],
    data.exact?.media || [],
    data.aliasMatch?.media || [],
  ]) {
    for (const item of group) {
      if (!uniqueById.has(item.id)) {
        uniqueById.set(item.id, item);
      }
    }
  }

  const mapped = Array.from(uniqueById.values()).map(mapAniListToSeries);
  return rankAndFilterSearchResults(mapped, trimmed);
}

function mapCharacters(media: RawAniListMedia): AnimeCharacterCredit[] {
  const edges = media.characters?.edges || [];
  return edges
    .filter((edge) => edge.node)
    .map((edge) => {
      const va = edge.voiceActors?.[0];
      return {
        id: edge.node!.id,
        name: edge.node!.name?.full || 'Personaje',
        role: edge.role || 'MAIN',
        imageUrl: edge.node!.image?.large || edge.node!.image?.medium || undefined,
        voiceActorName: va?.name?.full || undefined,
        voiceActorImageUrl: va?.image?.medium || undefined,
      };
    });
}

function mapTechnicalInfo(media: RawAniListMedia): AnimeTechnicalInfo {
  const studios = (media.studios?.nodes || [])
    .map((s) => s.name)
    .filter((name): name is string => Boolean(name));

  const staffEdges = media.staff?.edges || [];
  const creatorEdges = staffEdges.filter((edge) =>
    /original creator|original story|story & art|author/i.test(edge.role || '')
  );
  const fallbackDirectorEdges = staffEdges.filter((edge) =>
    /director/i.test(edge.role || '')
  );
  const chosenCreatorEdges =
    creatorEdges.length > 0 ? creatorEdges : fallbackDirectorEdges.slice(0, 1);
  const creators = Array.from(
    new Set(
      chosenCreatorEdges
        .map((e) => e.node?.name?.full)
        .filter((name): name is string => Boolean(name))
    )
  ).slice(0, 3);

  const popularRankObj =
    media.rankings?.find((r) => r.type === 'POPULAR' && r.allTime) ||
    media.rankings?.find((r) => r.type === 'POPULAR');

  const ratedRankObj =
    media.rankings?.find((r) => r.type === 'RATED' && r.allTime) ||
    media.rankings?.find((r) => r.type === 'RATED');

  return {
    studios,
    creators,
    format: media.format || undefined,
    source: media.source || undefined,
    countryOfOrigin: media.countryOfOrigin || undefined,
    nativeTitle: media.title?.native || undefined,
    romajiTitle: media.title?.romaji || undefined,
    isAdult: media.isAdult ?? false,
    durationMinutes: media.duration ?? undefined,
    seasonYear: media.seasonYear ?? undefined,
    startYear: media.startDate?.year ?? media.seasonYear ?? undefined,
    startMonth: media.startDate?.month ?? undefined,
    startDay: media.startDate?.day ?? undefined,
    endYear: media.endDate?.year ?? undefined,
    popularityRank: popularRankObj?.rank ?? undefined,
    ratedRank: ratedRankObj?.rank ?? undefined,
  };
}

function mapTags(media: RawAniListMedia): AnimeTagItem[] {
  return (media.tags || [])
    .filter((t): t is NonNullable<typeof t> & { name: string } => Boolean(t?.name))
    .slice(0, 12)
    .map((t) => ({
      name: translateTagToEs(t.name),
      rank: t.rank ?? undefined,
      isSpoiler: Boolean(t.isGeneralSpoiler || t.isMediaSpoiler),
    }));
}

function mapRecommendations(media: RawAniListMedia): AnimeRecommendationItem[] {
  const nodes = media.recommendations?.nodes || [];
  const seen = new Set<number>();
  const items: AnimeRecommendationItem[] = [];

  for (const node of nodes) {
    const rec = node.mediaRecommendation;
    if (!rec || seen.has(rec.id)) continue;
    seen.add(rec.id);
    items.push({
      id: rec.id,
      malId: rec.idMal ?? undefined,
      title: rec.title?.english || rec.title?.romaji || 'Serie recomendada',
      coverUrl: rec.coverImage?.extraLarge || rec.coverImage?.large || undefined,
      score: rec.averageScore ? Number((rec.averageScore / 10).toFixed(1)) : 7.8,
      format: translateFormatToEs(rec.format || 'TV'),
      status: rec.status || 'FINISHED',
      episodes: rec.episodes ?? null,
    });
    if (items.length >= 6) break;
  }

  return items;
}

/**
 * Carga relaciones completas, ficha técnica, reparto, recomendaciones y tráiler oficial al abrir la página del anime.
 */
export async function fetchFullSeriesDetails(
  series: AnimeSeries,
  signal?: AbortSignal
): Promise<{
  relations: AniListRelationItem[];
  mangaCoverUrl?: string;
  platforms: StreamingPlatform[];
  externalStreamingLinks: ExternalStreamingLink[];
  trailerYoutubeId?: string;
  trailerIsSpanish: boolean;
  trailerChannelName?: string;
  technicalInfo?: AnimeTechnicalInfo;
  characters: AnimeCharacterCredit[];
  tags: AnimeTagItem[];
  recommendations: AnimeRecommendationItem[];
  synopsisEs?: string;
  extendedSynopsisEs?: string;
}> {
  const idVar = series.aniListId ? { id: series.aniListId } : { idMal: series.animeMalId };
  const query = `
    query ($id: Int, $idMal: Int) {
      Media(id: $id, idMal: $idMal, type: ANIME) {
        ${MEDIA_WITH_RELATIONS_FRAGMENT}
      }
    }
  `;

  try {
    const data = await queryAniList<{ Media: RawAniListMedia }>(query, idVar, signal);
    const relations = mapRelations(data.Media);
    const mangaAdapt = relations.find((r) => r.relationType === 'ADAPTATION' && r.type === 'MANGA');
    const livePlatforms = mapExternalLinksToPlatforms(data.Media.externalLinks);
    const liveExternalLinks = mapExternalStreamingLinks(data.Media.externalLinks);
    const liveTrailerId =
      data.Media.trailer?.site === 'youtube' && data.Media.trailer.id
        ? data.Media.trailer.id
        : undefined;

    const fullCleanedDesc = cleanAniListDescription(data.Media.description);

    const [synopsisEs, extendedSynopsisEs, resolvedTrailer] = await Promise.all([
      !series.isCurated
        ? (() => {
            const sourceText = fullCleanedDesc || series.shortSynopsisSafe;
            return sourceText ? translateTextToSpanish(sourceText, signal) : Promise.resolve(undefined);
          })()
        : Promise.resolve(undefined),
      fullCleanedDesc
        ? translateTextToSpanish(fullCleanedDesc, signal)
        : Promise.resolve(undefined),
      resolveSpanishTrailer(series, liveTrailerId, signal),
    ]);

    return {
      relations,
      mangaCoverUrl: mangaAdapt?.coverUrl || series.mangaCoverUrl,
      platforms: livePlatforms.length > 0 ? livePlatforms : series.platforms || [],
      externalStreamingLinks:
        liveExternalLinks.length > 0 ? liveExternalLinks : series.externalStreamingLinks || [],
      trailerYoutubeId: resolvedTrailer.youtubeId || series.trailerYoutubeId || liveTrailerId,
      trailerIsSpanish: resolvedTrailer.isSpanishSource,
      trailerChannelName: resolvedTrailer.channelName,
      technicalInfo: mapTechnicalInfo(data.Media),
      characters: mapCharacters(data.Media),
      tags: mapTags(data.Media),
      recommendations: mapRecommendations(data.Media),
      synopsisEs,
      extendedSynopsisEs,
    };
  } catch {
    const fallbackTrailer = await resolveSpanishTrailer(series, series.trailerYoutubeId, signal);
    return {
      relations: series.relations || [],
      mangaCoverUrl: series.mangaCoverUrl,
      platforms: series.platforms || [],
      externalStreamingLinks: series.externalStreamingLinks || [],
      trailerYoutubeId: fallbackTrailer.youtubeId || series.trailerYoutubeId,
      trailerIsSpanish: fallbackTrailer.isSpanishSource,
      trailerChannelName: fallbackTrailer.channelName,
      characters: [],
      tags: [],
      recommendations: [],
    };
  }
}

/**
 * Obtiene una portada de manga específica en AniList por mangaMalId.
 */
export async function fetchMangaCoverByMalId(mangaMalId: number): Promise<string | undefined> {
  const cacheKey = `manga_cover_${mangaMalId}`;
  const cached = readCache<string>(cacheKey);
  if (cached) return cached;

  const query = `
    query ($idMal: Int) {
      Media(idMal: $idMal, type: MANGA) {
        coverImage {
          extraLarge
          large
        }
      }
    }
  `;

  try {
    const data = await queryAniList<{
      Media: { coverImage?: { extraLarge?: string; large?: string } };
    }>(query, { idMal: mangaMalId });
    const url = data.Media?.coverImage?.extraLarge || data.Media?.coverImage?.large;
    if (url) writeCache(cacheKey, url);
    return url;
  } catch {
    return undefined;
  }
}

/**
 * Carga una serie completa por aniListId o idMal para rutas compartibles (#/anime/:id).
 */
export async function fetchSeriesByIdOrMalId(
  numericId: number,
  signal?: AbortSignal
): Promise<AnimeSeries | null> {
  const queryById = `
    query ($id: Int) {
      Media(id: $id, type: ANIME) {
        ${MEDIA_WITH_RELATIONS_FRAGMENT}
      }
    }
  `;

  try {
    const data = await queryAniList<{ Media: RawAniListMedia }>(queryById, { id: numericId }, signal);
    if (data.Media) {
      const mapped = mapAniListToSeries(data.Media);
      mapped.shortSynopsisSafe = await translateTextToSpanish(mapped.shortSynopsisSafe, signal);
      return mapped;
    }
  } catch {
    // Si no coincide como AniList ID, intentamos como idMal
  }

  const queryByMal = `
    query ($idMal: Int) {
      Media(idMal: $idMal, type: ANIME) {
        ${MEDIA_WITH_RELATIONS_FRAGMENT}
      }
    }
  `;

  try {
    const data = await queryAniList<{ Media: RawAniListMedia }>(queryByMal, { idMal: numericId }, signal);
    if (!data.Media) return null;
    const mapped = mapAniListToSeries(data.Media);
    mapped.shortSynopsisSafe = await translateTextToSpanish(mapped.shortSynopsisSafe, signal);
    return mapped;
  } catch {
    return null;
  }
}

/**
 * Obtiene portadas verticales oficiales de AniList para una lista de IDs MAL (encuestas, rankings).
 */
export async function fetchCoversByMalIds(
  malIds: number[],
  signal?: AbortSignal
): Promise<Record<number, string>> {
  const uniqueIds = Array.from(new Set(malIds.filter((id) => Number.isFinite(id) && id > 0))).sort(
    (a, b) => a - b
  );
  if (uniqueIds.length === 0) return {};

  const cacheKey = `poll_covers_${uniqueIds.join('_')}`;
  const cached = readCache<Record<number, string>>(cacheKey);
  if (cached) return cached;

  const query = `
    query ($malIds: [Int]) {
      Page(page: 1, perPage: 30) {
        media(idMal_in: $malIds, type: ANIME) {
          idMal
          coverImage {
            extraLarge
            large
          }
        }
      }
    }
  `;

  try {
    const data = await queryAniList<{
      Page: {
        media: Array<{
          idMal?: number | null;
          coverImage?: { extraLarge?: string | null; large?: string | null };
        }>;
      };
    }>(query, { malIds: uniqueIds }, signal);

    const map: Record<number, string> = {};
    for (const item of data.Page.media || []) {
      const url = item.coverImage?.extraLarge || item.coverImage?.large;
      if (item.idMal && url) {
        map[item.idMal] = url;
      }
    }
    writeCache(cacheKey, map);
    return map;
  } catch {
    return {};
  }
}

export function getNextAnimeSeason(): {
  season: 'WINTER' | 'SPRING' | 'SUMMER' | 'FALL';
  seasonYear: number;
  labelEs: string;
} {
  const now = new Date();
  const month = now.getMonth() + 1;
  const year = now.getFullYear();
  if (month <= 3) return { season: 'SPRING', seasonYear: year, labelEs: `Primavera ${year}` };
  if (month <= 6) return { season: 'SUMMER', seasonYear: year, labelEs: `Verano ${year}` };
  if (month <= 9) return { season: 'FALL', seasonYear: year, labelEs: `Otoño ${year}` };
  return { season: 'WINTER', seasonYear: year + 1, labelEs: `Invierno ${year + 1}` };
}

/**
 * Tendencias explosivas ahora (TRENDING_DESC en AniList).
 */
export async function fetchTrendingExplodingAnime(signal?: AbortSignal): Promise<AnimeSeries[]> {
  const cached = readCache<RawAniListMedia[]>('trending_exploding');
  if (cached) return cached.map(mapAniListToSeries);

  const query = `
    query {
      Page(page: 1, perPage: 16) {
        media(type: ANIME, sort: TRENDING_DESC, isAdult: false) {
          ${MEDIA_FRAGMENT}
        }
      }
    }
  `;

  try {
    const data = await queryAniList<{ Page: { media: RawAniListMedia[] } }>(query, {}, signal);
    const list = data.Page.media || [];
    writeCache('trending_exploding', list);
    return list.map(mapAniListToSeries);
  } catch (err) {
    const stale = readCache<RawAniListMedia[]>('trending_exploding', true);
    if (stale) return stale.map(mapAniListToSeries);
    throw err;
  }
}

/**
 * Joyas ocultas: buena nota (>= 78/100) pero menor popularidad masiva.
 */
export async function fetchHiddenGemsAnime(signal?: AbortSignal): Promise<AnimeSeries[]> {
  const cached = readCache<RawAniListMedia[]>('hidden_gems');
  if (cached) return cached.map(mapAniListToSeries);

  const query = `
    query {
      Page(page: 1, perPage: 16) {
        media(
          type: ANIME
          averageScore_greater: 78
          popularity_lesser: 110000
          popularity_greater: 6000
          sort: SCORE_DESC
          isAdult: false
        ) {
          ${MEDIA_FRAGMENT}
        }
      }
    }
  `;

  try {
    const data = await queryAniList<{ Page: { media: RawAniListMedia[] } }>(query, {}, signal);
    const list = data.Page.media || [];
    writeCache('hidden_gems', list);
    return list.map(mapAniListToSeries);
  } catch (err) {
    const stale = readCache<RawAniListMedia[]>('hidden_gems', true);
    if (stale) return stale.map(mapAniListToSeries);
    throw err;
  }
}

/**
 * Próxima temporada con fecha de salida y cuenta regresiva.
 */
export async function fetchNextSeasonAnime(signal?: AbortSignal): Promise<AnimeSeries[]> {
  const { season, seasonYear } = getNextAnimeSeason();
  const cacheKey = `next_season_${season}_${seasonYear}`;
  const cached = readCache<RawAniListMedia[]>(cacheKey);
  if (cached) return cached.map(mapAniListToSeries);

  const query = `
    query ($season: MediaSeason, $seasonYear: Int) {
      Page(page: 1, perPage: 18) {
        media(
          type: ANIME
          season: $season
          seasonYear: $seasonYear
          sort: POPULARITY_DESC
          isAdult: false
        ) {
          ${MEDIA_FRAGMENT}
        }
      }
    }
  `;

  try {
    const data = await queryAniList<{ Page: { media: RawAniListMedia[] } }>(
      query,
      { season, seasonYear },
      signal
    );
    const list = data.Page.media || [];
    writeCache(cacheKey, list);
    return list.map(mapAniListToSeries);
  } catch (err) {
    const stale = readCache<RawAniListMedia[]>(cacheKey, true);
    if (stale) return stale.map(mapAniListToSeries);
    throw err;
  }
}

/**
 * Anuncios recientes: secuelas confirmadas, películas y nuevas adaptaciones.
 */
export async function fetchRecentAnnouncementsAnime(signal?: AbortSignal): Promise<AnimeSeries[]> {
  const cached = readCache<RawAniListMedia[]>('recent_announcements');
  if (cached) return cached.map(mapAniListToSeries);

  const query = `
    query {
      Page(page: 1, perPage: 16) {
        media(
          type: ANIME
          status: NOT_YET_RELEASED
          popularity_greater: 1500
          sort: ID_DESC
          isAdult: false
        ) {
          ${MEDIA_FRAGMENT}
        }
      }
    }
  `;

  try {
    const data = await queryAniList<{ Page: { media: RawAniListMedia[] } }>(query, {}, signal);
    const list = data.Page.media || [];
    writeCache('recent_announcements', list);
    return list.map(mapAniListToSeries);
  } catch (err) {
    const stale = readCache<RawAniListMedia[]>('recent_announcements', true);
    if (stale) return stale.map(mapAniListToSeries);
    throw err;
  }
}

/**
 * Importa la lista pública de anime de un usuario en AniList.
 */
export async function fetchAniListUserAnimeList(
  userName: string,
  signal?: AbortSignal
): Promise<PersonalTrackerItem[]> {
  const cleaned = userName.trim();
  if (!cleaned) {
    throw new Error('Escribe un nombre de usuario de AniList válido.');
  }

  const query = `
    query ($userName: String) {
      MediaListCollection(userName: $userName, type: ANIME) {
        lists {
          status
          entries {
            status
            score(format: POINT_10)
            progress
            updatedAt
            media {
              ${MEDIA_FRAGMENT}
            }
          }
        }
      }
    }
  `;

  interface RawListResponse {
    MediaListCollection: {
      lists: Array<{
        status?: string | null;
        entries: Array<{
          status?: string | null;
          score?: number | null;
          progress?: number | null;
          updatedAt?: number | null;
          media?: RawAniListMedia | null;
        }>;
      }>;
    } | null;
  }

  const data = await queryAniList<RawListResponse>(query, { userName: cleaned }, signal);
  const lists = data.MediaListCollection?.lists;
  if (!lists) {
    throw new Error(`No se encontró una lista pública de AniList para "${cleaned}".`);
  }

  const statusMap: Record<string, WatchStatus> = {
    CURRENT: 'watching',
    REPEATING: 'watching',
    PLANNING: 'plan',
    COMPLETED: 'completed',
    PAUSED: 'plan',
    DROPPED: 'dropped',
  };

  const imported: PersonalTrackerItem[] = [];
  const seenIds = new Set<number>();

  for (const list of lists) {
    for (const entry of list.entries || []) {
      if (!entry.media || seenIds.has(entry.media.id)) continue;
      seenIds.add(entry.media.id);
      const mappedSeries = mapAniListToSeries(entry.media);
      const status = statusMap[entry.status || list.status || 'CURRENT'] || 'watching';
      const totalEp = entry.media.episodes ?? mappedSeries.mangaBridge.totalEpisodes ?? null;
      imported.push({
        animeId: mappedSeries.aniListId || mappedSeries.animeMalId,
        aniListId: mappedSeries.aniListId,
        animeMalId: mappedSeries.animeMalId,
        title: mappedSeries.title,
        coverUrl: mappedSeries.coverUrl,
        genres: mappedSeries.genres,
        status,
        episodesWatched: Math.max(0, entry.progress || 0),
        totalEpisodes: totalEp,
        rating:
          entry.score && entry.score > 0
            ? Math.min(10, Math.max(1, Math.round(entry.score)))
            : null,
        updatedAt: entry.updatedAt
          ? new Date(entry.updatedAt * 1000).toISOString()
          : new Date().toISOString(),
      });
    }
  }

  return imported;
}


