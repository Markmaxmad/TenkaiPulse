import { FormEvent, useEffect, useMemo, useState } from 'react';
import { User } from '@supabase/supabase-js';
import {
  ArrowRight,
  Bell,
  BellRing,
  BookOpen,
  CalendarPlus,
  Check,
  CheckCircle2,
  Compass,
  ExternalLink,
  Eye,
  EyeOff,
  Film,
  GitBranch,
  Info,
  Layers,
  Loader2,
  MessageSquarePlus,
  Minus,
  PencilLine,
  Play,
  Plus,
  Share2,
  Sparkles,
  Star,
  Trash2,
  TrendingUp,
  Tv,
  Users,
  Vote,
} from 'lucide-react';
import { findRelevantPollForSeries } from '../data/pollsCatalog';
import { getTenkaiVaultUrl } from '../data/seriesCatalog';
import {
  CRUNCHYROLL_CATEGORIES,
  fetchFullSeriesDetails,
  translateFormatToEs,
  translateGenresToEs,
  translateSourceToEs,
} from '../services/anilistApi';
import { fetchMangaCoverWithFallback } from '../services/imageLoader';
import { WATCH_STATUS_META } from '../services/personalTracking';
import { getVerifiedSpanishTrailerSync } from '../services/spanishTrailers';
import { looksSpanish, translateTextToSpanish } from '../services/translateEs';
import {
  deleteAnimeReview,
  fetchAnimeReviews,
  getSeriesNumericKey,
  submitAnimeReview,
  submitCommunityContribution,
} from '../services/supabaseClient';
import {
  AniListRelationItem,
  AnimeCharacterCredit,
  AnimeRecommendationItem,
  AnimeReviewEntry,
  AnimeSeries,
  AnimeTagItem,
  AnimeTechnicalInfo,
  EpisodeReminder,
  ExternalStreamingLink,
  NavFilterMode,
  PersonalTrackerItem,
  PollVoteSummary,
  StreamingPlatform,
  ThemeFilter,
  WatchStatus,
} from '../types/series';
import { buildGoogleCalendarUrl, downloadEpisodeIcs } from '../utils/calendarAndShare';
import { getCountdownFromAiringAt } from '../utils/countdown';
import { CoverImage } from './CoverImage';
import { PlatformBadges } from './PlatformBadges';
import { PollCard } from './PollCard';

type CoverMode = 'anime' | 'manga';

interface AnimeDetailPageProps {
  series: AnimeSeries;
  allPool: AnimeSeries[];
  nowMs: number;
  spoilerFreeMode: boolean;
  user: User | null;
  isInWatchlist: boolean;
  userRating: number | null;
  trackerEntry: PersonalTrackerItem | null;
  reminders: EpisodeReminder[];
  onToggleWatchlist: (series: AnimeSeries) => Promise<void>;
  onSaveRating: (series: AnimeSeries, score: number) => Promise<void>;
  onDeleteRating: (series: AnimeSeries) => Promise<void>;
  onUpdateWatchStatus: (series: AnimeSeries, status: WatchStatus) => void;
  onIncrementEpisode: (series: AnimeSeries, delta?: number) => void;
  onSaveLocalReview: (
    series: AnimeSeries,
    score: number,
    headline: string,
    body: string
  ) => void;
  onToggleReminder: (params: {
    series: AnimeSeries;
    episode: number;
    airingAt: number;
  }) => void;
  onShareAnimeCard: (series: AnimeSeries) => void;
  onRequireAuth: (message: string) => void;
  onSelectRelatedAnime: (relation: AniListRelationItem) => void;
  onSelectRecommendation: (rec: AnimeRecommendationItem) => void;
  onSelectCategory: (theme: ThemeFilter) => void;
  onSelectNavMode: (mode: NavFilterMode) => void;
  extraCoversByMalId: Record<number, string>;
  pollSummaries: Record<string, PollVoteSummary>;
  votingPollId: string | null;
  votingOptionId: string | null;
  pollError: string | null;
  onVotePoll: (pollId: string, optionId: string) => void;
}

const RELATION_LABEL_ES: Record<AniListRelationItem['relationType'], string> = {
  PREQUEL: 'Precuela',
  SEQUEL: 'Secuela',
  ADAPTATION: 'Obra Original',
  SIDE_STORY: 'Historia Paralela',
  PARENT: 'Serie Principal',
  OTHER: 'Relacionado',
};

const FORMAT_HEADER_ES: Record<string, string> = {
  TV: 'Serie de anime',
  MOVIE: 'Película de anime',
  OVA: 'OVA de anime',
  ONA: 'ONA de anime',
  SPECIAL: 'Especial de anime',
  TV_SHORT: 'Corto de anime',
};

const FORMAT_TECH_ES: Record<string, string> = {
  TV: 'Serie TV',
  MOVIE: 'Película',
  OVA: 'OVA',
  ONA: 'ONA',
  SPECIAL: 'Especial',
  TV_SHORT: 'Corto TV',
};

const ROLE_LABEL_ES: Record<string, string> = {
  MAIN: 'Principal',
  SUPPORTING: 'Secundario',
  BACKGROUND: 'Reparto',
};

function sanitizeYoutubeId(id?: string): string | null {
  if (!id) return null;
  const trimmed = id.trim();
  return /^[A-Za-z0-9_-]{6,20}$/.test(trimmed) ? trimmed : null;
}

const MONTHS_ES = [
  'enero',
  'febrero',
  'marzo',
  'abril',
  'mayo',
  'junio',
  'julio',
  'agosto',
  'septiembre',
  'octubre',
  'noviembre',
  'diciembre',
];

const COUNTRY_ES_MAP: Record<string, { country: string; language: string }> = {
  JP: { country: 'Japón', language: 'Japonés' },
  KR: { country: 'Corea del Sur', language: 'Coreano' },
  CN: { country: 'China', language: 'Chino' },
  TW: { country: 'Taiwán', language: 'Chino' },
};

function formatSpanishDate(info?: AnimeTechnicalInfo, isUpcoming?: boolean): string {
  if (!info?.startYear) {
    return isUpcoming ? 'Por confirmar' : 'Estreno registrado en AniList';
  }
  if (info.startDay && info.startMonth && MONTHS_ES[info.startMonth - 1]) {
    return `${info.startDay} de ${MONTHS_ES[info.startMonth - 1]} de ${info.startYear}`;
  }
  if (info.startMonth && MONTHS_ES[info.startMonth - 1]) {
    const monthName = MONTHS_ES[info.startMonth - 1];
    return `${monthName.charAt(0).toUpperCase()}${monthName.slice(1)} de ${info.startYear}`;
  }
  return `${info.startYear}`;
}

