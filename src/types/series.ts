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
  | 'votaciones'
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

export interface ExternalStreamingLink {
  platform?: StreamingPlatform;
  site: string;
  url: string;
  color?: string;
}

export type WatchStatus = 'watching' | 'plan' | 'completed' | 'dropped';

export interface PersonalTrackerItem {
  animeId: number;
  aniListId?: number;
  animeMalId: number;
  title: string;
  coverUrl?: string;
  genres: string[];
  status: WatchStatus;
  episodesWatched: number;
  totalEpisodes: number | null;
  rating: number | null;
  reviewHeadline?: string;
  reviewBody?: string;
  updatedAt: string;
}

export interface EpisodeReminder {
  key: string;
  animeId: number;
  title: string;
  episode: number;
  airingAt: number;
  coverUrl?: string;
  notify1h: boolean;
  notifyAtRelease: boolean;
  notified1h?: boolean;
  notifiedRelease?: boolean;
}

export interface AnimeTechnicalInfo {
  studios: string[];
  creators?: string[];
  format?: string;
  source?: string;
  countryOfOrigin?: string;
  nativeTitle?: string;
  romajiTitle?: string;
  isAdult?: boolean;
  durationMinutes?: number;
  seasonYear?: number;
  startYear?: number;
  startMonth?: number;
  startDay?: number;
  endYear?: number;
  popularityRank?: number;
  ratedRank?: number;
}

export interface AnimeTagItem {
  name: string;
  rank?: number;
  isSpoiler?: boolean;
}

export interface AnimeRecommendationItem {
  id: number;
  malId?: number;
  title: string;
  coverUrl?: string;
  score: number;
  format: string;
  status: SeriesStatus;
  episodes?: number | null;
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
  format?: string;
  popularity?: number;
  trending?: number;
  season?: 'WINTER' | 'SPRING' | 'SUMMER' | 'FALL' | string;
  seasonYear?: number;
  startDate?: { year?: number | null; month?: number | null; day?: number | null };
  nextAiringEpisode?: NextAiringInfo | null;
  hypeScore: number;
  malScore: number;
  demographics: ('Shōnen' | 'Seinen' | 'Deportes' | 'Fantasía Oscura')[];
  genres: string[];
  platforms?: StreamingPlatform[];
  externalStreamingLinks?: ExternalStreamingLink[];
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

export interface AnimeReviewEntry {
  id: string;
  user_id: string;
  author_name: string;
  anime_id: number;
  anime_title: string;
  rating: number;
  headline: string;
  body: string;
  contains_spoilers: boolean;
  created_at: string;
}

export interface ReviewPayload {
  animeId: number;
  animeTitle: string;
  rating: number;
  headline: string;
  body: string;
  containsSpoilers: boolean;
}

export interface ContributionPayload {
  animeId: number;
  animeTitle: string;
  contributionType: 'manga_bridge' | 'filler_guide' | 'other';
  suggestedVolume?: string;
  suggestedChapter?: string;
  notes: string;
}

export interface PollOption {
  id: string;
  label: string;
  subtitle?: string;
  animeMalId: number;
  seriesId?: string;
}

export interface CommunityPoll {
  id: string;
  title: string;
  category: 'Shōnen' | 'Personajes' | 'Animación' | 'Antagonistas' | 'Deportes' | 'Seinen' | 'Música';
  description: string;
  featuredOnHome?: boolean;
  options: PollOption[];
}

export interface PollOptionTally {
  optionId: string;
  votes: number;
  percentage: number;
}

export interface PollVoteSummary {
  pollId: string;
  totalVotes: number;
  userVoteOptionId: string | null;
  tallies: Record<string, PollOptionTally>;
}

