import { useEffect, useState } from 'react';
import {
  ArrowLeft,
  BookOpen,
  ExternalLink,
  GitBranch,
  Layers,
  Loader2,
  Star,
  Tv,
} from 'lucide-react';
import { getTenkaiVaultUrl } from '../data/seriesCatalog';
import { fetchFullSeriesDetails } from '../services/anilistApi';
import { fetchMangaCoverWithFallback } from '../services/imageLoader';
import { AniListRelationItem, AnimeSeries, StreamingPlatform } from '../types/series';
import { getCountdownFromAiringAt } from '../utils/countdown';
import { CoverImage } from './CoverImage';
import { PlatformBadges } from './PlatformBadges';

type CoverMode = 'anime' | 'manga';

interface AnimeDetailPageProps {
  series: AnimeSeries;
  nowMs: number;
  spoilerFreeMode: boolean;
  onBack: () => void;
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

export function AnimeDetailPage({
  series,
  nowMs,
  spoilerFreeMode,
  onBack,
  onSelectRelatedAnime,
}: AnimeDetailPageProps) {
  const [coverMode, setCoverMode] = useState<CoverMode>('anime');
  const [mangaCoverUrl, setMangaCoverUrl] = useState<string | undefined>(series.mangaCoverUrl);
  const [relations, setRelations] = useState<AniListRelationItem[]>(series.relations || []);
  const [platforms, setPlatforms] = useState<StreamingPlatform[]>(series.platforms || []);
  const [loadingDetails, setLoadingDetails] = useState(false);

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
  }, [series.id, series.mangaCoverUrl, series.relations, series.platforms]);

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
        const resolvedMangaCover = details.mangaCoverUrl || fallbackMangaCover;
        if (resolvedMangaCover) setMangaCoverUrl(resolvedMangaCover);
        setLoadingDetails(false);
      }
    });

    return () => controller.abort();
  }, [series]);

  const activePosterUrl =
    coverMode === 'manga' ? mangaCoverUrl || series.coverUrl : series.coverUrl;
  const hasRealBackdrop = Boolean(series.backdropUrl && series.backdropUrl !== series.coverUrl);
  const bannerImg = series.backdropUrl || series.coverUrl;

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

  return (
    <article className="min-h-screen bg-[#08080A] pb-16">
      {/* Banner panorámico de cabecera (220px móvil / 360px escritorio) */}
      <div className="relative mt-[60px] h-[220px] md:h-[360px] w-full overflow-hidden bg-[#121216]">
        {bannerImg ? (
          <img
            src={bannerImg}
            alt=""
            aria-hidden="true"
            referrerPolicy="no-referrer"
            className={`h-full w-full object-cover object-center ${
              hasRealBackdrop ? 'opacity-65' : 'opacity-35 blur-md scale-110'
            }`}
          />
        ) : (
          <div className="h-full w-full bg-gradient-to-br from-[#18122B] via-[#08080A] to-[#121216]" />
        )}

        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 bg-gradient-to-t from-[#08080A] via-[#08080A]/55 to-black/50"
        />

        {/* Barra superior de regreso */}
        <div className="absolute inset-x-0 top-0 z-20 mx-auto max-w-[1440px] px-4 pt-4 sm:px-6 lg:px-10">
          <button
            type="button"
            onClick={onBack}
            className="inline-flex min-h-[44px] items-center gap-2 rounded-lg border border-white/15 bg-[#08080A]/75 px-4 py-2 text-xs sm:text-sm font-semibold text-white backdrop-blur-md transition-colors hover:border-[#9333EA] hover:bg-[#121216]"
          >
            <ArrowLeft className="h-4 w-4 shrink-0" />
            <span>Volver al inicio</span>
          </button>
        </div>
      </div>

      {/* Bloque Principal (2 columnas en escritorio / apilado limpio en móvil) */}
      <div className="relative z-20 mx-auto max-w-[1440px] px-4 sm:px-6 lg:px-10">
        <div className="-mt-20 md:-mt-32 grid grid-cols-1 gap-6 md:grid-cols-[256px_1fr] md:gap-8 lg:gap-10 items-start">
          {/* Columna Izquierda: Póster nítido + Selector Anime / Tomo Manga */}
          <div className="flex flex-col items-center md:items-start">
            <div className="w-40 mx-auto md:w-64 md:mx-0 aspect-[2/3] overflow-hidden rounded-xl border border-white/10 bg-[#121216] shadow-2xl shadow-black">
              <CoverImage
                src={activePosterUrl}
                alt={`${series.title} (${coverMode === 'anime' ? 'Anime' : 'Manga'})`}
                title={series.title}
                formatLabel={coverMode === 'anime' ? 'Anime' : series.mangaBridge.format}
                className="h-full w-full"
              />
            </div>

            <div
              role="group"
              aria-label="Alternar portada entre Anime y Tomo del Manga"
              className="mt-3.5 inline-flex w-full max-w-[256px] rounded-xl border border-white/10 bg-[#121216] p-1"
            >
              <button
                type="button"
                onClick={() => setCoverMode('anime')}
                className={`inline-flex min-h-[40px] flex-1 items-center justify-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold transition-colors ${
                  coverMode === 'anime'
                    ? 'bg-[#7C3AED] text-white'
                    : 'text-zinc-400 hover:text-white'
                }`}
              >
                <Tv className="h-3.5 w-3.5 shrink-0" />
                <span>Anime</span>
              </button>
              <button
                type="button"
                onClick={() => setCoverMode('manga')}
                disabled={loadingDetails && !mangaCoverUrl}
                className={`inline-flex min-h-[40px] flex-1 items-center justify-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold transition-colors ${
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

          {/* Columna Derecha: Título, estado real, puntuación, géneros, sinopsis y plataformas */}
          <div className="min-w-0 space-y-5 md:pt-8">
            <div>
              <div className="flex flex-wrap items-center justify-center md:justify-start gap-2.5 text-xs sm:text-sm font-semibold">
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

                <span className="text-zinc-600" aria-hidden="true">•</span>

                <span className="inline-flex items-center gap-1 font-mono text-amber-400 tabular-nums">
                  <Star className="h-3.5 w-3.5 fill-current" />
                  {series.malScore}
                </span>

                {series.mangaBridge.totalEpisodes && (
                  <>
                    <span className="text-zinc-600" aria-hidden="true">•</span>
                    <span className="font-mono text-zinc-300 tabular-nums">
                      {series.mangaBridge.totalEpisodes} episodios
                    </span>
                  </>
                )}

                {countdown && (
                  <>
                    <span className="text-zinc-600" aria-hidden="true">•</span>
                    <span className="font-mono text-emerald-300 tabular-nums">
                      Ep. {series.nextAiringEpisode?.episode} en {countdown.medium} ({countdown.localFullDateLabel})
                    </span>
                  </>
                )}
              </div>

              <h1 className="mt-2 text-center md:text-left font-display text-2xl sm:text-4xl lg:text-5xl font-extrabold tracking-tight text-white [text-wrap:balance]">
                {series.title}
              </h1>

              {series.altTitle && series.altTitle !== series.title && (
                <p className="mt-1 text-center md:text-left text-xs sm:text-sm text-zinc-400">
                  {series.altTitle}
                </p>
              )}

              {/* Géneros en píldoras compactas */}
              {series.genres.length > 0 && (
                <div className="mt-3.5 flex flex-wrap justify-center md:justify-start gap-2">
                  {series.genres.map((genre) => (
                    <span
                      key={genre}
                      className="rounded-full border border-white/[0.08] bg-[#121216] px-3 py-1 text-xs font-medium text-zinc-200"
                    >
                      {genre}
                    </span>
                  ))}
                </div>
              )}
            </div>

            <p className="max-w-3xl text-sm sm:text-base leading-relaxed text-zinc-300">
              {synopsis}
            </p>

            {/* Sección "Disponible oficialmente en:" (estática, sin enlaces externos) */}
            <PlatformBadges platforms={platforms} loading={loadingDetails} />
          </div>
        </div>

        {/* Secciones Inferiores Integradas en flujo vertical limpio */}
        <div className="mt-12 space-y-12 border-t border-white/[0.06] pt-10">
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
        </div>
      </div>
    </article>
  );
}
