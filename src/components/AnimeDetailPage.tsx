import { FormEvent, useEffect, useState } from 'react';
import { User } from '@supabase/supabase-js';
import {
  BookOpen,
  Check,
  CheckCircle2,
  ExternalLink,
  GitBranch,
  Layers,
  Loader2,
  PencilLine,
  Play,
  Plus,
  Star,
  TrendingUp,
  Tv,
  Users,
} from 'lucide-react';
import { getTenkaiVaultUrl } from '../data/seriesCatalog';
import { fetchFullSeriesDetails } from '../services/anilistApi';
import { fetchMangaCoverWithFallback } from '../services/imageLoader';
import {
  getSeriesNumericKey,
  submitCommunityContribution,
} from '../services/supabaseClient';
import {
  AniListRelationItem,
  AnimeCharacterCredit,
  AnimeSeries,
  AnimeTechnicalInfo,
  StreamingPlatform,
} from '../types/series';
import { getCountdownFromAiringAt } from '../utils/countdown';
import { CoverImage } from './CoverImage';
import { PlatformBadges } from './PlatformBadges';

type CoverMode = 'anime' | 'manga';

interface AnimeDetailPageProps {
  series: AnimeSeries;
  nowMs: number;
  spoilerFreeMode: boolean;
  user: User | null;
  isInWatchlist: boolean;
  userRating: number | null;
  onToggleWatchlist: (series: AnimeSeries) => Promise<void>;
  onSaveRating: (series: AnimeSeries, score: number) => Promise<void>;
  onDeleteRating: (series: AnimeSeries) => Promise<void>;
  onRequireAuth: (message: string) => void;
  onSelectRelatedAnime: (relation: AniListRelationItem) => void;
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

export function AnimeDetailPage({
  series,
  nowMs,
  spoilerFreeMode,
  user,
  isInWatchlist,
  userRating,
  onToggleWatchlist,
  onSaveRating,
  onDeleteRating,
  onRequireAuth,
  onSelectRelatedAnime,
}: AnimeDetailPageProps) {
  const [coverMode, setCoverMode] = useState<CoverMode>('anime');
  const [mangaCoverUrl, setMangaCoverUrl] = useState<string | undefined>(series.mangaCoverUrl);
  const [relations, setRelations] = useState<AniListRelationItem[]>(series.relations || []);
  const [platforms, setPlatforms] = useState<StreamingPlatform[]>(series.platforms || []);
  const [trailerYoutubeId, setTrailerYoutubeId] = useState<string | undefined>(
    series.trailerYoutubeId
  );
  const [trailerPlaying, setTrailerPlaying] = useState(false);
  const [trailerThumbFailed, setTrailerThumbFailed] = useState(false);
  const [technicalInfo, setTechnicalInfo] = useState<AnimeTechnicalInfo | undefined>(undefined);
  const [characters, setCharacters] = useState<AnimeCharacterCredit[]>([]);
  const [loadingDetails, setLoadingDetails] = useState(false);

  // Estado interactivo estilo IMDb (calificación + watchlist)
  const [ratingOpen, setRatingOpen] = useState(false);
  const [hoverRating, setHoverRating] = useState<number>(0);
  const [savingWatchlist, setSavingWatchlist] = useState(false);
  const [savingRating, setSavingRating] = useState(false);
  const [imdbError, setImdbError] = useState<string | null>(null);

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
    setCoverMode('anime');
    setMangaCoverUrl(series.mangaCoverUrl);
    setRelations(series.relations || []);
    setPlatforms(series.platforms || []);
    setTrailerYoutubeId(series.trailerYoutubeId);
    setTrailerPlaying(false);
    setTrailerThumbFailed(false);
    setTechnicalInfo(undefined);
    setCharacters([]);
    setRatingOpen(false);
    setHoverRating(0);
    setImdbError(null);
    setContributionOpen(false);
    setContributionFeedback(null);
    setContributionError(null);
  }, [series.id, series.mangaCoverUrl, series.relations, series.platforms, series.trailerYoutubeId]);

  useEffect(() => {
    const controller = new AbortController();
    setLoadingDetails(true);

    Promise.all([
      fetchFullSeriesDetails(series, controller.signal),
      !series.mangaCoverUrl && series.mangaMalId
        ? fetchMangaCoverWithFallback(series.mangaMalId)
        : Promise.resolve(series.mangaCoverUrl),
    ]).then(([details, fallbackMangaCover]) => {
      if (!controller.signal.aborted) {
        if (details.relations.length > 0) setRelations(details.relations);
        if (details.platforms.length > 0) setPlatforms(details.platforms);
        if (details.trailerYoutubeId) setTrailerYoutubeId(details.trailerYoutubeId);
        if (details.technicalInfo) setTechnicalInfo(details.technicalInfo);
        if (details.characters.length > 0) setCharacters(details.characters);
        const resolvedMangaCover = details.mangaCoverUrl || fallbackMangaCover;
        if (resolvedMangaCover) setMangaCoverUrl(resolvedMangaCover);
        setLoadingDetails(false);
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

  const chronologicalRelations = relations.filter(
    (r) =>
      r.type === 'ANIME' &&
      (r.relationType === 'PREQUEL' ||
        r.relationType === 'SEQUEL' ||
        r.relationType === 'PARENT' ||
        r.relationType === 'SIDE_STORY')
  );

  const mangaAdaptation = relations.find(
    (r) => r.relationType === 'ADAPTATION' && r.type === 'MANGA'
  );

  const synopsis =
    spoilerFreeMode || !series.shortSynopsisSpoiler
      ? series.shortSynopsisSafe
      : series.shortSynopsisSpoiler;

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

  // Etiquetas de la fila inferior izquierda
  const heroPills = Array.from(
    new Set([
      'Japonés',
      technicalInfo?.format === 'MOVIE' ? 'Película' : 'Anime',
      ...series.demographics,
      ...series.genres,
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
    if (!user) {
      onRequireAuth('Inicia sesión para guardar este anime en Tu lista de seguimiento.');
      return;
    }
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
    if (!user) {
      onRequireAuth('Inicia sesión para guardar tu valoración de 1 a 10 estrellas.');
      return;
    }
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
    if (!user) return;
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
    `${series.title} official trailer`
  )}`;

  return (
    <article className="relative min-h-screen bg-[#08080A] pb-16 pt-[76px] sm:pt-[88px]">
      {/* Resplandor ambiental sutil en cabecera sin saturar el texto */}
      {bannerImg && (
        <div aria-hidden="true" className="pointer-events-none absolute inset-x-0 top-[60px] h-[440px] overflow-hidden">
          <img
            src={bannerImg}
            alt=""
            referrerPolicy="no-referrer"
            className="h-full w-full object-cover object-center opacity-[0.14] blur-2xl scale-110"
          />
          <div className="absolute inset-0 bg-gradient-to-b from-[#08080A]/40 via-[#08080A]/80 to-[#08080A]" />
        </div>
      )}

      <div className="relative z-10 mx-auto max-w-[1440px] px-4 sm:px-6 lg:px-10">
        {/* 1. Hero Header IMDb: Título + Metadatos a la izquierda / 3 Métricas a la derecha */}
        <header className="flex flex-col gap-5 pb-6 lg:flex-row lg:items-end lg:justify-between">
          <div className="min-w-0">
            <h1 className="font-display text-3xl md:text-5xl font-bold tracking-tight text-white [text-wrap:balance]">
              {series.title}
            </h1>

            {series.altTitle && series.altTitle !== series.title && (
              <p className="mt-1 text-xs sm:text-sm text-zinc-400">{series.altTitle}</p>
            )}

            <div className="mt-2.5 flex flex-wrap items-center gap-x-2.5 gap-y-1 text-xs sm:text-sm font-medium text-zinc-300 tabular-nums">
              <span>{formatHeaderLabel}</span>
              <span aria-hidden="true" className="text-zinc-600">•</span>
              <span>{yearsLabel}</span>
              <span aria-hidden="true" className="text-zinc-600">•</span>
              <span>{classificationLabel}</span>
              <span aria-hidden="true" className="text-zinc-600">•</span>
              <span>{durationLabel}</span>
            </div>
          </div>

          {/* Derecha: 3 Métricas horizontales estilo IMDb */}
          <div className="flex flex-wrap items-center gap-4 sm:gap-7 shrink-0">
            {/* 1. CALIFICACIÓN */}
            <div className="flex flex-col items-start sm:items-center">
              <span className="text-[11px] font-bold tracking-wider text-zinc-400">
                CALIFICACIÓN
              </span>
              <div className="mt-1 flex min-h-[40px] items-center gap-1.5">
                <Star className="h-5 w-5 fill-amber-400 text-amber-400 shrink-0" />
                <span className="font-mono text-lg sm:text-xl font-bold text-white tabular-nums">
                  {series.malScore.toFixed(1)}
                </span>
                <span className="text-xs text-zinc-400">/ 10</span>
              </div>
            </div>

            {/* 2. TU VALORACIÓN */}
            <div className="flex flex-col items-start sm:items-center">
              <span className="text-[11px] font-bold tracking-wider text-zinc-400">
                TU VALORACIÓN
              </span>
              <button
                type="button"
                onClick={() => setRatingOpen((prev) => !prev)}
                className={`mt-1 inline-flex min-h-[40px] items-center gap-1.5 rounded-lg px-3.5 py-1.5 text-xs sm:text-sm font-bold transition-colors whitespace-nowrap shrink-0 ${
                  userRating !== null
                    ? 'border border-[#9333EA] bg-[#9333EA]/20 text-[#E9D5FF] hover:bg-[#9333EA]/30'
                    : 'bg-[#7C3AED] text-white hover:bg-[#9333EA]'
                }`}
              >
                <Star
                  className={`h-4 w-4 shrink-0 ${
                    userRating !== null ? 'fill-[#A855F7] text-[#A855F7]' : ''
                  }`}
                />
                <span>
                  {userRating !== null ? `${userRating} / 10` : '☆ Calificar'}
                </span>
              </button>
            </div>

            {/* 3. POPULARIDAD */}
            <div className="flex flex-col items-start sm:items-center">
              <span className="text-[11px] font-bold tracking-wider text-zinc-400">
                POPULARIDAD
              </span>
              <div className="mt-1 flex min-h-[40px] items-center gap-1.5">
                <TrendingUp className="h-5 w-5 text-emerald-400 shrink-0" />
                <span className="font-mono text-lg sm:text-xl font-bold text-white tabular-nums">
                  #{popularityRank}
                </span>
              </div>
            </div>
          </div>
        </header>

        {/* Mensajes de error IMDb o Selector de 1 a 10 estrellas */}
        {imdbError && (
          <p className="mb-4 rounded-xl border border-rose-500/40 bg-rose-500/10 px-4 py-2.5 text-xs text-rose-200">
            {imdbError}
          </p>
        )}

        {ratingOpen && (
          <div className="mb-6 rounded-xl border border-[#27272A] bg-[#141519] p-4 sm:p-5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <p className="text-xs sm:text-sm font-semibold text-white">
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
              className="mt-3 flex flex-wrap items-center gap-1.5"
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
                    className={`flex h-10 w-10 items-center justify-center rounded-lg border font-mono text-xs font-bold transition-colors ${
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

            <div className="mt-3 flex flex-wrap items-center justify-between gap-3 text-xs">
              {!user ? (
                <button
                  type="button"
                  onClick={() =>
                    onRequireAuth(
                      'Inicia sesión para guardar tu calificación de 1 a 10 estrellas.'
                    )
                  }
                  className="font-semibold text-[#C084FC] underline underline-offset-4 hover:text-white"
                >
                  Inicia sesión para guardar tu voto en tu cuenta
                </button>
              ) : userRating !== null ? (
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
                  Tu calificación activa recomendaciones personalizadas en el inicio.
                </span>
              )}
            </div>
          </div>
        )}

        {/* 2. Bloque Multimedia Principal (2 Columnas Únicas: ~28% Póster + ~72% Tráiler) */}
        <section
          aria-label="Póster y tráiler oficial"
          className="grid grid-cols-1 gap-4 md:grid-cols-[28fr_72fr] md:items-stretch"
        >
          {/* Columna Izquierda (~28%): Póster vertical con ícono + arriba a la izquierda */}
          <div className="relative mx-auto w-full max-w-[260px] md:max-w-none aspect-[2/3] overflow-hidden rounded-xl border border-white/10 bg-[#141519] shadow-2xl shadow-black">
            <CoverImage
              src={activePosterUrl}
              alt={`${series.title} (${coverMode === 'anime' ? 'Anime' : 'Manga'})`}
              title={series.title}
              formatLabel={coverMode === 'anime' ? 'Anime' : series.mangaBridge.format}
              className="h-full w-full"
            />

            {/* Ícono + en esquina superior izquierda para añadir/quitar de Mi Lista en 1 clic */}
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
              className={`absolute left-2.5 top-2.5 z-20 flex h-11 w-11 items-center justify-center rounded-lg border shadow-lg transition-colors disabled:opacity-60 ${
                isInWatchlist
                  ? 'border-[#C084FC] bg-[#9333EA] text-white hover:bg-[#7C3AED]'
                  : 'border-white/25 bg-black/75 text-white backdrop-blur-sm hover:border-[#9333EA] hover:bg-[#7C3AED]'
              }`}
            >
              {savingWatchlist ? (
                <Loader2 className="h-5 w-5 animate-spin" />
              ) : isInWatchlist ? (
                <Check className="h-5 w-5" />
              ) : (
                <Plus className="h-5 w-5" />
              )}
            </button>
          </div>

          {/* Columna Derecha (~72%): Reproductor del tráiler oficial (sin cajas de Videos ni Fotos) */}
          <div className="relative aspect-video md:aspect-auto md:h-full md:min-h-[360px] w-full overflow-hidden rounded-xl border border-[#27272A] bg-[#141519] shadow-2xl shadow-black">
            {trailerPlaying && validTrailerId ? (
              <iframe
                src={`https://www.youtube-nocookie.com/embed/${validTrailerId}?autoplay=1&rel=0`}
                title={`Tráiler oficial de ${series.title}`}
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
                    className="h-full w-full object-cover object-center"
                  />
                ) : (
                  <div className="h-full w-full bg-gradient-to-br from-[#1b122b] via-[#141519] to-[#08080A]" />
                )}

                <div
                  aria-hidden="true"
                  className="pointer-events-none absolute inset-0 bg-gradient-to-t from-black/85 via-black/35 to-black/25"
                />

                <div className="absolute inset-0 flex flex-col items-center justify-center p-4 text-center">
                  {validTrailerId ? (
                    <button
                      type="button"
                      onClick={() => setTrailerPlaying(true)}
                      className="group inline-flex min-h-[52px] items-center gap-3 rounded-full border border-white/25 bg-black/70 px-6 py-3 text-sm sm:text-base font-bold text-white backdrop-blur-md shadow-2xl transition-all hover:scale-[1.03] hover:border-[#9333EA] hover:bg-[#7C3AED]"
                    >
                      <span className="flex h-8 w-8 items-center justify-center rounded-full bg-[#7C3AED] text-white transition-colors group-hover:bg-white group-hover:text-[#7C3AED]">
                        <Play className="h-4 w-4 fill-current translate-x-[1px]" />
                      </span>
                      <span>▶ Reproducir tráiler</span>
                    </button>
                  ) : (
                    <a
                      href={trailerSearchUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex min-h-[48px] items-center gap-2.5 rounded-full border border-white/20 bg-black/75 px-6 py-3 text-xs sm:text-sm font-bold text-white backdrop-blur-md transition-colors hover:border-[#9333EA] hover:bg-[#7C3AED]"
                    >
                      <Play className="h-4 w-4 fill-current" />
                      <span>▶ Buscar tráiler oficial</span>
                      <ExternalLink className="h-3.5 w-3.5 opacity-80" />
                    </a>
                  )}
                </div>
              </>
            )}
          </div>
        </section>

        {/* 3. Fila Inferior del Hero: Géneros + Sinopsis (Izquierda) | TRANSMISIÓN + Temporadas (Derecha) */}
        <section className="mt-6 grid grid-cols-1 gap-6 border-b border-white/[0.08] pb-8 lg:grid-cols-[1.55fr_1fr] lg:items-start">
          {/* Izquierda: Etiquetas de género/idioma + Estado + Sinopsis + Selector Anime/Tomo */}
          <div className="min-w-0 space-y-4">
            <div className="flex flex-wrap gap-2">
              {heroPills.map((tag) => (
                <span
                  key={tag}
                  className="rounded-full border border-white/15 bg-[#141519] px-3.5 py-1.5 text-xs font-medium text-zinc-200"
                >
                  {tag}
                </span>
              ))}
            </div>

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
            </div>

            <p className="max-w-3xl text-sm sm:text-base leading-relaxed text-zinc-300">
              {synopsis}
            </p>

            {/* Controles rápidos: Alternar portada Anime / Tomo Manga */}
            <div className="flex flex-wrap items-center gap-2 pt-1">
              <div
                role="group"
                aria-label="Alternar portada entre Anime y Tomo del Manga"
                className="inline-flex rounded-xl border border-[#27272A] bg-[#141519] p-1"
              >
                <button
                  type="button"
                  onClick={() => setCoverMode('anime')}
                  className={`inline-flex min-h-[40px] items-center justify-center gap-1.5 rounded-lg px-3.5 py-1.5 text-xs font-semibold transition-colors ${
                    coverMode === 'anime'
                      ? 'bg-[#7C3AED] text-white'
                      : 'text-zinc-400 hover:text-white'
                  }`}
                >
                  <Tv className="h-3.5 w-3.5 shrink-0" />
                  <span>Portada Anime</span>
                </button>
                <button
                  type="button"
                  onClick={() => setCoverMode('manga')}
                  disabled={loadingDetails && !mangaCoverUrl}
                  className={`inline-flex min-h-[40px] items-center justify-center gap-1.5 rounded-lg px-3.5 py-1.5 text-xs font-semibold transition-colors ${
                    coverMode === 'manga'
                      ? 'bg-[#9333EA] text-white'
                      : 'text-zinc-400 hover:text-white'
                  }`}
                >
                  <Layers className="h-3.5 w-3.5 shrink-0" />
                  <span>{loadingDetails && !mangaCoverUrl ? 'Cargando...' : 'Tomo Manga'}</span>
                </button>
              </div>
            </div>
          </div>

          {/* Derecha: TRANSMISIÓN (insignias estáticas sin enlaces + temporadas disponibles abajo) */}
          <div className="min-w-0">
            <PlatformBadges
              platforms={platforms}
              loading={loadingDetails}
              titleLabel="TRANSMISIÓN"
              seasonsSummary={seasonsSummary}
            />
          </div>
        </section>

        {/* Secciones Inferiores Integradas */}
        <div className="mt-10 space-y-12">
          {/* Ficha Técnica y Personajes Principales (estilo IMDb) */}
          <section aria-labelledby="section-technical-cast" className="space-y-5">
            <div className="flex items-center justify-between gap-2">
              <h2
                id="section-technical-cast"
                className="flex items-center gap-2.5 font-display text-xl sm:text-2xl font-bold text-white"
              >
                <Users className="h-5 w-5 text-[#9333EA]" />
                <span>Ficha Técnica y Personajes Principales</span>
              </h2>
              {loadingDetails && <Loader2 className="h-4 w-4 animate-spin text-[#9333EA]" />}
            </div>

            <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
              <div className="rounded-xl border border-[#27272A] bg-[#141519] p-4">
                <p className="text-[11px] font-medium text-zinc-400">Estudio</p>
                <p className="mt-1 font-display text-sm sm:text-base font-bold text-white truncate">
                  {technicalInfo?.studios?.length
                    ? technicalInfo.studios.join(', ')
                    : loadingDetails
                    ? 'Cargando...'
                    : 'Por confirmar'}
                </p>
              </div>
              <div className="rounded-xl border border-[#27272A] bg-[#141519] p-4">
                <p className="text-[11px] font-medium text-zinc-400">Formato</p>
                <p className="mt-1 font-display text-sm sm:text-base font-bold text-white">
                  {technicalInfo?.format
                    ? FORMAT_TECH_ES[technicalInfo.format] || technicalInfo.format
                    : 'Serie TV'}
                </p>
              </div>
              <div className="rounded-xl border border-[#27272A] bg-[#141519] p-4">
                <p className="text-[11px] font-medium text-zinc-400">Duración</p>
                <p className="mt-1 font-mono text-sm sm:text-base font-bold text-white tabular-nums">
                  {technicalInfo?.durationMinutes
                    ? `${technicalInfo.durationMinutes} min / ep`
                    : '24 min aprox.'}
                </p>
              </div>
              <div className="rounded-xl border border-[#27272A] bg-[#141519] p-4">
                <p className="text-[11px] font-medium text-zinc-400">Año de estreno</p>
                <p className="mt-1 font-mono text-sm sm:text-base font-bold text-white tabular-nums">
                  {technicalInfo?.startYear ?? technicalInfo?.seasonYear ?? '—'}
                </p>
              </div>
            </div>

            {characters.length > 0 && (
              <div className="flex gap-3.5 overflow-x-auto pb-2 snap-x snap-mandatory scrollbar-none">
                {characters.map((char) => (
                  <div
                    key={char.id}
                    className="flex w-[225px] sm:w-[245px] shrink-0 snap-start items-center gap-3 rounded-xl border border-[#27272A] bg-[#141519] p-3"
                  >
                    <div className="aspect-[2/3] w-14 shrink-0 overflow-hidden rounded-lg bg-zinc-900">
                      <CoverImage
                        src={char.imageUrl}
                        alt={char.name}
                        title={char.name}
                        className="h-full w-full"
                      />
                    </div>
                    <div className="min-w-0 flex-1">
                      <span className="text-[10px] font-bold tracking-wide text-[#C084FC]">
                        {ROLE_LABEL_ES[char.role] || 'Reparto'}
                      </span>
                      <p className="mt-0.5 font-display text-xs sm:text-sm font-bold text-white line-clamp-1">
                        {char.name}
                      </p>
                      <p className="mt-1 text-[11px] text-zinc-400 truncate">
                        Voz: <span className="text-zinc-200">{char.voiceActorName || 'Japonés'}</span>
                      </p>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </section>

          {/* 1. Puente Anime -> Manga (Lore) */}
          <section aria-labelledby="section-manga-bridge" className="space-y-4">
            <div className="flex flex-wrap items-end justify-between gap-3">
              <div>
                <h2
                  id="section-manga-bridge"
                  className="font-display text-xl sm:text-2xl font-bold text-white"
                >
                  Puente Anime → Manga
                </h2>
                <p className="mt-1 text-xs sm:text-sm text-zinc-400">
                  Continuar leyendo en{' '}
                  <span className="font-mono font-semibold text-[#C084FC]">
                    {series.isCurated
                      ? `${series.mangaBridge.volumeLabel} · ${series.mangaBridge.chapterLabel}`
                      : mangaAdaptation
                      ? mangaAdaptation.title
                      : series.mangaBridge.volumeLabel}
                  </span>
                </p>
              </div>
            </div>

            <div className="overflow-x-auto rounded-xl border border-white/[0.06] bg-[#121216]">
              <table className="w-full min-w-[460px] text-left text-xs sm:text-sm">
                <thead>
                  <tr className="border-b border-white/[0.08] text-zinc-400">
                    <th className="px-4 py-3.5 font-medium">Temporada / Arco</th>
                    <th className="px-4 py-3.5 font-medium">Episodios</th>
                    <th className="px-4 py-3.5 font-medium text-right">Continuar en (Tomo y Cap.)</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-white/[0.05]">
                  {series.isCurated ? (
                    series.mangaBridge.rows.map((row, idx) => (
                      <tr key={idx} className="hover:bg-white/[0.02]">
                        <td className="px-4 py-3.5 font-medium text-white">
                          {spoilerFreeMode && row.spoilerSafeSeason
                            ? row.spoilerSafeSeason
                            : row.season}
                        </td>
                        <td className="px-4 py-3.5 font-mono text-zinc-300 tabular-nums">
                          {row.episodes}
                        </td>
                        <td className="px-4 py-3.5 text-right font-mono font-semibold text-[#C084FC] tabular-nums">
                          {row.readFrom}
                        </td>
                      </tr>
                    ))
                  ) : (
                    <tr>
                      <td className="px-4 py-4 font-medium text-white">
                        {mangaAdaptation ? mangaAdaptation.title : series.title}
                      </td>
                      <td className="px-4 py-4 font-mono text-zinc-300 tabular-nums">
                        {series.mangaBridge.totalEpisodes
                          ? `Ep. 1 – ${series.mangaBridge.totalEpisodes}`
                          : 'En emisión'}
                      </td>
                      <td className="px-4 py-4 text-right font-mono font-semibold text-[#C084FC] tabular-nums">
                        {mangaAdaptation ? mangaAdaptation.format : 'Manga'}
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>

            {/* Único embudo de conversión hacia Tenkai Vault */}
            <div className="pt-1">
              <a
                href={getTenkaiVaultUrl(mangaAdaptation?.title || series.title)}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex min-h-[48px] w-full sm:w-auto items-center justify-center gap-2.5 rounded-xl bg-[#7C3AED] px-6 py-3 text-sm font-semibold text-white transition-colors hover:bg-[#9333EA]"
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

          {/* 2. Guía de Relleno */}
          <section aria-labelledby="section-filler-guide" className="space-y-4">
            <h2
              id="section-filler-guide"
              className="font-display text-xl sm:text-2xl font-bold text-white"
            >
              Guía de Relleno
            </h2>

            <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
              <div className="rounded-xl border border-white/[0.06] bg-[#121216] p-5">
                <div className="mb-3 flex items-center justify-between font-mono text-xs sm:text-sm font-semibold tabular-nums">
                  <span className="text-emerald-400">
                    {series.fillerGuide.canonPercentage}% Canon
                  </span>
                  <span className="text-zinc-400">
                    {series.fillerGuide.fillerPercentage}% Relleno
                  </span>
                </div>

                <div className="flex h-3 w-full overflow-hidden rounded-full bg-[#08080A]">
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
              </div>

              <div className="rounded-xl border border-white/[0.06] bg-[#121216] p-5">
                <p className="mb-3 text-xs font-medium text-zinc-400">Episodios saltables</p>

                {series.fillerGuide.skippableEpisodes.length === 0 ? (
                  <p className="font-mono text-sm font-semibold text-emerald-400">
                    0 episodios de relleno · Canon 100%
                  </p>
                ) : (
                  <div className="flex flex-wrap gap-2">
                    {series.fillerGuide.skippableEpisodes.map((ep) => (
                      <span
                        key={ep}
                        className="rounded-md bg-[#08080A] px-2.5 py-1 font-mono text-xs text-rose-300 tabular-nums"
                      >
                        {ep}
                      </span>
                    ))}
                  </div>
                )}
              </div>
            </div>
          </section>

          {/* 3. Orden de la Historia (Precuelas / Secuelas) */}
          <section aria-labelledby="section-story-order" className="space-y-4">
            <div className="flex items-center justify-between gap-2">
              <h2
                id="section-story-order"
                className="flex items-center gap-2.5 font-display text-xl sm:text-2xl font-bold text-white"
              >
                <GitBranch className="h-5 w-5 text-[#9333EA]" />
                <span>Orden de la Historia (Precuelas y Secuelas)</span>
              </h2>
              {loadingDetails && <Loader2 className="h-4 w-4 animate-spin text-[#9333EA]" />}
            </div>

            {chronologicalRelations.length === 0 ? (
              <p className="rounded-xl border border-white/[0.06] bg-[#121216] p-5 text-xs sm:text-sm text-zinc-400">
                {loadingDetails
                  ? 'Consultando relaciones cronológicas en AniList...'
                  : 'Serie principal autoconclusiva o sin precuelas/secuelas directas registradas.'}
              </p>
            ) : (
              <div className="flex gap-3.5 overflow-x-auto pb-2 snap-x snap-mandatory scrollbar-none">
                {chronologicalRelations.map((rel) => (
                  <button
                    key={`${rel.relationType}-${rel.id}`}
                    type="button"
                    onClick={() => onSelectRelatedAnime(rel)}
                    className="group flex w-[235px] sm:w-[260px] shrink-0 snap-start items-center gap-3 rounded-xl border border-white/[0.06] bg-[#121216] p-3 text-left transition-colors hover:border-[#9333EA]/60 hover:bg-[#1a1a22] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#8B5CF6]"
                  >
                    <div className="aspect-[2/3] w-14 shrink-0 overflow-hidden rounded-lg bg-zinc-900">
                      <CoverImage
                        src={rel.coverUrl}
                        alt={rel.title}
                        title={rel.title}
                        className="h-full w-full"
                      />
                    </div>
                    <div className="min-w-0 flex-1">
                      <span className="text-[10px] font-bold tracking-wide text-[#C084FC]">
                        {RELATION_LABEL_ES[rel.relationType]} · {rel.format}
                      </span>
                      <p className="mt-1 text-xs sm:text-sm font-semibold text-white group-hover:text-[#C084FC] line-clamp-2">
                        {rel.title}
                      </p>
                    </div>
                  </button>
                ))}
              </div>
            )}
          </section>

          {/* 4. Contribuye a Tenkai Radar */}
          <section aria-labelledby="section-contributions" className="pt-2">
            <div className="rounded-2xl border border-[#27272A] bg-[#141519] p-5 sm:p-6">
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
                  <span>Editar / Aportar dato del manga o relleno</span>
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
      </div>
    </article>
  );
}
