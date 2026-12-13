import { Bookmark, BookOpen, Check, Star } from 'lucide-react';
import { AnimeSeries } from '../types/series';
import { getCountdownFromAiringAt } from '../utils/countdown';
import { CoverImage } from './CoverImage';

interface SeriesCardProps {
  series: AnimeSeries;
  nowMs: number;
  showCountdown?: boolean;
  variant?: 'carousel' | 'grid';
  isInWatchlist?: boolean;
  userRating?: number | null;
  rankNumber?: number;
  onToggleWatchlist?: (series: AnimeSeries) => void;
  onOpenDetail: (series: AnimeSeries) => void;
}

export function SeriesCard({
  series,
  nowMs,
  showCountdown = false,
  variant = 'carousel',
  isInWatchlist = false,
  userRating = null,
  rankNumber,
  onToggleWatchlist,
  onOpenDetail,
}: SeriesCardProps) {
  const isReleasing = series.status === 'RELEASING';
  const isUpcoming = series.status === 'NOT_YET_RELEASED';

  const countdown =
    showCountdown && isReleasing && series.nextAiringEpisode?.airingAt
      ? getCountdownFromAiringAt(series.nextAiringEpisode.airingAt, nowMs)
      : null;

  const widthClass =
    variant === 'grid'
      ? 'w-full'
      : 'w-[155px] sm:w-[185px] lg:w-[205px] shrink-0 snap-start';

  return (
    <article
      className={`group flex flex-col overflow-hidden rounded-xl border border-[#27272A]/85 bg-[#141519] transition-colors duration-150 hover:border-zinc-700 ${widthClass}`}
    >
      {/* Póster vertical estricto aspect-[2/3] */}
      <div className="relative aspect-[2/3] w-full overflow-hidden bg-[#121216]">
        <button
          type="button"
          onClick={() => onOpenDetail(series)}
          aria-label={`Abrir guía de ${series.title}`}
          className="block h-full w-full text-left focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#8B5CF6]"
        >
          <CoverImage
            src={series.coverUrl}
            alt={series.title}
            title={series.title}
            formatLabel={series.mangaBridge.format}
            className="h-full w-full transition-transform duration-300 ease-out group-hover:scale-105"
          />

          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 bg-gradient-to-t from-black/80 via-transparent to-black/25 opacity-0 transition-opacity duration-200 group-hover:opacity-100"
          />
        </button>

        {/* Cinta interactiva estilo IMDb (+ Mi Lista) en esquina superior izquierda */}
        {onToggleWatchlist && (
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              onToggleWatchlist(series);
            }}
            aria-label={
              isInWatchlist
                ? `Quitar ${series.title} de Mi Lista`
                : `Agregar ${series.title} a Mi Lista`
            }
            title={isInWatchlist ? 'En Mi Lista' : 'Agregar a Mi Lista'}
            className={`absolute left-0 top-0 z-20 flex h-9 w-8 items-center justify-center rounded-br-lg border-b border-r transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white ${
              isInWatchlist
                ? 'border-[#9333EA] bg-[#7C3AED] text-white'
                : 'border-white/10 bg-[#08080A]/80 text-zinc-200 hover:border-[#9333EA] hover:bg-[#7C3AED] hover:text-white'
            }`}
          >
            {isInWatchlist ? (
              <Check className="h-4 w-4" />
            ) : (
              <Bookmark className="h-3.5 w-3.5" />
            )}
          </button>
        )}

        {/* Posición Top 10 discreta (si aplica) */}
        {rankNumber !== undefined && (
          <div className="pointer-events-none absolute right-2 top-2 z-10 rounded-md bg-[#08080A]/90 px-2 py-0.5 font-mono text-xs font-extrabold text-[#C084FC] backdrop-blur-sm tabular-nums">
            #{rankNumber}
          </div>
        )}

        {/* Estado real en la esquina inferior izquierda */}
        {countdown ? (
          <div className="pointer-events-none absolute bottom-2 left-2 z-10 rounded bg-[#08080A]/88 px-2 py-0.5 backdrop-blur-sm">
            <span className="font-mono text-[10px] font-semibold text-emerald-400 tabular-nums">
              Ep.{series.nextAiringEpisode?.episode} · {countdown.compact}
            </span>
          </div>
        ) : isUpcoming ? (
          <div className="pointer-events-none absolute bottom-2 left-2 z-10 rounded bg-[#08080A]/88 px-2 py-0.5 backdrop-blur-sm">
            <span className="text-[10px] font-semibold text-amber-300">Próximo</span>
          </div>
        ) : showCountdown && !isReleasing ? (
          <div className="pointer-events-none absolute bottom-2 left-2 z-10 rounded bg-[#08080A]/88 px-2 py-0.5 backdrop-blur-sm">
            <span className="text-[10px] font-semibold text-zinc-300">Finalizado</span>
          </div>
        ) : null}
      </div>

      {/* Cuerpo estilo ficha IMDb compacta */}
      <div className="flex flex-1 flex-col justify-between p-3">
        <div>
          <div className="flex items-center justify-between gap-2 text-xs text-zinc-400 tabular-nums">
            <span className="inline-flex items-center gap-1 font-mono font-bold text-white">
              <Star className="h-3.5 w-3.5 fill-amber-400 text-amber-400 shrink-0" />
              {series.malScore.toFixed(1)}
            </span>
            {userRating !== null ? (
              <span className="font-mono text-[11px] font-bold text-[#C084FC]">
                Tú: ★{userRating}
              </span>
            ) : (
              <span className="text-[11px] text-zinc-500 truncate">
                {series.isCurated
                  ? series.mangaBridge.format
                  : series.status === 'RELEASING'
                  ? 'En emisión'
                  : 'Anime'}
              </span>
            )}
          </div>

          <button
            type="button"
            onClick={() => onOpenDetail(series)}
            className="mt-1.5 block w-full text-left focus-visible:outline-none"
          >
            <h3 className="h-[2.5rem] font-display text-sm leading-[1.25rem] font-semibold text-zinc-100 transition-colors group-hover:text-white line-clamp-2">
              {series.title}
            </h3>
          </button>
        </div>

        <button
          type="button"
          onClick={() => onOpenDetail(series)}
          className="mt-3 inline-flex min-h-[34px] w-full items-center justify-center gap-1.5 rounded-lg bg-[#23252B] px-2.5 text-[11px] font-semibold text-[#E9D5FF] transition-colors hover:bg-[#7C3AED] hover:text-white"
        >
          <BookOpen className="h-3.5 w-3.5 shrink-0" />
          <span className="truncate">
            {series.isCurated
              ? `${series.mangaBridge.volumeLabel} · ${series.mangaBridge.chapterLabel}`
              : 'Ver Ficha'}
          </span>
        </button>
      </div>
    </article>
  );
}