export function AnimeDetailPage({
  series,
  allPool,
  nowMs,
  spoilerFreeMode,
  user,
  isInWatchlist,
  userRating,
  trackerEntry,
  reminders,
  onToggleWatchlist,
  onSaveRating,
  onDeleteRating,
  onUpdateWatchStatus,
  onIncrementEpisode,
  onSaveLocalReview,
  onToggleReminder,
  onShareAnimeCard,
  onRequireAuth,
  onSelectRelatedAnime,
  onSelectRecommendation,
  onSelectCategory,
  onSelectNavMode,
  extraCoversByMalId,
  pollSummaries,
  votingPollId,
  votingOptionId,
  pollError,
  onVotePoll,
}: AnimeDetailPageProps) {
  const [coverMode, setCoverMode] = useState<CoverMode>('anime');
  const [mangaCoverUrl, setMangaCoverUrl] = useState<string | undefined>(series.mangaCoverUrl);
  const [relations, setRelations] = useState<AniListRelationItem[]>(series.relations || []);
  const [platforms, setPlatforms] = useState<StreamingPlatform[]>(series.platforms || []);
  const [externalStreamingLinks, setExternalStreamingLinks] = useState<ExternalStreamingLink[]>(
    series.externalStreamingLinks || []
  );
  const [hideFillerEpisodes, setHideFillerEpisodes] = useState(false);
  const [trailerYoutubeId, setTrailerYoutubeId] = useState<string | undefined>(
    () => getVerifiedSpanishTrailerSync(series)?.youtubeId || series.trailerYoutubeId
  );
  const [trailerIsSpanish, setTrailerIsSpanish] = useState<boolean>(() =>
    Boolean(getVerifiedSpanishTrailerSync(series))
  );
  const [trailerChannelName, setTrailerChannelName] = useState<string | undefined>(
    () => getVerifiedSpanishTrailerSync(series)?.channelName
  );
  const [trailerPlaying, setTrailerPlaying] = useState(false);
  const [trailerThumbFailed, setTrailerThumbFailed] = useState(false);
  const [technicalInfo, setTechnicalInfo] = useState<AnimeTechnicalInfo | undefined>(undefined);
  const [characters, setCharacters] = useState<AnimeCharacterCredit[]>([]);
  const [showAllCharacters, setShowAllCharacters] = useState(false);
  const [tags, setTags] = useState<AnimeTagItem[]>([]);
  const [recommendations, setRecommendations] = useState<AnimeRecommendationItem[]>([]);
  const [extendedSynopsis, setExtendedSynopsis] = useState<string | null>(null);
  const [translatedSynopsis, setTranslatedSynopsis] = useState<string | null>(null);
  const [translatingSynopsis, setTranslatingSynopsis] = useState(false);
  const [loadingDetails, setLoadingDetails] = useState(false);

  // Estado interactivo estilo IMDb (calificación + watchlist)
  const [ratingOpen, setRatingOpen] = useState(false);
  const [hoverRating, setHoverRating] = useState<number>(0);
  const [savingWatchlist, setSavingWatchlist] = useState(false);
  const [savingRating, setSavingRating] = useState(false);
  const [imdbError, setImdbError] = useState<string | null>(null);

  // Estado reseñas de la comunidad (Supabase radar_reviews)
  const [reviews, setReviews] = useState<AnimeReviewEntry[]>([]);
  const [loadingReviews, setLoadingReviews] = useState(false);
  const [reviewFormOpen, setReviewFormOpen] = useState(false);
  const [reviewScore, setReviewScore] = useState<number>(userRating ?? 9);
  const [reviewHeadline, setReviewHeadline] = useState('');
  const [reviewBody, setReviewBody] = useState('');
  const [reviewHasSpoiler, setReviewHasSpoiler] = useState(false);
  const [submittingReview, setSubmittingReview] = useState(false);
  const [reviewError, setReviewError] = useState<string | null>(null);
  const [reviewSuccess, setReviewSuccess] = useState<string | null>(null);
  const [revealedSpoilerReviewIds, setRevealedSpoilerReviewIds] = useState<Record<string, boolean>>(
    {}
  );

  // Estado formulario de aportes comunitarios
  const [contributionOpen, setContributionOpen] = useState(false);
  const [contributionType, setContributionType] = useState<
    'manga_bridge' | 'filler_guide' | 'other'
  >('manga_bridge');
  const [suggestedVolume, setSuggestedVolume] = useState('');
  const [suggestedChapter, setSuggestedChapter] = useState('');
  const [contributionNotes, setContributionNotes] = useState('');
  const [submittingContribution, setSubmittingContribution] = useState(false);
  const [contributionFeedback, setContributionFeedback] = useState<string | null>(null);
  const [contributionError, setContributionError] = useState<string | null>(null);

  const isReleasing = series.status === 'RELEASING';
  const isUpcoming = series.status === 'NOT_YET_RELEASED';

  const countdown =
    isReleasing && series.nextAiringEpisode?.airingAt
      ? getCountdownFromAiringAt(series.nextAiringEpisode.airingAt, nowMs)
      : null;

  useEffect(() => {
    const syncSpanish = getVerifiedSpanishTrailerSync(series);
    setCoverMode('anime');
    setMangaCoverUrl(series.mangaCoverUrl);
    setRelations(series.relations || []);
    setPlatforms(series.platforms || []);
    setExternalStreamingLinks(series.externalStreamingLinks || []);
    setTrailerYoutubeId(syncSpanish?.youtubeId || series.trailerYoutubeId);
    setTrailerIsSpanish(Boolean(syncSpanish));
    setTrailerChannelName(syncSpanish?.channelName);
    setTrailerPlaying(false);
    setTrailerThumbFailed(false);
    setTechnicalInfo(undefined);
    setCharacters([]);
    setShowAllCharacters(false);
    setTags([]);
    setRecommendations([]);
    setExtendedSynopsis(null);
    setTranslatedSynopsis(null);
    setTranslatingSynopsis(false);
    setRatingOpen(false);
    setHoverRating(0);
    setImdbError(null);
    setReviewFormOpen(false);
    setReviewScore(userRating ?? 9);
    setReviewHeadline('');
    setReviewBody('');
    setReviewHasSpoiler(false);
    setReviewError(null);
    setReviewSuccess(null);
    setRevealedSpoilerReviewIds({});
    setContributionOpen(false);
    setContributionFeedback(null);
    setContributionError(null);
  }, [
    series.id,
    series.mangaCoverUrl,
    series.relations,
    series.platforms,
    series.externalStreamingLinks,
    series.trailerYoutubeId,
    userRating,
  ]);

  useEffect(() => {
    const controller = new AbortController();
    setLoadingDetails(true);
    setLoadingReviews(true);

    const numericId = getSeriesNumericKey(series);

    Promise.all([
      fetchFullSeriesDetails(series, controller.signal),
      !series.mangaCoverUrl && series.mangaMalId
        ? fetchMangaCoverWithFallback(series.mangaMalId)
        : Promise.resolve(series.mangaCoverUrl),
      fetchAnimeReviews(numericId).catch(() => [] as AnimeReviewEntry[]),
    ]).then(([details, fallbackMangaCover, loadedReviews]) => {
      if (!controller.signal.aborted) {
        if (details.relations.length > 0) setRelations(details.relations);
        if (details.platforms.length > 0) setPlatforms(details.platforms);
        if (details.externalStreamingLinks.length > 0) {
          setExternalStreamingLinks(details.externalStreamingLinks);
        }
        if (details.trailerYoutubeId) setTrailerYoutubeId(details.trailerYoutubeId);
        setTrailerIsSpanish(details.trailerIsSpanish);
        setTrailerChannelName(details.trailerChannelName);
        if (details.technicalInfo) setTechnicalInfo(details.technicalInfo);
        if (details.characters.length > 0) setCharacters(details.characters);
        if (details.tags.length > 0) setTags(details.tags);
        if (details.recommendations.length > 0) setRecommendations(details.recommendations);
        if (details.synopsisEs) setTranslatedSynopsis(details.synopsisEs);
        if (details.extendedSynopsisEs) setExtendedSynopsis(details.extendedSynopsisEs);
        const resolvedMangaCover = details.mangaCoverUrl || fallbackMangaCover;
        if (resolvedMangaCover) setMangaCoverUrl(resolvedMangaCover);
        setReviews(loadedReviews);
        setLoadingDetails(false);
        setLoadingReviews(false);
      }
    });

    return () => controller.abort();
  }, [series]);

  const validTrailerId = sanitizeYoutubeId(trailerYoutubeId);
  const activePosterUrl =
    coverMode === 'manga' ? mangaCoverUrl || series.coverUrl : series.coverUrl;
  const bannerImg = series.backdropUrl || series.coverUrl;

  const trailerPreviewImg =
    validTrailerId && !trailerThumbFailed
      ? `https://i.ytimg.com/vi/${validTrailerId}/hqdefault.jpg`
      : bannerImg;

  const chronologicalRelations = useMemo(() => {
    const priority: Record<AniListRelationItem['relationType'], number> = {
      PREQUEL: 1,
      PARENT: 2,
      SEQUEL: 3,
      SIDE_STORY: 4,
      ADAPTATION: 5,
      OTHER: 6,
    };
    return relations
      .filter(
        (r) =>
          r.type === 'ANIME' &&
          (r.relationType === 'PREQUEL' ||
            r.relationType === 'SEQUEL' ||
            r.relationType === 'PARENT' ||
            r.relationType === 'SIDE_STORY')
      )
      .sort((a, b) => (priority[a.relationType] || 9) - (priority[b.relationType] || 9));
  }, [relations]);

  const confirmedSequel = useMemo(
    () =>
      relations.find(
        (r) => r.type === 'ANIME' && r.relationType === 'SEQUEL' && r.status === 'NOT_YET_RELEASED'
      ) || null,
    [relations]
  );

  const mangaAdaptation = relations.find(
    (r) => r.relationType === 'ADAPTATION' && r.type === 'MANGA'
  );

  const rawSynopsis =
    spoilerFreeMode || !series.shortSynopsisSpoiler
      ? series.shortSynopsisSafe
      : series.shortSynopsisSpoiler;

  useEffect(() => {
    if (!rawSynopsis || looksSpanish(rawSynopsis)) {
      return;
    }
    const controller = new AbortController();
    setTranslatingSynopsis(true);
    translateTextToSpanish(rawSynopsis, controller.signal)
      .then((es) => {
        if (!controller.signal.aborted) {
          if (es) setTranslatedSynopsis(es);
          setTranslatingSynopsis(false);
        }
      })
      .catch(() => {
        if (!controller.signal.aborted) setTranslatingSynopsis(false);
      });
    return () => controller.abort();
  }, [rawSynopsis]);

  const synopsis =
    translatedSynopsis ||
    (looksSpanish(rawSynopsis)
      ? rawSynopsis
      : translatingSynopsis
      ? 'Traduciendo sinopsis al español...'
      : rawSynopsis);

  const statusLabel = isReleasing
    ? 'EN EMISIÓN'
    : isUpcoming
    ? 'PRÓXIMO ESTRENO'
    : 'FINALIZADO';

  // Línea de metadatos estilo IMDb: Serie de anime • Años de emisión • Clasificación • Duración por ep.
  const formatHeaderLabel = technicalInfo?.format
    ? FORMAT_HEADER_ES[technicalInfo.format] || 'Serie de anime'
    : 'Serie de anime';

  const yearsLabel = (() => {
    const start = technicalInfo?.startYear || technicalInfo?.seasonYear;
    const end = technicalInfo?.endYear;
    if (!start) return isReleasing ? 'En emisión' : isUpcoming ? 'Próximo estreno' : 'Estreno confirmado';
    if (isReleasing) return `${start}–`;
    if (end && end !== start) return `${start}–${end}`;
    return `${start}`;
  })();

  const classificationLabel = series.demographics[0] || 'TV-14';
  const durationLabel = technicalInfo?.durationMinutes
    ? `${technicalInfo.durationMinutes} min / ep.`
    : '24 min / ep.';

  const popularityRank =
    technicalInfo?.popularityRank ?? Math.max(1, 100 - Math.round(series.hypeScore));

  // Etiquetas de la fila inferior izquierda (siempre en español)
  const heroPills = Array.from(
    new Set([
      'Japonés',
      technicalInfo?.format === 'MOVIE' ? 'Película' : 'Anime',
      ...translateGenresToEs(series.demographics),
      ...translateGenresToEs(series.genres),
    ])
  );

  // Resumen de temporadas y episodios debajo de TRANSMISIÓN
  const seasonsCount = series.isCurated
    ? Math.max(1, series.mangaBridge.rows.length)
    : Math.max(
        1,
        1 +
          chronologicalRelations.filter(
            (r) => r.relationType === 'PREQUEL' || r.relationType === 'SEQUEL'
          ).length
      );
  const seasonsSummary = `${seasonsCount} ${seasonsCount === 1 ? 'temporada' : 'temporadas'}${
    series.mangaBridge.totalEpisodes
      ? ` · ${series.mangaBridge.totalEpisodes} episodios`
      : isReleasing
      ? ' · Episodios en emisión'
      : ''
  }`;

  const handleWatchlistClick = async () => {
    setImdbError(null);
    setSavingWatchlist(true);
    try {
      await onToggleWatchlist(series);
    } catch (err) {
      setImdbError(
        err instanceof Error
          ? err.message
          : 'No se pudo actualizar Tu lista de seguimiento.'
      );
    } finally {
      setSavingWatchlist(false);
    }
  };

  const handleSelectStar = async (score: number) => {
    setImdbError(null);
    setSavingRating(true);
    try {
      await onSaveRating(series, score);
      setRatingOpen(false);
    } catch (err) {
      setImdbError(
        err instanceof Error ? err.message : 'No se pudo guardar tu valoración.'
      );
    } finally {
      setSavingRating(false);
    }
  };

  const handleClearRating = async () => {
    setImdbError(null);
    setSavingRating(true);
    try {
      await onDeleteRating(series);
      setRatingOpen(false);
    } catch (err) {
      setImdbError(
        err instanceof Error ? err.message : 'No se pudo quitar tu valoración.'
      );
    } finally {
      setSavingRating(false);
    }
  };

  const handleOpenContribution = () => {
    if (!user) {
      onRequireAuth('Inicia sesión para enviar correcciones o aportes a Tenkai Radar.');
      return;
    }
    setContributionFeedback(null);
    setContributionError(null);
    setContributionOpen((prev) => !prev);
  };

  const handleSubmitContribution = async (e: FormEvent) => {
    e.preventDefault();
    if (!user) {
      onRequireAuth('Inicia sesión para enviar tu aporte.');
      return;
    }

    setContributionError(null);
    setContributionFeedback(null);
    setSubmittingContribution(true);

    try {
      await submitCommunityContribution(user, {
        animeId: getSeriesNumericKey(series),
        animeTitle: series.title,
        contributionType,
        suggestedVolume,
        suggestedChapter,
        notes: contributionNotes,
      });
      setContributionFeedback(
        '¡Gracias! Tu aporte quedó registrado en Tenkai Radar para revisión.'
      );
      setSuggestedVolume('');
      setSuggestedChapter('');
      setContributionNotes('');
      setContributionOpen(false);
    } catch (err) {
      setContributionError(
        err instanceof Error ? err.message : 'No se pudo enviar el aporte. Inténtalo de nuevo.'
      );
    } finally {
      setSubmittingContribution(false);
    }
  };

  const trailerSearchUrl = `https://www.youtube.com/results?search_query=${encodeURIComponent(
    `${series.title} trailer oficial español Crunchyroll Netflix`
  )}`;

  return (
    <article className="relative min-h-screen bg-[#08080A] pb-16 pt-[60px]">
      {/* Resplandor ambiental sutil en cabecera sin saturar el texto */}
      {bannerImg && (
        <div aria-hidden="true" className="pointer-events-none absolute inset-x-0 top-[60px] h-[360px] overflow-hidden">
          <img
            src={bannerImg}
            alt=""
            referrerPolicy="no-referrer"
            className="h-full w-full object-cover object-center opacity-[0.12] blur-2xl scale-110"
          />
          <div className="absolute inset-0 bg-gradient-to-b from-[#08080A]/40 via-[#08080A]/80 to-[#08080A]" />
        </div>
      )}

      <div className="relative z-10 mx-auto max-w-6xl px-4 pt-4 pb-4">
        {/* Fila 1: Título + Metadatos + Calificaciones en una sola franja delgada */}
        <header className="flex flex-col gap-2.5 pb-3 md:flex-row md:items-end md:justify-between">
          <div className="min-w-0">
            <h1 className="font-display text-2xl md:text-3xl font-bold leading-tight tracking-tight text-white [text-wrap:balance]">
              {series.title}
            </h1>

            <div className="mt-1 flex flex-wrap items-center gap-x-2 gap-y-0.5 text-xs text-zinc-400 tabular-nums">
              <span>{formatHeaderLabel}</span>
              <span aria-hidden="true" className="text-zinc-600">•</span>
              <span>{yearsLabel}</span>
              <span aria-hidden="true" className="text-zinc-600">•</span>
              <span>{classificationLabel}</span>
              <span aria-hidden="true" className="text-zinc-600">•</span>
              <span>{durationLabel}</span>
            </div>
          </div>

          {/* Derecha: Calificación, Tu Valoración y Popularidad compactos */}
          <div className="flex flex-wrap items-center gap-4 sm:gap-6 shrink-0">
            <div className="flex flex-col items-start sm:items-center">
              <span className="text-[10px] font-bold uppercase tracking-wider text-zinc-400">
                CALIFICACIÓN
              </span>
              <div className="mt-0.5 flex h-8 items-center gap-1">
                <Star className="h-4 w-4 fill-amber-400 text-amber-400 shrink-0" />
                <span className="font-mono text-sm sm:text-base font-bold text-white tabular-nums">
                  {series.malScore.toFixed(1)}
                </span>
                <span className="text-[11px] text-zinc-400">/ 10</span>
              </div>
            </div>

            <div className="flex flex-col items-start sm:items-center">
              <span className="text-[10px] font-bold uppercase tracking-wider text-zinc-400">
                TU VALORACIÓN
              </span>
              <button
                type="button"
                onClick={() => setRatingOpen((prev) => !prev)}
                className={`mt-0.5 inline-flex h-8 items-center gap-1 rounded-md px-2.5 text-xs font-bold transition-colors whitespace-nowrap shrink-0 ${
                  userRating !== null
                    ? 'border border-[#9333EA] bg-[#9333EA]/20 text-[#E9D5FF] hover:bg-[#9333EA]/30'
                    : 'bg-[#7C3AED] text-white hover:bg-[#9333EA]'
                }`}
              >
                <Star
                  className={`h-3.5 w-3.5 shrink-0 ${
                    userRating !== null ? 'fill-[#A855F7] text-[#A855F7]' : ''
                  }`}
                />
                <span>
                  {userRating !== null ? `${userRating} / 10` : '☆ Calificar'}
                </span>
              </button>
            </div>

            <div className="flex flex-col items-start sm:items-center">
              <span className="text-[10px] font-bold uppercase tracking-wider text-zinc-400">
                POPULARIDAD
              </span>
              <div className="mt-0.5 flex h-8 items-center gap-1">
                <TrendingUp className="h-4 w-4 text-emerald-400 shrink-0" />
                <span className="font-mono text-sm sm:text-base font-bold text-white tabular-nums">
                  #{popularityRank}
                </span>
              </div>
            </div>
          </div>
        </header>

        {/* Mensajes de error IMDb o Selector de 1 a 10 estrellas */}
        {imdbError && (
          <p className="mb-3 rounded-lg border border-rose-500/40 bg-rose-500/10 px-3.5 py-2 text-xs text-rose-200">
            {imdbError}
          </p>
        )}

        {ratingOpen && (
          <div className="mb-3 rounded-xl border border-[#27272A] bg-[#141519] p-3.5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <p className="text-xs font-semibold text-white">
                Valora <span className="text-[#C084FC]">{series.title}</span> (1 a 10 estrellas)
              </p>
              <span className="font-mono text-xs font-bold text-amber-400 tabular-nums">
                {hoverRating > 0
                  ? `${hoverRating} / 10`
                  : userRating !== null
                  ? `Actual: ${userRating} / 10`
                  : 'Elige una nota'}
              </span>
            </div>

            <div
              className="mt-2.5 flex flex-wrap items-center gap-1.5"
              onMouseLeave={() => setHoverRating(0)}
            >
              {[1, 2, 3, 4, 5, 6, 7, 8, 9, 10].map((num) => {
                const active = num <= (hoverRating || userRating || 0);
                return (
                  <button
                    key={num}
                    type="button"
                    disabled={savingRating}
                    onMouseEnter={() => setHoverRating(num)}
                    onClick={() => handleSelectStar(num)}
                    aria-label={`Calificar con ${num} de 10 estrellas`}
                    className={`flex h-9 w-9 items-center justify-center rounded-lg border font-mono text-xs font-bold transition-colors ${
                      active
                        ? 'border-[#9333EA] bg-[#7C3AED] text-white'
                        : 'border-[#27272A] bg-[#08080A] text-zinc-400 hover:border-[#9333EA] hover:text-white'
                    }`}
                  >
                    {num}
                  </button>
                );
              })}
            </div>

            <div className="mt-2.5 flex flex-wrap items-center justify-between gap-3 text-xs">
              {userRating !== null ? (
                <button
                  type="button"
                  disabled={savingRating}
                  onClick={handleClearRating}
                  className="text-rose-300 hover:text-rose-200"
                >
                  Quitar valoración
                </button>
              ) : (
                <span className="text-zinc-400">
                  {user
                    ? 'Tu calificación activa recomendaciones personalizadas en el inicio.'
                    : 'Se guarda automáticamente en este dispositivo y personaliza tus recomendaciones.'}
                </span>
              )}
            </div>
          </div>
        )}

        {/* Fila 2: Portada + botones debajo y Tráiler alineados a la misma altura y ancho que la ficha de personajes */}
        <section
          aria-label="Póster y tráiler oficial"
          className="relative z-10 flex flex-col gap-3.5 md:flex-row md:items-stretch md:gap-4 md:h-[385px] lg:h-[430px]"
        >
          {/* Columna Izquierda: Portada agrandada + botones Portada Anime / Tomo Manga justo debajo */}
          <div className="mx-auto flex w-[225px] sm:w-[245px] md:mx-0 md:h-full md:w-[255px] lg:w-[272px] shrink-0 flex-col gap-2">
            <div className="relative h-[320px] sm:h-[345px] md:h-auto md:flex-1 md:min-h-0 w-full overflow-hidden rounded-xl border border-white/10 bg-[#141519] shadow-lg shadow-black/70">
              <CoverImage
                src={activePosterUrl}
                alt={`${series.title} (${coverMode === 'anime' ? 'Anime' : 'Manga'})`}
                title={series.title}
                formatLabel={coverMode === 'anime' ? 'Anime' : series.mangaBridge.format}
                eager
                className="h-full w-full"
              />

              {/* Botón + en esquina superior izquierda */}
              <button
                type="button"
                disabled={savingWatchlist}
                onClick={handleWatchlistClick}
                title={
                  isInWatchlist
                    ? 'En tu Lista de Seguimiento (clic para quitar)'
                    : 'Añadir a Mi Lista de Seguimiento'
                }
                aria-label={
                  isInWatchlist
                    ? 'Quitar de Mi Lista de Seguimiento'
                    : 'Añadir a Mi Lista de Seguimiento'
                }
                className={`absolute left-2 top-2 z-20 flex h-10 w-10 items-center justify-center rounded-lg border shadow-lg transition-colors disabled:opacity-60 ${
                  isInWatchlist
                    ? 'border-[#C084FC] bg-[#9333EA] text-white hover:bg-[#7C3AED]'
                    : 'border-white/25 bg-black/75 text-white backdrop-blur-sm hover:border-[#9333EA] hover:bg-[#7C3AED]'
                }`}
              >
                {savingWatchlist ? (
                  <Loader2 className="h-4 w-4 animate-spin" />
                ) : isInWatchlist ? (
                  <Check className="h-4 w-4" />
                ) : (
                  <Plus className="h-4 w-4" />
                )}
              </button>
            </div>

            <div
              role="group"
              aria-label="Alternar portada entre Anime y Tomo del Manga"
              className="grid w-full shrink-0 grid-cols-2 gap-1 rounded-xl border border-[#27272A] bg-[#141519] p-1"
            >
              <button
                type="button"
                onClick={() => setCoverMode('anime')}
                className={`inline-flex min-h-[36px] items-center justify-center gap-1 rounded-lg px-1.5 py-1 text-[11px] font-semibold transition-colors whitespace-nowrap ${
                  coverMode === 'anime'
                    ? 'bg-[#7C3AED] text-white shadow-sm'
                    : 'text-zinc-400 hover:bg-[#23252B]/60 hover:text-white'
                }`}
              >
                <Tv className="h-3.5 w-3.5 shrink-0" />
                <span>Portada Anime</span>
              </button>
              <button
                type="button"
                onClick={() => setCoverMode('manga')}
                disabled={loadingDetails && !mangaCoverUrl}
                className={`inline-flex min-h-[36px] items-center justify-center gap-1 rounded-lg px-1.5 py-1 text-[11px] font-semibold transition-colors whitespace-nowrap disabled:opacity-50 ${
                  coverMode === 'manga'
                    ? 'bg-[#9333EA] text-white shadow-sm'
                    : 'text-zinc-400 hover:bg-[#23252B]/60 hover:text-white'
                }`}
              >
                <Layers className="h-3.5 w-3.5 shrink-0" />
                <span>{loadingDetails && !mangaCoverUrl ? 'Cargando...' : 'Tomo Manga'}</span>
              </button>
            </div>
          </div>

          {/* Columna Derecha (Tráiler): agrandado y alineado a la altura total de Portada + botones */}
          <div className="relative h-[240px] sm:h-[310px] md:h-full flex-1 min-w-0 overflow-hidden rounded-xl border border-[#27272A] bg-[#141519] shadow-lg shadow-black/70">
            {trailerPlaying && validTrailerId ? (
              <iframe
                src={`https://www.youtube-nocookie.com/embed/${validTrailerId}?autoplay=1&rel=0&hl=es&cc_lang_pref=es&cc_load_policy=1`}
                title={`Tráiler oficial en español de ${series.title}`}
                allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                allowFullScreen
                className="h-full w-full border-0"
              />
            ) : (
              <>
                {trailerPreviewImg ? (
                  <img
                    src={trailerPreviewImg}
                    alt={`Vista previa del tráiler de ${series.title}`}
                    referrerPolicy="no-referrer"
                    onError={() => {
                      if (!trailerThumbFailed) setTrailerThumbFailed(true);
                    }}
                    className="h-full w-full object-cover object-center transition-transform duration-500 ease-[cubic-bezier(0.16,1,0.3,1)]"
                  />
                ) : (
                  <div className="h-full w-full bg-gradient-to-br from-[#1b122b] via-[#141519] to-[#08080A]" />
                )}

                <div
                  aria-hidden="true"
                  className="pointer-events-none absolute inset-0 bg-gradient-to-t from-black/80 via-black/30 to-black/20"
                />

                <div className="absolute inset-0 flex flex-col items-center justify-center gap-2.5 p-4 text-center">
                  {validTrailerId && trailerIsSpanish ? (
                    <button
                      type="button"
                      onClick={() => setTrailerPlaying(true)}
                      className="group inline-flex min-h-[48px] cursor-pointer items-center gap-2.5 rounded-full border border-white/25 bg-black/75 pl-2.5 pr-5 py-2 text-xs sm:text-sm font-bold text-white backdrop-blur-md shadow-xl transition-all duration-200 ease-[cubic-bezier(0.16,1,0.3,1)] hover:scale-[1.04] hover:border-[#C084FC] hover:bg-[#7C3AED] hover:shadow-[0_0_28px_rgba(124,58,237,0.45)] active:scale-[0.97] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#C084FC] focus-visible:ring-offset-2 focus-visible:ring-offset-black"
                    >
                      <span className="flex h-8 w-8 items-center justify-center rounded-full bg-[#7C3AED] text-white transition-all duration-200 group-hover:scale-110 group-hover:bg-white group-hover:text-[#7C3AED]">
                        <Play className="h-3.5 w-3.5 fill-current translate-x-[1px]" />
                      </span>
                      <span>Reproducir tráiler</span>
                    </button>
                  ) : (
                    <>
                      <a
                        href={trailerSearchUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="group inline-flex min-h-[46px] items-center gap-2.5 rounded-full border border-white/25 bg-black/80 pl-2.5 pr-4 py-2 text-xs sm:text-sm font-bold text-white backdrop-blur-md shadow-xl transition-all duration-200 ease-[cubic-bezier(0.16,1,0.3,1)] hover:scale-[1.03] hover:border-[#C084FC] hover:bg-[#7C3AED] hover:shadow-[0_0_24px_rgba(124,58,237,0.4)] active:scale-[0.98] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#C084FC]"
                      >
                        <span className="flex h-7 w-7 items-center justify-center rounded-full bg-[#7C3AED] text-white transition-colors group-hover:bg-white group-hover:text-[#7C3AED]">
                          <Play className="h-3.5 w-3.5 fill-current translate-x-[1px]" />
                        </span>
                        <span>Buscar tráiler en español</span>
                        <ExternalLink className="h-3.5 w-3.5 opacity-80" />
                      </a>

                      {validTrailerId && (
                        <button
                          type="button"
                          onClick={() => setTrailerPlaying(true)}
                          className="inline-flex items-center gap-1.5 rounded-full border border-white/15 bg-black/70 px-3 py-1 text-[11px] font-medium text-zinc-300 backdrop-blur-md transition-colors hover:border-white/40 hover:text-white"
                        >
                          <span>
                            Ver avance original{trailerChannelName ? ` (${trailerChannelName})` : ''}
                          </span>
                        </button>
                      )}
                    </>
                  )}
                </div>

                {validTrailerId && trailerIsSpanish && (
                  <>
                    {trailerChannelName && (
                      <span className="pointer-events-none absolute left-2.5 top-2.5 z-10 inline-flex items-center rounded-md border border-white/15 bg-black/75 px-2 py-0.5 text-[10px] font-semibold text-zinc-200 backdrop-blur-md">
                        {trailerChannelName}
                      </span>
                    )}
                    <a
                      href={trailerSearchUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="absolute bottom-2.5 right-2.5 z-10 inline-flex items-center gap-1 rounded-full border border-white/15 bg-black/75 px-2.5 py-1 text-[11px] font-medium text-zinc-200 backdrop-blur-md transition-colors hover:border-[#9333EA] hover:text-white"
                    >
                      <span>Más tráilers en español</span>
                      <ExternalLink className="h-3 w-3 opacity-80" />
                    </a>
                  </>
                )}
              </>
            )}
          </div>
        </section>

        {/* Fila 3: Géneros y Transmisión por encima de cualquier sombra */}
        <section
          aria-label="Géneros y transmisión oficial"
          className="relative z-20 mt-4 flex flex-col gap-2 border-b border-white/[0.08] bg-[#08080A]/90 pt-1 pb-3.5 lg:flex-row lg:items-center lg:justify-between lg:gap-4"
        >
          <div className="flex min-w-0 items-start gap-2 lg:flex-1 lg:items-center">
            <span className="flex h-6 w-[76px] shrink-0 items-center text-[9px] sm:text-[10px] font-bold uppercase tracking-wider text-zinc-400 whitespace-nowrap lg:w-auto">
              GÉNEROS
            </span>
            <div className="flex min-w-0 flex-wrap items-center gap-1 sm:gap-1.5 lg:flex-nowrap lg:overflow-x-auto lg:scrollbar-none">
              {heroPills.map((tag) => (
                <span
                  key={tag}
                  className="inline-flex h-6 shrink-0 items-center rounded-full border border-white/15 bg-[#141519] px-2 text-[10px] sm:text-[11px] font-medium leading-none text-zinc-200 whitespace-nowrap"
                >
                  {tag}
                </span>
              ))}
            </div>
          </div>

          <PlatformBadges
            platforms={platforms}
            externalLinks={externalStreamingLinks}
            loading={loadingDetails}
            titleLabel="TRANSMISIÓN"
            seasonsSummary={seasonsSummary}
            variant="inline"
          />
        </section>

        {/* Barra de Seguimiento Personal, Recordatorio de Episodio y Compartir */}
        {(() => {
          const totalEp = trackerEntry?.totalEpisodes ?? series.mangaBridge.totalEpisodes ?? null;
          const watched = trackerEntry?.episodesWatched ?? 0;
          const remaining = totalEp ? Math.max(0, totalEp - watched) : null;
          const progressPct = totalEp && totalEp > 0 ? Math.min(100, Math.round((watched / totalEp) * 100)) : 0;
          const nextEp = series.nextAiringEpisode;
          const reminderKey = nextEp
            ? `${series.aniListId || series.animeMalId}-ep${nextEp.episode}`
            : null;
          const hasReminder = reminderKey
            ? reminders.some((r) => r.key === reminderKey)
            : false;

          return (
            <section
              aria-label="Seguimiento personal y recordatorios"
              className="relative z-20 mt-4 flex flex-col gap-3 rounded-xl border border-[#27272A] bg-[#141519] p-3.5 sm:flex-row sm:items-center sm:justify-between"
            >
              <div className="flex flex-wrap items-center gap-2.5 min-w-0">
                <label className="sr-only" htmlFor="detail-watch-status">
                  Estado de seguimiento
                </label>
                <select
                  id="detail-watch-status"
                  value={trackerEntry?.status || ''}
                  onChange={(e) => {
                    const val = e.target.value as WatchStatus | '';
                    if (val) onUpdateWatchStatus(series, val);
                  }}
                  className="h-9 rounded-lg border border-zinc-700 bg-[#08080A] px-2.5 text-xs font-semibold text-white focus:border-[#9333EA] focus:outline-none"
                >
                  <option value="">+ Estado de seguimiento...</option>
                  {(Object.keys(WATCH_STATUS_META) as WatchStatus[]).map((st) => (
                    <option key={st} value={st}>
                      {WATCH_STATUS_META[st].label}
                    </option>
                  ))}
                </select>

                <div className="flex items-center gap-1.5 rounded-lg border border-zinc-800 bg-[#08080A] px-2 py-1">
                  <button
                    type="button"
                    onClick={() => onIncrementEpisode(series, -1)}
                    disabled={watched <= 0}
                    aria-label="Restar un episodio visto"
                    className="flex h-7 w-7 items-center justify-center rounded bg-[#141519] text-zinc-300 hover:text-white disabled:opacity-35"
                  >
                    <Minus className="h-3.5 w-3.5" />
                  </button>
                  <span className="px-1.5 font-mono text-xs font-bold text-white tabular-nums">
                    Ep. {watched}
                    {totalEp ? ` / ${totalEp}` : ''}
                  </span>
                  <button
                    type="button"
                    onClick={() => onIncrementEpisode(series, 1)}
                    disabled={Boolean(totalEp && watched >= totalEp)}
                    className="inline-flex h-7 items-center gap-1 rounded bg-[#7C3AED] px-2.5 text-[11px] font-semibold text-white transition-colors hover:bg-[#9333EA] disabled:opacity-40"
                  >
                    <Plus className="h-3 w-3" />
                    <span>Siguiente ep.</span>
                  </button>
                </div>

                {totalEp !== null && (
                  <div className="flex items-center gap-2 text-[11px] text-zinc-400 tabular-nums">
                    <div className="h-1.5 w-20 overflow-hidden rounded-full bg-zinc-800">
                      <div
                        className="h-full bg-[#9333EA] transition-all"
                        style={{ width: `${progressPct}%` }}
                      />
                    </div>
                    <span>
                      {remaining === 0 ? 'Al día' : `Faltan ${remaining}`}
                    </span>
                  </div>
                )}
              </div>

              <div className="flex flex-wrap items-center gap-2 shrink-0">
                {nextEp?.airingAt && (
                  <>
                    <button
                      type="button"
                      onClick={() =>
                        onToggleReminder({
                          series,
                          episode: nextEp.episode,
                          airingAt: nextEp.airingAt,
                        })
                      }
                      className={`inline-flex h-9 items-center gap-1.5 rounded-lg border px-3 text-xs font-semibold transition-colors whitespace-nowrap ${
                        hasReminder
                          ? 'border-[#9333EA] bg-[#7C3AED]/20 text-[#E9D5FF]'
                          : 'border-[#27272A] bg-[#08080A] text-zinc-200 hover:border-[#9333EA] hover:text-white'
                      }`}
                    >
                      {hasReminder ? (
                        <BellRing className="h-3.5 w-3.5 text-[#C084FC]" />
                      ) : (
                        <Bell className="h-3.5 w-3.5" />
                      )}
                      <span>{hasReminder ? 'Aviso activo' : 'Avisarme'}</span>
                    </button>

                    <button
                      type="button"
                      onClick={() =>
                        downloadEpisodeIcs({
                          title: series.title,
                          episode: nextEp.episode,
                          airingAt: nextEp.airingAt,
                          durationMinutes: technicalInfo?.durationMinutes,
                          detailUrl: window.location.href,
                        })
                      }
                      className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-[#27272A] bg-[#08080A] px-2.5 text-xs font-semibold text-zinc-200 transition-colors hover:border-[#9333EA] hover:text-white whitespace-nowrap"
                    >
                      <CalendarPlus className="h-3.5 w-3.5 text-emerald-400" />
                      <span>Añadir al calendario (.ics)</span>
                    </button>

                    <a
                      href={buildGoogleCalendarUrl({
                        title: series.title,
                        episode: nextEp.episode,
                        airingAt: nextEp.airingAt,
                        durationMinutes: technicalInfo?.durationMinutes,
                      })}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex h-9 items-center gap-1 rounded-lg border border-[#27272A] bg-[#08080A] px-2.5 text-xs font-semibold text-zinc-300 transition-colors hover:border-[#9333EA] hover:text-white whitespace-nowrap"
                    >
                      <span>Google Cal</span>
                      <ExternalLink className="h-3 w-3 opacity-75" />
                    </a>
                  </>
                )}

                <button
                  type="button"
                  onClick={() => onShareAnimeCard(series)}
                  className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-[#27272A] bg-[#08080A] px-3 text-xs font-semibold text-zinc-200 transition-colors hover:border-[#9333EA] hover:text-white whitespace-nowrap"
                >
                  <Share2 className="h-3.5 w-3.5 text-[#C084FC]" />
                  <span>Compartir ficha</span>
                </button>
              </div>
            </section>
          );
        })()}

        {/* Alerta de Secuela Confirmada */}
        {confirmedSequel && (
          <div className="relative z-20 mt-3 flex flex-wrap items-center justify-between gap-3 rounded-xl border border-emerald-500/40 bg-emerald-500/10 px-4 py-3">
            <div className="flex items-center gap-2.5 text-xs sm:text-sm">
              <BellRing className="h-4 w-4 text-emerald-400 shrink-0" />
              <span className="font-semibold text-emerald-200">
                ¡Secuela confirmada!:
              </span>
              <span className="text-white font-medium">{confirmedSequel.title}</span>
            </div>
            <button
              type="button"
              onClick={() => onSelectRelatedAnime(confirmedSequel)}
              className="rounded-lg bg-emerald-500/20 px-3 py-1.5 text-xs font-semibold text-emerald-200 border border-emerald-500/40 hover:bg-emerald-500/30"
            >
              Ver secuela →
            </button>
          </div>
        )}

        {/* Cuerpo estilo IMDb debajo del Hero Compacto: 68% Columna Principal + 32% Barra Lateral */}
        <div className="relative z-20 mt-6 grid grid-cols-1 gap-8 lg:grid-cols-[minmax(0,1fr)_330px] lg:items-start">
          {/* COLUMNA PRINCIPAL (IZQUIERDA ~68%) */}
          <div className="min-w-0 space-y-10">
            {/* 1. Sinopsis y Creadores */}
            <section
              aria-labelledby="section-synopsis-credits"
              className="rounded-xl border border-[#27272A] bg-[#141519] p-5 sm:p-6 space-y-4"
            >
              <div className="flex flex-wrap items-center gap-2.5 text-xs sm:text-sm font-semibold">
                <span
                  className={
                    isReleasing
                      ? 'text-emerald-400'
                      : isUpcoming
                      ? 'text-amber-300'
                      : 'text-zinc-300'
                  }
                >
                  {statusLabel}
                </span>

                {countdown && (
                  <>
                    <span className="text-zinc-600" aria-hidden="true">•</span>
                    <span className="font-mono text-emerald-300 tabular-nums">
                      Ep. {series.nextAiringEpisode?.episode} en {countdown.medium} ({countdown.localFullDateLabel})
                    </span>
                  </>
                )}

                {series.altTitle && series.altTitle !== series.title && (
                  <>
                    <span className="text-zinc-600" aria-hidden="true">•</span>
                    <span className="font-normal text-zinc-400">{series.altTitle}</span>
                  </>
                )}
              </div>

              <p id="section-synopsis-credits" className="text-sm sm:text-[15px] leading-relaxed text-zinc-200">
                {synopsis}
              </p>

              {/* Línea de créditos clave con borde superior sutil */}
              <div className="grid grid-cols-1 gap-3 border-t border-zinc-800 pt-4 text-xs sm:grid-cols-3 sm:gap-4">
                <div>
                  <span className="block text-[11px] font-medium text-zinc-400">
                    Creador original / Dirección
                  </span>
                  <span className="mt-0.5 block font-semibold text-white">
                    {technicalInfo?.creators?.length
                      ? technicalInfo.creators.join(', ')
                      : loadingDetails
                      ? 'Sincronizando...'
                      : 'Según obra original'}
                  </span>
                </div>

                <div>
                  <span className="block text-[11px] font-medium text-zinc-400">
                    Estudio de animación
                  </span>
                  <span className="mt-0.5 block font-semibold text-white">
                    {technicalInfo?.studios?.length
                      ? technicalInfo.studios.join(', ')
                      : loadingDetails
                      ? 'Sincronizando...'
                      : 'Por confirmar'}
                  </span>
                </div>

                <div>
                  <span className="block text-[11px] font-medium text-zinc-400">
                    Temporadas / Episodios
                  </span>
                  <span className="mt-0.5 block font-mono font-semibold text-zinc-200 tabular-nums">
                    {seasonsSummary}
                  </span>
                </div>
              </div>
            </section>

            {/* 2. Episodios y Puente al Manga (Estilo "Episodes" de IMDb) */}
            <section aria-labelledby="section-manga-bridge" className="space-y-4">
              <div className="flex flex-wrap items-end justify-between gap-3">
                <div>
                  <div className="flex items-center gap-2.5">
                    <h2
                      id="section-manga-bridge"
                      className="font-display text-xl sm:text-2xl font-bold text-white"
                    >
                      Episodios y Puente al Manga
                    </h2>
                    <span className="font-mono text-xs font-semibold text-zinc-400 tabular-nums">
                      {series.mangaBridge.totalEpisodes
                        ? `${series.mangaBridge.totalEpisodes} ep.`
                        : 'En curso'}
                    </span>
                  </div>
                  <p className="mt-1 text-xs sm:text-sm text-zinc-400">
                    Mapeo exacto entre el anime y la obra original para continuar leyendo sin saltos.
                  </p>
                </div>
                <span className="font-mono text-xs font-medium text-zinc-400">
                  Fuente:{' '}
                  <span className="text-zinc-200">
                    {series.isCurated
                      ? series.mangaBridge.format
                      : mangaAdaptation
                      ? translateFormatToEs(mangaAdaptation.format)
                      : 'Manga'}
                  </span>
                </span>
              </div>

              {/* Tarjeta destacada estilo IMDb: Episodio reciente / mejor valorado + Puente exacto */}
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <div className="rounded-xl border border-[#27272A] bg-[#141519] p-4 flex items-center justify-between gap-3">
                  <div className="min-w-0">
                    <p className="text-[11px] font-semibold uppercase tracking-wider text-zinc-400">
                      {countdown ? 'Próximo episodio en emisión' : 'Valoración promedio de episodios'}
                    </p>
                    <p className="mt-1 font-display text-sm sm:text-base font-bold text-white truncate">
                      {countdown
                        ? `Episodio ${series.nextAiringEpisode?.episode} · ${countdown.compact}`
                        : series.mangaBridge.totalEpisodes
                        ? `Ep. 1 – ${series.mangaBridge.totalEpisodes} disponibles`
                        : 'Emisión semanal activa'}
                    </p>
                    <p className="mt-0.5 text-xs text-zinc-400">
                      {countdown
                        ? countdown.localFullDateLabel
                        : `${
                            isReleasing ? 'En emisión' : isUpcoming ? 'Próximo estreno' : 'Finalizado'
                          } · ${series.fillerGuide.canonPercentage}% canon`}
                    </p>
                  </div>
                  <div className="shrink-0 rounded-lg border border-zinc-800 bg-[#08080A] px-3 py-2 text-center">
                    <span className="inline-flex items-center gap-1 font-mono text-sm font-bold text-amber-400 tabular-nums">
                      <Star className="h-3.5 w-3.5 fill-amber-400 text-amber-400" />
                      {series.malScore.toFixed(1)}
                    </span>
                    <span className="block text-[10px] text-zinc-500">IMDb / AL</span>
                  </div>
                </div>

                <div className="rounded-xl border border-[#9333EA]/40 bg-[#15121E] p-4 flex items-center justify-between gap-3">
                  <div className="min-w-0">
                    <p className="text-[11px] font-semibold uppercase tracking-wider text-[#C084FC]">
                      Puente exacto al manga
                    </p>
                    <p className="mt-1 font-display text-sm sm:text-base font-bold text-white truncate">
                      {series.isCurated
                        ? `Continúa en: ${series.mangaBridge.volumeLabel} • ${series.mangaBridge.chapterLabel}`
                        : mangaAdaptation
                        ? mangaAdaptation.title
                        : 'Obra original'}
                    </p>
                    <p className="mt-0.5 font-mono text-xs text-zinc-400 truncate tabular-nums">
                      {series.isCurated
                        ? series.mangaBridge.adaptationStatus ||
                          series.mangaBridge.totalChapters ||
                          series.mangaBridge.format
                        : mangaAdaptation
                        ? translateFormatToEs(mangaAdaptation.format)
                        : 'Sin vínculo curado'}
                    </p>
                  </div>
                  <BookOpen className="h-5 w-5 shrink-0 text-[#C084FC]" />
                </div>
              </div>

              {/* Desglose por temporada / arco */}
              {series.isCurated ? (
                <div className="overflow-hidden rounded-xl border border-white/[0.08] bg-[#121216]">
                  <div className="hidden md:grid md:grid-cols-[minmax(0,1.65fr)_120px_135px_minmax(0,1.35fr)] gap-4 border-b border-white/[0.08] bg-[#0D0D11] px-5 py-3 text-[11px] font-semibold uppercase tracking-wider text-zinc-500">
                    <span>Temporada / Arco</span>
                    <span>Episodios</span>
                    <span>Adaptado</span>
                    <span className="text-right">Continuar en</span>
                  </div>

                  <div className="divide-y divide-white/[0.06]">
                    {series.mangaBridge.rows.map((row, idx) => {
                      const seasonTitle =
                        spoilerFreeMode && row.spoilerSafeSeason
                          ? row.spoilerSafeSeason
                          : row.season;
                      const rowNote =
                        spoilerFreeMode && row.spoilerSafeNote ? row.spoilerSafeNote : row.note;
                      const isLatestRow = idx === series.mangaBridge.rows.length - 1;

                      return (
                        <div
                          key={`${row.season}-${idx}`}
                          className={`px-4 py-4 sm:px-5 transition-colors hover:bg-white/[0.02] ${
                            isLatestRow ? 'bg-[#9333EA]/[0.04]' : ''
                          }`}
                        >
                          <div className="grid grid-cols-1 gap-2.5 md:grid-cols-[minmax(0,1.65fr)_120px_135px_minmax(0,1.35fr)] md:items-center md:gap-4">
                            <div className="flex items-start gap-3 min-w-0">
                              <span className="mt-0.5 font-mono text-xs font-semibold text-zinc-500 tabular-nums shrink-0">
                                {String(idx + 1).padStart(2, '0')}
                              </span>
                              <div className="min-w-0 flex-1">
                                <p className="font-display text-sm sm:text-[15px] font-semibold text-white">
                                  {seasonTitle}
                                </p>
                                {rowNote && (
                                  <p className="mt-1 text-xs text-zinc-400 leading-relaxed">
                                    {rowNote}
                                  </p>
                                )}
                              </div>
                            </div>

                            <div className="flex items-center justify-between pl-7 md:block md:pl-0">
                              <span className="text-[11px] text-zinc-500 md:hidden">Episodios</span>
                              <span className="font-mono text-xs sm:text-sm text-zinc-300 tabular-nums">
                                {row.episodes}
                              </span>
                            </div>

                            <div className="flex items-center justify-between pl-7 md:block md:pl-0">
                              <span className="text-[11px] text-zinc-500 md:hidden">
                                Capítulos adaptados
                              </span>
                              <span className="font-mono text-xs sm:text-sm text-zinc-300 tabular-nums">
                                {row.chaptersAdapted || '—'}
                              </span>
                            </div>

                            <div className="flex items-center justify-between pl-7 md:justify-end md:pl-0">
                              <span className="text-[11px] text-zinc-500 md:hidden">Continuar en</span>
                              <span className="inline-flex items-center gap-1.5 font-mono text-xs sm:text-sm font-semibold text-[#C084FC] tabular-nums md:text-right">
                                <ArrowRight className="h-3.5 w-3.5 shrink-0 opacity-80" />
                                <span>{row.readFrom}</span>
                              </span>
                            </div>
                          </div>
                        </div>
                      );
                    })}
                  </div>

                  {(series.mangaBridge.editorialNote || series.mangaBridge.recommendedStart) && (
                    <div className="flex items-start gap-2.5 border-t border-white/[0.08] bg-[#0D0D11]/90 px-4 py-3.5 sm:px-5 text-xs text-zinc-300 leading-relaxed">
                      <Info className="mt-0.5 h-4 w-4 shrink-0 text-[#C084FC]" />
                      <div className="space-y-1">
                        {series.mangaBridge.recommendedStart && (
                          <p>
                            <span className="font-semibold text-white">Inicio recomendado:</span>{' '}
                            {series.mangaBridge.recommendedStart}
                          </p>
                        )}
                        {series.mangaBridge.editorialNote && (
                          <p className="text-zinc-400">{series.mangaBridge.editorialNote}</p>
                        )}
                      </div>
                    </div>
                  )}
                </div>
              ) : (
                <div className="flex flex-col gap-4 rounded-xl border border-white/[0.08] bg-[#121216] p-4 sm:flex-row sm:items-center sm:justify-between sm:p-5">
                  <div className="flex items-center gap-4 min-w-0">
                    {(mangaAdaptation?.coverUrl || series.mangaCoverUrl) && (
                      <div className="aspect-[2/3] w-14 shrink-0 overflow-hidden rounded-lg border border-white/10 bg-zinc-900">
                        <CoverImage
                          src={mangaAdaptation?.coverUrl || series.mangaCoverUrl}
                          alt={mangaAdaptation?.title || series.title}
                          title={mangaAdaptation?.title || series.title}
                          className="h-full w-full"
                        />
                      </div>
                    )}
                    <div className="min-w-0 space-y-1">
                      <p className="font-display text-sm sm:text-base font-semibold text-white truncate">
                        {mangaAdaptation ? mangaAdaptation.title : series.title}
                      </p>
                      <p className="text-xs text-zinc-400 leading-relaxed">
                        Esta obra aún no cuenta con mapeo capítulo a capítulo verificado en el catálogo curado. Puedes buscar sus tomos en Tenkai Vault o aportar el punto exacto abajo.
                      </p>
                    </div>
                  </div>

                  <div className="shrink-0 font-mono text-xs text-zinc-300 tabular-nums sm:text-right">
                    <p>
                      {series.mangaBridge.totalEpisodes
                        ? `Ep. 1 – ${series.mangaBridge.totalEpisodes}`
                        : 'En emisión'}
                    </p>
                    <p className="mt-0.5 font-semibold text-[#C084FC]">
                      {mangaAdaptation ? translateFormatToEs(mangaAdaptation.format) : 'Manga'}
                    </p>
                  </div>
                </div>
              )}

              {/* Guía de Relleno + Interruptor Ocultar relleno */}
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <div className="rounded-xl border border-[#27272A] bg-[#141519] p-4">
                  <div className="mb-2 flex items-center justify-between font-mono text-xs font-semibold tabular-nums">
                    <span className="text-emerald-400">
                      {series.fillerGuide.canonPercentage}% Canon
                    </span>
                    <span className="text-zinc-400">
                      {series.fillerGuide.fillerPercentage}% Relleno
                    </span>
                  </div>
                  <div className="flex h-2.5 w-full overflow-hidden rounded-full bg-[#08080A]">
                    <div
                      className="h-full bg-emerald-500 transition-all duration-300"
                      style={{ width: `${series.fillerGuide.canonPercentage}%` }}
                    />
                    {series.fillerGuide.fillerPercentage > 0 && (
                      <div
                        className="h-full bg-rose-500/80 transition-all duration-300"
                        style={{ width: `${series.fillerGuide.fillerPercentage}%` }}
                      />
                    )}
                  </div>
                  <p className="mt-2.5 text-xs text-zinc-300">
                    <strong className="text-white">Qué episodios ver:</strong>{' '}
                    {series.fillerGuide.skippableEpisodes.length === 0
                      ? series.mangaBridge.totalEpisodes
                        ? `Todos (Ep. 1 al ${series.mangaBridge.totalEpisodes}), 100% historia principal.`
                        : 'Todos los emitidos son historia principal imprescindible.'
                      : `Ve los episodios canónicos (${series.fillerGuide.canonPercentage}%) y salta los ${series.fillerGuide.skippableEpisodes.length} bloques marcados abajo.`}
                  </p>
                </div>

                <div className="rounded-xl border border-[#27272A] bg-[#141519] p-4">
                  <div className="mb-2 flex items-center justify-between gap-2">
                    <p className="text-[11px] font-medium text-zinc-400">
                      Episodios saltables (relleno)
                    </p>
                    <button
                      type="button"
                      role="switch"
                      aria-checked={hideFillerEpisodes}
                      onClick={() => setHideFillerEpisodes((prev) => !prev)}
                      className={`inline-flex items-center gap-1 rounded-md border px-2 py-0.5 text-[11px] font-semibold transition-colors ${
                        hideFillerEpisodes
                          ? 'border-[#9333EA] bg-[#7C3AED]/20 text-[#E9D5FF]'
                          : 'border-zinc-700 bg-[#08080A] text-zinc-300 hover:text-white'
                      }`}
                    >
                      {hideFillerEpisodes ? <EyeOff className="h-3 w-3" /> : <Eye className="h-3 w-3" />}
                      <span>Ocultar relleno</span>
                    </button>
                  </div>
                  {hideFillerEpisodes ? (
                    <p className="font-mono text-xs font-semibold text-[#C084FC]">
                      Relleno oculto · Solo viendo ruta imprescindible ({series.fillerGuide.canonPercentage}% canon)
                    </p>
                  ) : series.fillerGuide.skippableEpisodes.length === 0 ? (
                    <p className="font-mono text-xs sm:text-sm font-semibold text-emerald-400">
                      0 episodios de relleno · Canon 100%
                    </p>
                  ) : (
                    <div className="flex flex-wrap gap-1.5">
                      {series.fillerGuide.skippableEpisodes.slice(0, 8).map((ep) => (
                        <span
                          key={ep}
                          className="rounded-md bg-[#08080A] px-2 py-0.5 font-mono text-[11px] text-rose-300 tabular-nums"
                        >
                          {ep}
                        </span>
                      ))}
                      {series.fillerGuide.skippableEpisodes.length > 8 && (
                        <span className="text-[11px] text-zinc-400">
                          +{series.fillerGuide.skippableEpisodes.length - 8} bloques más
                        </span>
                      )}
                    </div>
                  )}
                </div>
              </div>

              {/* Botón de conversión hacia Tenkai Vault */}
              <div className="flex flex-col gap-3 pt-1 sm:flex-row sm:items-center sm:justify-between">
                <p className="text-xs text-zinc-400">
                  Consulta tomos y volúmenes disponibles de esta obra en Tenkai Vault.
                </p>
                <a
                  href={getTenkaiVaultUrl(mangaAdaptation?.title || series.title)}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex min-h-[46px] w-full sm:w-auto items-center justify-center gap-2.5 rounded-xl bg-[#7C3AED] px-6 py-3 text-sm font-semibold text-white transition-colors hover:bg-[#9333EA]"
                >
                  <BookOpen className="h-4 w-4 shrink-0" />
                  <span>
                    {series.isCurated
                      ? `Buscar ${series.mangaBridge.volumeLabel} en Tenkai Vault`
                      : 'Buscar Tomos en Tenkai Vault'}
                  </span>
                  <ExternalLink className="h-3.5 w-3.5 shrink-0 opacity-85" />
                </a>
              </div>
            </section>

            {/* 3. Reparto Principal / Seiyū (Top Cast IMDb en 2 columnas) */}
            <section aria-labelledby="section-top-cast" className="space-y-4">
              <div className="flex items-center justify-between gap-3">
                <div className="flex items-center gap-2.5">
                  <Users className="h-5 w-5 text-[#9333EA]" />
                  <h2
                    id="section-top-cast"
                    className="font-display text-xl sm:text-2xl font-bold text-white"
                  >
                    Reparto Principal / Seiyū
                  </h2>
                </div>
                {loadingDetails && <Loader2 className="h-4 w-4 animate-spin text-[#9333EA]" />}
              </div>

              {characters.length === 0 ? (
                <div className="rounded-xl border border-[#27272A] bg-[#141519] p-5 text-xs sm:text-sm text-zinc-400">
                  {loadingDetails
                    ? 'Consultando reparto de voces japonés en AniList...'
                    : 'No se encontraron créditos de reparto registrados para esta obra.'}
                </div>
              ) : (
                <>
                  <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                    {(showAllCharacters ? characters : characters.slice(0, 8)).map((char) => (
                      <div
                        key={char.id}
                        className="flex items-center gap-3.5 rounded-xl border border-[#27272A] bg-[#141519] p-3 transition-colors hover:border-zinc-700"
                      >
                        <div className="h-14 w-14 shrink-0 overflow-hidden rounded-full border border-white/10 bg-zinc-900">
                          {char.imageUrl ? (
                            <img
                              src={char.imageUrl}
                              alt={char.name}
                              referrerPolicy="no-referrer"
                              className="h-full w-full object-cover object-top"
                            />
                          ) : (
                            <div className="flex h-full w-full items-center justify-center bg-gradient-to-br from-[#23252B] to-[#08080A] font-display text-sm font-bold text-zinc-300">
                              {char.name.slice(0, 1)}
                            </div>
                          )}
                        </div>

                        <div className="min-w-0 flex-1">
                          <p className="font-display text-sm font-bold text-white truncate">
                            {char.voiceActorName || 'Actor de voz japonés'}
                          </p>
                          <p className="mt-0.5 text-xs text-zinc-400 truncate">
                            {char.name}{' '}
                            <span className="text-zinc-500">
                              · {ROLE_LABEL_ES[char.role] || 'Reparto'}
                            </span>
                          </p>
                        </div>
                      </div>
                    ))}
                  </div>

                  {characters.length > 8 && (
                    <button
                      type="button"
                      onClick={() => setShowAllCharacters((prev) => !prev)}
                      className="text-xs font-semibold text-[#C084FC] transition-colors hover:text-white"
                    >
                      {showAllCharacters
                        ? 'Mostrar menos personajes'
                        : `Ver todo el reparto (${characters.length})`}
                    </button>
                  )}
                </>
              )}
            </section>

            {/* 4. Argumento / Línea Temporal (Storyline estilo IMDb) */}
            <section aria-labelledby="section-storyline" className="space-y-4">
              <div className="flex items-center gap-2.5">
                <GitBranch className="h-5 w-5 text-[#9333EA]" />
                <h2
                  id="section-storyline"
                  className="font-display text-xl sm:text-2xl font-bold text-white"
                >
                  Argumento y Línea Temporal
                </h2>
              </div>

              <div className="rounded-xl border border-[#27272A] bg-[#141519] p-5 sm:p-6 space-y-5">
                <p className="text-sm leading-relaxed text-zinc-300">
                  {spoilerFreeMode
                    ? synopsis
                    : extendedSynopsis || synopsis}
                </p>

                {/* Palabras clave / Temas */}
                {(() => {
                  const visibleTags = tags
                    .filter((t) => (!spoilerFreeMode || !t.isSpoiler) && t.name.trim().length > 0)
                    .map((t) => t.name);
                  const keywords = Array.from(
                    new Set([...visibleTags, ...translateGenresToEs(series.genres)])
                  ).slice(0, 10);

                  if (keywords.length === 0) return null;
                  return (
                    <div className="space-y-2 border-t border-zinc-800 pt-4">
                      <p className="text-[11px] font-semibold uppercase tracking-wider text-zinc-400">
                        Palabras clave y temas
                      </p>
                      <div className="flex flex-wrap gap-1.5">
                        {keywords.map((kw) => (
                          <span
                            key={kw}
                            className="inline-flex items-center rounded-full border border-zinc-700/80 bg-[#08080A] px-2.5 py-1 text-[11px] font-medium text-zinc-200"
                          >
                            {kw}
                          </span>
                        ))}
                      </div>
                    </div>
                  );
                })()}

                {/* Clasificación por edad y orden cronológico */}
                <div className="grid grid-cols-1 gap-3 border-t border-zinc-800 pt-4 text-xs sm:grid-cols-2">
                  <div>
                    <span className="text-zinc-400">Clasificación por edad:</span>{' '}
                    <span className="font-semibold text-white">
                      {technicalInfo?.isAdult
                        ? 'R-17+ (Público adulto)'
                        : series.demographics.includes('Seinen') ||
                          series.demographics.includes('Fantasía Oscura')
                        ? 'TV-14 / PG-13 (Violencia o temática madura)'
                        : 'TV-PG / PG-13'}
                    </span>
                  </div>
                  <div>
                    <span className="text-zinc-400">Formato:</span>{' '}
                    <span className="font-semibold text-white">
                      {formatHeaderLabel} · {translateSourceToEs(technicalInfo?.source)}
                    </span>
                  </div>
                </div>

                {/* Orden cronológico de temporadas / películas */}
                <div className="border-t border-zinc-800 pt-4 space-y-3">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <p className="text-xs font-semibold text-zinc-300">
                      Guía de orden de visualización (precuelas, secuelas, OVAs y spin-offs)
                    </p>
                    <div className="flex items-center gap-2 text-[10px] font-semibold">
                      <span className="rounded bg-emerald-500/15 px-1.5 py-0.5 text-emerald-300">Imprescindible</span>
                      <span className="rounded bg-amber-500/15 px-1.5 py-0.5 text-amber-300">Opcional</span>
                      <span className="rounded bg-zinc-800 px-1.5 py-0.5 text-zinc-400">Saltable</span>
                    </div>
                  </div>
                  {chronologicalRelations.length === 0 ? (
                    <p className="text-xs text-zinc-400">
                      {loadingDetails
                        ? 'Consultando relaciones cronológicas en AniList...'
                        : 'Serie principal autoconclusiva o sin precuelas ni secuelas directas registradas.'}
                    </p>
                  ) : (
                    <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
                      {chronologicalRelations.map((rel, relIdx) => {
                        const isRequired =
                          rel.relationType === 'PREQUEL' ||
                          rel.relationType === 'SEQUEL' ||
                          rel.relationType === 'PARENT';
                        const isOptional =
                          !isRequired && /película|movie|ova|especial|special/i.test(rel.format);
                        const tierLabel = isRequired
                          ? 'Imprescindible'
                          : isOptional
                          ? 'Opcional'
                          : 'Saltable';
                        const tierClass = isRequired
                          ? 'bg-emerald-500/15 text-emerald-300'
                          : isOptional
                          ? 'bg-amber-500/15 text-amber-300'
                          : 'bg-zinc-800 text-zinc-400';

                        return (
                          <button
                            key={`${rel.relationType}-${rel.id}`}
                            type="button"
                            onClick={() => onSelectRelatedAnime(rel)}
                            className="group flex items-center gap-3 rounded-xl border border-zinc-800 bg-[#08080A] p-2.5 text-left transition-colors hover:border-[#9333EA]/70 hover:bg-[#191822]"
                          >
                            <div className="aspect-[2/3] w-11 shrink-0 overflow-hidden rounded-lg bg-zinc-900">
                              <CoverImage
                                src={rel.coverUrl}
                                alt={rel.title}
                                title={rel.title}
                                className="h-full w-full"
                              />
                            </div>
                            <div className="min-w-0 flex-1">
                              <div className="flex flex-wrap items-center gap-1.5">
                                <span className="font-mono text-[10px] font-bold text-zinc-500">
                                  #{relIdx + 1}
                                </span>
                                <span className="text-[10px] font-bold tracking-wide text-[#C084FC]">
                                  {RELATION_LABEL_ES[rel.relationType]} · {translateFormatToEs(rel.format)}
                                </span>
                                <span className={`rounded px-1.5 py-0.5 text-[9px] font-bold ${tierClass}`}>
                                  {tierLabel}
                                </span>
                              </div>
                              <p className="mt-0.5 text-xs font-semibold text-white group-hover:text-[#C084FC] line-clamp-2">
                                {rel.title}
                              </p>
                            </div>
                          </button>
                        );
                      })}
                    </div>
                  )}
                </div>
              </div>
            </section>

            {/* 5. Detalles Técnicos (Estilo "Details" de IMDb) */}
            <section aria-labelledby="section-technical-details" className="space-y-4">
              <div className="flex items-center gap-2.5">
                <Film className="h-5 w-5 text-[#9333EA]" />
                <h2
                  id="section-technical-details"
                  className="font-display text-xl sm:text-2xl font-bold text-white"
                >
                  Detalles Técnicos
                </h2>
              </div>

              <dl className="divide-y divide-zinc-800 rounded-xl border border-[#27272A] bg-[#141519] text-xs sm:text-sm">
                <div className="flex flex-col gap-1 px-4 py-3.5 sm:flex-row sm:items-center sm:justify-between sm:px-5">
                  <dt className="font-medium text-zinc-400">Fecha de estreno</dt>
                  <dd className="font-semibold text-white tabular-nums sm:text-right">
                    {formatSpanishDate(technicalInfo, isUpcoming)}
                  </dd>
                </div>

                <div className="flex flex-col gap-1 px-4 py-3.5 sm:flex-row sm:items-center sm:justify-between sm:px-5">
                  <dt className="font-medium text-zinc-400">País de origen</dt>
                  <dd className="font-semibold text-white sm:text-right">
                    {COUNTRY_ES_MAP[technicalInfo?.countryOfOrigin || 'JP']?.country || 'Japón'}
                  </dd>
                </div>

                <div className="flex flex-col gap-1 px-4 py-3.5 sm:flex-row sm:items-center sm:justify-between sm:px-5">
                  <dt className="font-medium text-zinc-400">Idioma original</dt>
                  <dd className="font-semibold text-white sm:text-right">
                    {COUNTRY_ES_MAP[technicalInfo?.countryOfOrigin || 'JP']?.language || 'Japonés'}
                  </dd>
                </div>

                <div className="flex flex-col gap-1 px-4 py-3.5 sm:flex-row sm:items-center sm:justify-between sm:px-5">
                  <dt className="font-medium text-zinc-400">Título original (Romaji / Kanji)</dt>
                  <dd className="font-semibold text-white sm:text-right">
                    {[
                      technicalInfo?.nativeTitle,
                      technicalInfo?.romajiTitle || series.altTitle,
                    ]
                      .filter(Boolean)
                      .join(' · ') || series.title}
                  </dd>
                </div>

                <div className="flex flex-col gap-1 px-4 py-3.5 sm:flex-row sm:items-center sm:justify-between sm:px-5">
                  <dt className="font-medium text-zinc-400">Estudios de producción</dt>
                  <dd className="font-semibold text-white sm:text-right">
                    {technicalInfo?.studios?.length
                      ? technicalInfo.studios.join(', ')
                      : loadingDetails
                      ? 'Cargando...'
                      : 'Estudio japonés oficial'}
                  </dd>
                </div>

                <div className="flex flex-col gap-1 px-4 py-3.5 sm:flex-row sm:items-center sm:justify-between sm:px-5">
                  <dt className="font-medium text-zinc-400">Duración por episodio</dt>
                  <dd className="font-mono font-semibold text-white tabular-nums sm:text-right">
                    {technicalInfo?.durationMinutes
                      ? `${technicalInfo.durationMinutes} min`
                      : '24 min'}
                  </dd>
                </div>

                <div className="flex flex-col gap-1 px-4 py-3.5 sm:flex-row sm:items-center sm:justify-between sm:px-5">
                  <dt className="font-medium text-zinc-400">Formato y origen</dt>
                  <dd className="font-semibold text-white sm:text-right">
                    {technicalInfo?.format
                      ? FORMAT_TECH_ES[technicalInfo.format] || technicalInfo.format
                      : 'Serie de TV'}{' '}
                    • {translateSourceToEs(technicalInfo?.source)}
                  </dd>
                </div>
              </dl>
            </section>

            {/* 6. ¿Sabías que...? / Curiosidades (Estilo "Did You Know?" de IMDb) */}
            <section aria-labelledby="section-did-you-know" className="space-y-4">
              <div className="flex items-center gap-2.5">
                <Sparkles className="h-5 w-5 text-[#9333EA]" />
                <h2
                  id="section-did-you-know"
                  className="font-display text-xl sm:text-2xl font-bold text-white"
                >
                  ¿Sabías que...?
                </h2>
              </div>

              <div className="rounded-r-xl border border-[#27272A] border-l-4 border-l-purple-600 bg-[#141519] p-5 space-y-2.5">
                {(() => {
                  const triviaItems: string[] = [];
                  if (series.isCurated && series.mangaBridge.editorialNote) {
                    triviaItems.push(series.mangaBridge.editorialNote);
                  }
                  if (technicalInfo?.ratedRank || technicalInfo?.popularityRank) {
                    const rankParts: string[] = [];
                    if (technicalInfo.popularityRank) {
                      rankParts.push(`#${technicalInfo.popularityRank} en popularidad`);
                    }
                    if (technicalInfo.ratedRank) {
                      rankParts.push(`#${technicalInfo.ratedRank} entre los mejor valorados`);
                    }
                    triviaItems.push(
                      `En el índice histórico global de AniList, ${series.title} figura en el puesto ${rankParts.join(
                        ' y '
                      )}.`
                    );
                  }
                  if (series.isCurated && series.fillerGuide.isFillerFree) {
                    triviaItems.push(
                      `Su adaptación animada mantiene un 100% de fidelidad canónica sin episodios de relleno intercalados${
                        technicalInfo?.studios?.length
                          ? ` bajo la producción de ${technicalInfo.studios[0]}.`
                          : '.'
                      }`
                    );
                  } else if (series.isCurated && series.fillerGuide.fillerPercentage > 0) {
                    triviaItems.push(
                      `El ${series.fillerGuide.canonPercentage}% de su emisión adapta material canónico de la obra original (${series.mangaBridge.format}), mientras que el ${series.fillerGuide.fillerPercentage}% corresponde a relleno saltable.`
                    );
                  }
                  if (triviaItems.length === 0) {
                    triviaItems.push(
                      `${series.title} está sincronizado en vivo con AniList${
                        mangaAdaptation
                          ? ` y adapta directamente la obra original «${mangaAdaptation.title}».`
                          : '.'
                      }`
                    );
                  }
                  return triviaItems.slice(0, 2).map((item, idx) => (
                    <p key={idx} className="text-xs sm:text-sm leading-relaxed text-zinc-300">
                      {item}
                    </p>
                  ));
                })()}
              </div>
            </section>

            {/* 7. Reseñas y Valoraciones de Fans (Estilo "User Reviews" de IMDb conectado a Supabase) */}
            <section aria-labelledby="section-user-reviews" className="space-y-4">
              {(() => {
                const communityAvg =
                  reviews.length > 0
                    ? (
                        reviews.reduce((acc, r) => acc + r.rating, 0) / reviews.length
                      ).toFixed(1)
                    : series.malScore.toFixed(1);

                return (
                  <>
                    <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                      <div>
                        <h2
                          id="section-user-reviews"
                          className="font-display text-xl sm:text-2xl font-bold text-white"
                        >
                          Reseñas y Valoraciones de Fans
                        </h2>
                        <div className="mt-1 flex flex-wrap items-center gap-2 text-xs text-zinc-400 tabular-nums">
                          <span className="inline-flex items-center gap-1 font-mono font-bold text-amber-400">
                            <Star className="h-3.5 w-3.5 fill-amber-400 text-amber-400" />
                            {communityAvg} / 10
                          </span>
                          <span aria-hidden="true">•</span>
                          <span>
                            {reviews.length > 0
                              ? `${reviews.length} ${
                                  reviews.length === 1 ? 'reseña de fans' : 'reseñas de fans'
                                }`
                              : 'Sé el primero en opinar sobre esta serie'}
                          </span>
                        </div>
                      </div>

                      <div className="flex flex-wrap items-center gap-2">
                        <button
                          type="button"
                          onClick={() => {
                            setRatingOpen(true);
                            window.scrollTo({ top: 0, behavior: 'smooth' });
                          }}
                          className="inline-flex min-h-[42px] items-center gap-1.5 rounded-xl border border-[#27272A] bg-[#141519] px-4 text-xs font-semibold text-white transition-colors hover:border-[#9333EA] hover:bg-[#1b1628]"
                        >
                          <span>☆ Calificar esta serie</span>
                        </button>

                        <button
                          type="button"
                          onClick={() => {
                            setReviewError(null);
                            setReviewSuccess(null);
                            if (trackerEntry?.reviewHeadline && !reviewHeadline) {
                              setReviewHeadline(trackerEntry.reviewHeadline);
                            }
                            if (trackerEntry?.reviewBody && !reviewBody) {
                              setReviewBody(trackerEntry.reviewBody);
                            }
                            setReviewFormOpen((prev) => !prev);
                          }}
                          className="inline-flex min-h-[42px] items-center gap-1.5 rounded-xl bg-[#7C3AED] px-4 text-xs font-semibold text-white transition-colors hover:bg-[#9333EA]"
                        >
                          <MessageSquarePlus className="h-4 w-4 shrink-0" />
                          <span>Escribir reseña</span>
                        </button>
                      </div>
                    </div>

                    {trackerEntry?.reviewBody && (
                      <div className="rounded-xl border border-[#9333EA]/40 bg-[#141519] p-4 space-y-1.5">
                        <div className="flex items-center justify-between gap-2">
                          <span className="text-[11px] font-bold uppercase tracking-wider text-[#C084FC]">
                            Tu reseña personal (guardada en local)
                          </span>
                          {trackerEntry.rating && (
                            <span className="font-mono text-xs font-bold text-amber-400">
                              ★ {trackerEntry.rating}/10
                            </span>
                          )}
                        </div>
                        {trackerEntry.reviewHeadline && (
                          <p className="font-display text-sm font-bold text-white">
                            {trackerEntry.reviewHeadline}
                          </p>
                        )}
                        <p className="text-xs sm:text-sm text-zinc-300">
                          {trackerEntry.reviewBody}
                        </p>
                      </div>
                    )}

                    {reviewSuccess && (
                      <div className="flex items-center gap-2 rounded-xl border border-emerald-500/40 bg-emerald-500/10 p-3 text-xs text-emerald-200">
                        <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-400" />
                        <span>{reviewSuccess}</span>
                      </div>
                    )}

                    {reviewFormOpen && (
                      <form
                        onSubmit={async (e) => {
                          e.preventDefault();
                          setReviewError(null);
                          setReviewSuccess(null);
                          setSubmittingReview(true);
                          try {
                            onSaveLocalReview(
                              series,
                              reviewScore,
                              reviewHeadline,
                              reviewBody
                            );
                            await onSaveRating(series, reviewScore).catch(() => {});

                            if (user) {
                              const created = await submitAnimeReview(user, {
                                animeId: getSeriesNumericKey(series),
                                animeTitle: series.title,
                                rating: reviewScore,
                                headline: reviewHeadline,
                                body: reviewBody,
                                containsSpoilers: reviewHasSpoiler,
                              });
                              setReviews((prev) => [created, ...prev]);
                              setReviewSuccess('¡Tu reseña se guardó en local y en la comunidad de Tenkai Radar!');
                            } else {
                              setReviewSuccess('¡Tu valoración y reseña corta se guardaron en este dispositivo!');
                            }

                            setReviewHeadline('');
                            setReviewBody('');
                            setReviewHasSpoiler(false);
                            setReviewFormOpen(false);
                          } catch (err) {
                            setReviewError(
                              err instanceof Error
                                ? err.message
                                : 'No se pudo publicar tu reseña.'
                            );
                          } finally {
                            setSubmittingReview(false);
                          }
                        }}
                        className="rounded-xl border border-[#27272A] bg-[#141519] p-5 space-y-4"
                      >
                        <div className="grid grid-cols-1 gap-3 sm:grid-cols-[1fr_170px]">
                          <div>
                            <label
                              htmlFor="review-headline"
                              className="mb-1.5 block text-xs font-medium text-zinc-300"
                            >
                              Titular de tu reseña
                            </label>
                            <input
                              id="review-headline"
                              type="text"
                              required
                              minLength={3}
                              maxLength={120}
                              value={reviewHeadline}
                              onChange={(e) => setReviewHeadline(e.target.value)}
                              placeholder="Ej. Ritmo impecable y adaptación fiel al manga"
                              className="min-h-[44px] w-full rounded-xl border border-[#27272A] bg-[#08080A] px-3 text-sm text-white placeholder:text-zinc-500 focus:border-[#9333EA] focus:outline-none"
                            />
                          </div>

                          <div>
                            <label
                              htmlFor="review-score"
                              className="mb-1.5 block text-xs font-medium text-zinc-300"
                            >
                              Tu nota (1–10)
                            </label>
                            <select
                              id="review-score"
                              value={reviewScore}
                              onChange={(e) => setReviewScore(Number(e.target.value))}
                              className="min-h-[44px] w-full rounded-xl border border-[#27272A] bg-[#08080A] px-3 font-mono text-sm font-bold text-amber-400 focus:border-[#9333EA] focus:outline-none"
                            >
                              {[10, 9, 8, 7, 6, 5, 4, 3, 2, 1].map((n) => (
                                <option key={n} value={n}>
                                  ★ {n} / 10
                                </option>
                              ))}
                            </select>
                          </div>
                        </div>

                        <div>
                          <label
                            htmlFor="review-body"
                            className="mb-1.5 block text-xs font-medium text-zinc-300"
                          >
                            Tu opinión
                          </label>
                          <textarea
                            id="review-body"
                            required
                            minLength={10}
                            maxLength={1200}
                            rows={3}
                            value={reviewBody}
                            onChange={(e) => setReviewBody(e.target.value)}
                            placeholder="Comparte qué te pareció la animación, la historia o la adaptación..."
                            className="w-full rounded-xl border border-[#27272A] bg-[#08080A] p-3 text-sm text-white placeholder:text-zinc-500 focus:border-[#9333EA] focus:outline-none"
                          />
                        </div>

                        <div className="flex flex-wrap items-center justify-between gap-3">
                          <label className="inline-flex cursor-pointer items-center gap-2 text-xs text-zinc-300 select-none">
                            <input
                              type="checkbox"
                              checked={reviewHasSpoiler}
                              onChange={(e) => setReviewHasSpoiler(e.target.checked)}
                              className="h-4 w-4 rounded border-zinc-700 bg-[#08080A] text-[#7C3AED] focus:ring-[#9333EA]"
                            />
                            <span>Esta reseña contiene spoilers</span>
                          </label>

                          <div className="flex items-center gap-2">
                            <button
                              type="button"
                              onClick={() => setReviewFormOpen(false)}
                              className="min-h-[40px] rounded-xl border border-[#27272A] bg-[#08080A] px-4 text-xs font-semibold text-zinc-300 hover:text-white"
                            >
                              Cancelar
                            </button>
                            <button
                              type="submit"
                              disabled={submittingReview}
                              className="inline-flex min-h-[40px] items-center gap-2 rounded-xl bg-[#7C3AED] px-5 text-xs font-semibold text-white transition-colors hover:bg-[#9333EA] disabled:opacity-60"
                            >
                              {submittingReview && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
                              <span>Publicar reseña</span>
                            </button>
                          </div>
                        </div>

                        {reviewError && <p className="text-xs text-rose-300">{reviewError}</p>}
                      </form>
                    )}

                    {loadingReviews ? (
                      <div className="rounded-xl border border-[#27272A] bg-[#141519] p-5 text-xs text-zinc-400">
                        Cargando reseñas de fans...
                      </div>
                    ) : reviews.length === 0 ? (
                      <div className="rounded-xl border border-[#27272A] bg-[#141519] p-5 text-xs sm:text-sm text-zinc-400">
                        Aún no hay reseñas escritas para <strong className="text-zinc-200">{series.title}</strong>. Usa «Escribir reseña» o «☆ Calificar esta serie» para dejar la primera opinión.
                      </div>
                    ) : (
                      <div className="space-y-3">
                        {reviews.map((rev) => {
                          const isHiddenSpoiler =
                            rev.contains_spoilers &&
                            spoilerFreeMode &&
                            !revealedSpoilerReviewIds[rev.id];

                          return (
                            <article
                              key={rev.id}
                              className="rounded-xl border border-[#27272A] bg-[#141519] p-4 sm:p-5 space-y-2.5"
                            >
                              <div className="flex flex-wrap items-center justify-between gap-2">
                                <div className="flex items-center gap-2.5">
                                  <span className="inline-flex items-center gap-1 rounded-md bg-[#08080A] px-2 py-0.5 font-mono text-xs font-bold text-amber-400 tabular-nums">
                                    <Star className="h-3 w-3 fill-amber-400 text-amber-400" />
                                    {rev.rating}/10
                                  </span>
                                  <h3 className="font-display text-sm font-bold text-white">
                                    {rev.headline}
                                  </h3>
                                </div>

                                {user && user.id === rev.user_id && (
                                  <button
                                    type="button"
                                    aria-label="Eliminar mi reseña"
                                    onClick={async () => {
                                      try {
                                        await deleteAnimeReview(user, rev.id);
                                        setReviews((prev) => prev.filter((item) => item.id !== rev.id));
                                      } catch {
                                        // Ignore error silently
                                      }
                                    }}
                                    className="inline-flex h-8 w-8 items-center justify-center rounded-lg text-zinc-500 transition-colors hover:bg-[#08080A] hover:text-rose-400"
                                  >
                                    <Trash2 className="h-3.5 w-3.5" />
                                  </button>
                                )}
                              </div>

                              {isHiddenSpoiler ? (
                                <div className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-amber-500/30 bg-amber-500/5 px-3 py-2.5 text-xs text-amber-200">
                                  <span>Reseña marcada con spoilers (Modo Sin Spoilers activo).</span>
                                  <button
                                    type="button"
                                    onClick={() =>
                                      setRevealedSpoilerReviewIds((prev) => ({
                                        ...prev,
                                        [rev.id]: true,
                                      }))
                                    }
                                    className="inline-flex items-center gap-1 font-semibold text-[#C084FC] hover:text-white"
                                  >
                                    <Eye className="h-3.5 w-3.5" />
                                    <span>Mostrar de todos modos</span>
                                  </button>
                                </div>
                              ) : (
                                <p className="text-xs sm:text-sm leading-relaxed text-zinc-300">
                                  {rev.body}
                                </p>
                              )}

                              <div className="flex flex-wrap items-center gap-2 text-[11px] text-zinc-500">
                                <span className="font-medium text-zinc-300">{rev.author_name}</span>
                                <span aria-hidden="true">•</span>
                                <span>
                                  {new Date(rev.created_at).toLocaleDateString('es-ES', {
                                    year: 'numeric',
                                    month: 'short',
                                    day: 'numeric',
                                  })}
                                </span>
                                {rev.contains_spoilers && (
                                  <>
                                    <span aria-hidden="true">•</span>
                                    <span className="font-semibold text-amber-400">Con spoilers</span>
                                  </>
                                )}
                              </div>
                            </article>
                          );
                        })}
                      </div>
                    )}
                  </>
                );
              })()}
            </section>

            {/* 8. Contribuye a Tenkai Radar */}
            <section aria-labelledby="section-contributions" className="pt-1">
              <div className="rounded-xl border border-[#27272A] bg-[#141519] p-5 sm:p-6">
                <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                  <div>
                    <h2
                      id="section-contributions"
                      className="font-display text-base sm:text-lg font-bold text-white"
                    >
                      Contribuye a Tenkai Radar
                    </h2>
                    <p className="mt-0.5 text-xs sm:text-sm text-zinc-400">
                      ¿Detectaste un tomo distinto o nuevos episodios de relleno? Ayuda a mantener la ficha al día.
                    </p>
                  </div>

                  <button
                    type="button"
                    onClick={handleOpenContribution}
                    className="inline-flex min-h-[44px] shrink-0 items-center gap-2 rounded-xl border border-[#27272A] bg-[#08080A] px-4 py-2 text-xs sm:text-sm font-semibold text-zinc-200 transition-colors hover:border-[#9333EA] hover:text-white"
                  >
                    <PencilLine className="h-4 w-4 text-[#9333EA] shrink-0" />
                    <span>Aportar dato de manga o relleno</span>
                  </button>
                </div>

                {contributionFeedback && (
                  <div className="mt-4 flex items-center gap-2 rounded-xl border border-emerald-500/40 bg-emerald-500/10 p-3 text-xs sm:text-sm text-emerald-200">
                    <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-400" />
                    <span>{contributionFeedback}</span>
                  </div>
                )}

                {contributionOpen && (
                  <form
                    onSubmit={handleSubmitContribution}
                    className="mt-5 space-y-4 border-t border-[#27272A] pt-5"
                  >
                    <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
                      <div>
                        <label
                          htmlFor="contrib-type"
                          className="mb-1.5 block text-xs font-medium text-zinc-300"
                        >
                          Tipo de corrección
                        </label>
                        <select
                          id="contrib-type"
                          value={contributionType}
                          onChange={(e) =>
                            setContributionType(
                              e.target.value as 'manga_bridge' | 'filler_guide' | 'other'
                            )
                          }
                          className="min-h-[44px] w-full rounded-xl border border-[#27272A] bg-[#08080A] px-3 text-sm text-white focus:border-[#9333EA] focus:outline-none"
                        >
                          <option value="manga_bridge">Puente Anime → Manga</option>
                          <option value="filler_guide">Episodios de Relleno</option>
                          <option value="other">Otro dato técnico</option>
                        </select>
                      </div>

                      <div>
                        <label
                          htmlFor="contrib-volume"
                          className="mb-1.5 block text-xs font-medium text-zinc-300"
                        >
                          Tomo sugerido (opcional)
                        </label>
                        <input
                          id="contrib-volume"
                          type="text"
                          maxLength={80}
                          value={suggestedVolume}
                          onChange={(e) => setSuggestedVolume(e.target.value)}
                          placeholder="Ej. Tomo 9"
                          className="min-h-[44px] w-full rounded-xl border border-[#27272A] bg-[#08080A] px-3 text-base sm:text-sm text-white placeholder:text-zinc-500 focus:border-[#9333EA] focus:outline-none"
                        />
                      </div>

                      <div>
                        <label
                          htmlFor="contrib-chapter"
                          className="mb-1.5 block text-xs font-medium text-zinc-300"
                        >
                          Capítulo / Episodios (opcional)
                        </label>
                        <input
                          id="contrib-chapter"
                          type="text"
                          maxLength={80}
                          value={suggestedChapter}
                          onChange={(e) => setSuggestedChapter(e.target.value)}
                          placeholder="Ej. Cap. 74 o Ep. 12–13"
                          className="min-h-[44px] w-full rounded-xl border border-[#27272A] bg-[#08080A] px-3 text-base sm:text-sm text-white placeholder:text-zinc-500 focus:border-[#9333EA] focus:outline-none"
                        />
                      </div>
                    </div>

                    <div>
                      <label
                        htmlFor="contrib-notes"
                        className="mb-1.5 block text-xs font-medium text-zinc-300"
                      >
                        Detalle del aporte
                      </label>
                      <textarea
                        id="contrib-notes"
                        required
                        minLength={5}
                        maxLength={1000}
                        rows={3}
                        value={contributionNotes}
                        onChange={(e) => setContributionNotes(e.target.value)}
                        placeholder="Describe brevemente en qué capítulo o tomo continúa el anime, o qué episodios son relleno..."
                        className="w-full rounded-xl border border-[#27272A] bg-[#08080A] p-3 text-base sm:text-sm text-white placeholder:text-zinc-500 focus:border-[#9333EA] focus:outline-none"
                      />
                    </div>

                    {contributionError && (
                      <p className="text-xs text-rose-300">{contributionError}</p>
                    )}

                    <div className="flex flex-wrap items-center justify-end gap-3">
                      <button
                        type="button"
                        onClick={() => setContributionOpen(false)}
                        className="min-h-[44px] rounded-xl border border-[#27272A] bg-[#08080A] px-4 text-xs font-semibold text-zinc-300 hover:text-white"
                      >
                        Cancelar
                      </button>
                      <button
                        type="submit"
                        disabled={submittingContribution}
                        className="inline-flex min-h-[44px] items-center gap-2 rounded-xl bg-[#7C3AED] px-5 text-xs sm:text-sm font-semibold text-white transition-colors hover:bg-[#9333EA] disabled:opacity-60"
                      >
                        {submittingContribution && <Loader2 className="h-4 w-4 animate-spin" />}
                        <span>Enviar aporte</span>
                      </button>
                    </div>
                  </form>
                )}
              </div>
            </section>
          </div>

          {/* BARRA LATERAL DISCRETA (DERECHA ~32%) */}
          <aside aria-label="Recomendaciones y radar" className="space-y-6 lg:sticky lg:top-[76px]">
            {/* Más como esto (Recomendaciones similares de AniList) */}
            <section className="rounded-xl border border-[#27272A] bg-[#141519] p-4 sm:p-5 space-y-4">
              <div className="flex items-center justify-between gap-2 border-b border-zinc-800 pb-3">
                <h2 className="font-display text-base sm:text-lg font-bold text-white">
                  Más como esto
                </h2>
                {loadingDetails && <Loader2 className="h-3.5 w-3.5 animate-spin text-[#9333EA]" />}
              </div>

              {(() => {
                const liveList = recommendations.slice(0, 4);
                const fallbackList: AnimeRecommendationItem[] =
                  liveList.length >= 4
                    ? liveList
                    : [
                        ...liveList,
                        ...allPool
                          .filter(
                            (candidate) =>
                              candidate.id !== series.id &&
                              !liveList.some(
                                (r) => r.id === candidate.aniListId || r.malId === candidate.animeMalId
                              ) &&
                              candidate.genres.some((g) => series.genres.includes(g))
                          )
                          .slice(0, 4 - liveList.length)
                          .map((c) => ({
                            id: c.aniListId || c.animeMalId,
                            malId: c.animeMalId,
                            title: c.title,
                            coverUrl: c.coverUrl,
                            score: c.malScore,
                            format: 'Serie TV',
                            status: c.status,
                            episodes: c.mangaBridge.totalEpisodes,
                          })),
                      ];

                if (fallbackList.length === 0) {
                  return (
                    <p className="text-xs text-zinc-400">
                      {loadingDetails
                        ? 'Buscando animes similares en AniList...'
                        : 'Explora más recomendaciones en el inicio de Tenkai Radar.'}
                    </p>
                  );
                }

                return (
                  <div className="divide-y divide-zinc-800/80">
                    {fallbackList.slice(0, 4).map((rec) => {
                      const curatedMatch = allPool.find(
                        (s) =>
                          s.aniListId === rec.id ||
                          s.animeMalId === rec.malId ||
                          s.animeMalId === rec.id
                      );
                      const tomoHint = curatedMatch?.isCurated
                        ? `Empieza en ${curatedMatch.mangaBridge.volumeLabel}`
                        : rec.episodes
                        ? `${rec.episodes} ep. · ${rec.format}`
                        : rec.format;

                      return (
                        <button
                          key={rec.id}
                          type="button"
                          onClick={() => onSelectRecommendation(rec)}
                          className="group flex w-full items-center gap-3 py-3 first:pt-0 last:pb-0 text-left transition-colors hover:text-[#C084FC]"
                        >
                          <div className="aspect-[2/3] w-12 shrink-0 overflow-hidden rounded-lg border border-white/10 bg-zinc-900">
                            <CoverImage
                              src={rec.coverUrl}
                              alt={rec.title}
                              title={rec.title}
                              className="h-full w-full"
                            />
                          </div>

                          <div className="min-w-0 flex-1 space-y-1">
                            <p className="font-display text-xs sm:text-sm font-bold text-white group-hover:text-[#C084FC] line-clamp-2">
                              {rec.title}
                            </p>
                            <div className="flex items-center gap-2 text-[11px] text-zinc-400 tabular-nums">
                              <span className="inline-flex items-center gap-0.5 font-mono font-bold text-amber-400">
                                <Star className="h-3 w-3 fill-amber-400 text-amber-400" />
                                {rec.score.toFixed(1)}
                              </span>
                              <span aria-hidden="true">•</span>
                              <span className="truncate">{tomoHint}</span>
                            </div>
                          </div>
                        </button>
                      );
                    })}
                  </div>
                );
              })()}
            </section>

            {/* Explorar por Género / Radar */}
            <section className="rounded-xl border border-[#27272A] bg-[#141519] p-4 sm:p-5 space-y-3.5">
              <div className="flex items-center gap-2 border-b border-zinc-800 pb-3">
                <Compass className="h-4 w-4 text-[#9333EA]" />
                <h2 className="font-display text-base font-bold text-white">
                  Explorar por Género / Radar
                </h2>
              </div>

              <div className="flex flex-wrap gap-1.5">
                {CRUNCHYROLL_CATEGORIES.slice(0, 10).map((cat) => (
                  <button
                    key={cat.id}
                    type="button"
                    onClick={() => onSelectCategory(cat)}
                    className="rounded-lg border border-zinc-800 bg-[#08080A] px-2.5 py-1.5 text-xs font-medium text-zinc-300 transition-colors hover:border-[#9333EA] hover:bg-[#191822] hover:text-white"
                  >
                    {cat.labelEs}
                  </button>
                ))}
              </div>

              <div className="grid grid-cols-2 gap-2 border-t border-zinc-800 pt-3">
                <button
                  type="button"
                  onClick={() => onSelectNavMode('en-emision')}
                  className="rounded-lg border border-zinc-800 bg-[#08080A] px-3 py-2 text-xs font-semibold text-zinc-200 transition-colors hover:border-[#9333EA] hover:text-white"
                >
                  En Emisión
                </button>
                <button
                  type="button"
                  onClick={() => onSelectNavMode('calendario')}
                  className="rounded-lg border border-zinc-800 bg-[#08080A] px-3 py-2 text-xs font-semibold text-zinc-200 transition-colors hover:border-[#9333EA] hover:text-white"
                >
                  Calendario
                </button>
              </div>
            </section>

            {/* Votaciones de la Comunidad (Debajo de Explorar por Género / Radar) */}
            {(() => {
              const { poll: relevantPoll, isDirectParticipant } = findRelevantPollForSeries(series);
              return (
                <section aria-labelledby="sidebar-polls-heading" className="space-y-3">
                  <div className="flex items-center justify-between gap-2 px-1">
                    <div className="flex items-center gap-2">
                      <Vote className="h-4 w-4 text-[#9333EA]" />
                      <h2
                        id="sidebar-polls-heading"
                        className="font-display text-base font-bold text-white"
                      >
                        Votaciones de la Comunidad
                      </h2>
                    </div>
                  </div>

                  <p className="px-1 text-xs text-zinc-400">
                    {isDirectParticipant
                      ? `${series.title} participa en esta encuesta de la comunidad.`
                      : 'Encuesta destacada de la semana en Tenkai Radar.'}
                  </p>

                  {pollError && (
                    <div className="rounded-xl border border-rose-500/40 bg-rose-500/10 p-3 text-xs text-rose-200">
                      {pollError}
                    </div>
                  )}

                  <PollCard
                    poll={relevantPoll}
                    summary={pollSummaries[relevantPoll.id]}
                    allPool={allPool}
                    extraCoversByMalId={extraCoversByMalId}
                    variant="sidebar"
                    highlightMalId={series.animeMalId}
                    votingPollId={votingPollId}
                    votingOptionId={votingOptionId}
                    onVote={onVotePoll}
                    footerAction={
                      <button
                        type="button"
                        onClick={() => onSelectNavMode('votaciones')}
                        className="inline-flex items-center gap-1 font-semibold text-[#C084FC] transition-colors hover:text-white whitespace-nowrap"
                      >
                        <span>Ver todas las votaciones →</span>
                      </button>
                    }
                  />
                </section>
              );
            })()}
          </aside>
        </div>
      </div>
    </article>
  );
}
