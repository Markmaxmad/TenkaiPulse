export type SeriesStatus = 'RELEASING' | 'FINISHED' | 'NOT_YET_RELEASED';

export type NavFilterMode =
  | 'inicio'
  | 'buscar'
  | 'novedades'
  | 'popular'
  | 'en-emision'
  | 'calendario'
  | 'directorio-az'
  | 'guias-manga'
  | 'tema'
  | 'mi-lista'
  | 'mis-valoraciones';

export interface ThemeFilter {
  id: string;
  labelEs: string;
  anilistGenre?: string;
  anilistTag?: string;
}

export interface NextAiringInfo {
  airingAt: number; // Unix timestamp en segundos (real de AniList)
  episode: number;
}

export interface AniListRelationItem {
  id: number;
  malId?: number;
  title: string;
  relationType: 'PREQUEL' | 'SEQUEL' | 'ADAPTATION' | 'SIDE_STORY' | 'PARENT' | 'OTHER';
  format: string;
  status: SeriesStatus;
  coverUrl?: string;
  type: 'ANIME' | 'MANGA';
}

export interface SeasonMappingRow {
  season: string;
  episodes: string;
  chaptersAdapted?: string;
  readFrom: string;
  spoilerSafeSeason?: string;
  note?: string;
  spoilerSafeNote?: string;
}

export interface MangaBridge {
  volumeLabel: string;
  chapterLabel: string;
  format: 'Manga' | 'Novela ligera' | 'Manhwa';
  totalEpisodes: number | null;
  totalChapters?: string;
  adaptationStatus?: string;
  recommendedStart?: string;
  editorialNote?: string;
  rows: SeasonMappingRow[];
}

export interface FillerGuide {
  canonPercentage: number;
  fillerPercentage: number;
  isFillerFree: boolean;
  skippableEpisodes: string[];
}

export type StreamingPlatform =
  | 'Crunchyroll'
  | 'Netflix'
  | 'Prime Video'
  | 'Disney+'
  | 'Max'
  | 'HIDIVE'
  | 'Hulu';

export interface AnimeTechnicalInfo {
  studios: string[];
  format?: string;
  durationMinutes?: number;
  seasonYear?: number;
  startYear?: number;
  endYear?: number;
  popularityRank?: number;
}

export interface AnimeCharacterCredit {
  id: number;
  name: string;
  role: 'MAIN' | 'SUPPORTING' | 'BACKGROUND' | string;
  imageUrl?: string;
  voiceActorName?: string;
  voiceActorImageUrl?: string;
}

export interface AnimeSeries {
  id: string;
  aniListId?: number;
  animeMalId: number;
  mangaMalId?: number;
  title: string;
  altTitle?: string;
  searchKeywords?: string[];
  status: SeriesStatus;
  nextAiringEpisode?: NextAiringInfo | null;
  hypeScore: number;
  malScore: number;
  demographics: ('Shōnen' | 'Seinen' | 'Deportes' | 'Fantasía Oscura')[];
  genres: string[];
  platforms?: StreamingPlatform[];
  shortSynopsisSafe: string;
  shortSynopsisSpoiler?: string;
  trailerYoutubeId?: string;
  trailerStartSec?: number;
  coverUrl?: string;
  mangaCoverUrl?: string;
  backdropUrl?: string;
  relations?: AniListRelationItem[];
  mangaBridge: MangaBridge;
  fillerGuide: FillerGuide;
  isCurated: boolean;
}

export interface AiringScheduleEntry {
  id: number;
  airingAt: number; // Unix seconds
  episode: number;
  series: AnimeSeries;
}

export interface AnimeNewsItem {
  id: string;
  title: string;
  link: string;
  pubDate: string;
  source: string;
  thumbnail?: string;
  excerpt: string;
}

export interface WatchlistEntry {
  id: string;
  user_id: string;
  anime_id: number;
  anime_title: string;
  cover_url: string | null;
  genres: string[];
  added_at: string;
}

export interface RatingEntry {
  id: string;
  user_id: string;
  anime_id: number;
  anime_title: string;
  cover_url: string | null;
  genres: string[];
  score: number;
  updated_at: string;
}

export interface ContributionPayload {
  animeId: number;
  animeTitle: string;
  contributionType: 'manga_bridge' | 'filler_guide' | 'other';
  suggestedVolume?: string;
  suggestedChapter?: string;
  notes: string;
}
