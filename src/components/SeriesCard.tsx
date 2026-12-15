import { Bookmark, BookOpen, Check, ChevronRight, Star } from 'lucide-react';
import { translateGenresToEs } from '../services/anilistApi';
import { AnimeSeries } from '../types/series';
import { getCountdownFromAiringAt } from '../utils/countdown';
import { CoverImage } from './CoverImage';

interface SeriesCardProps {
  series: AnimeSeries;
  nowMs: number;
  showCountdown?: boolean;
  variant?: 'carousel' | 'grid' | 'list';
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

  const genresEs = translateGenresToEs(series.genres).slice(0, 2);

  if (variant === 'list') {
    return (
      <article
        onClick={() => onOpenDetail(series)}
        className="group flex cursor-pointer items-center gap-3.5 sm:gap-4 rounded-2xl border border-white/[0.07] bg-[#13141A] p-3 sm:p-3.5 shadow-[0_6px_20px_-12px_rgba(0,0,0,0.75)] transition-[transform,border-color,background-color,box-shadow] duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] hover:-translate-y-0.5 hover:border-[#9333EA]/65 hover:bg-[#171822] hover:shadow-[0_16px_32px_-14px_rgba(124,58,237,0.38)] active:translate-y-0 motion-reduce:hover:translate-y-0"
      >
        <button
          type="button"
          onClick={(e) => {
            e.stopPropagation();
            onOpenDetail(series);
          }}
          aria-label={`Abrir detalles de ${series.title}`}
          className="aspect-[2/3] w-14 sm:w-16 shrink-0 overflow-hidden rounded-xl bg-[#0E0F14] ring-1 ring-white/10 transition-all duration-300 group-hover:ring-[#9333EA]/50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#9333EA]"
        >
          <CoverImage
            src={series.coverUrl}
            alt={series.title}
            title={series.title}
            formatLabel={series.mangaBridge.format}
            className="h-full w-full"
            imgClassName="group-hover:scale-[1.08] motion-reduce:group-hover:scale-100"
          />
        </button>

        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1 text-xs text-zinc-400">
            {rankNumber !== undefined && (
              <span className="font-mono font-extrabold text-[#C084FC]">#{rankNumber}</span>
            )}
            <span className="inline-flex items-center gap-1 font-mono font-bold text-white tabular-nums">
              <Star className="h-3.5 w-3.5 fill-amber-400 text-amber-400 shrink-0" />
              {series.malScore.toFixed(1)}
            </span>
            {userRating !== null && (
              <span className="font-mono text-[11px] font-bold text-[#C084FC]">
                Tú: ★{userRating}
              </span>
            )}
            {countdown ? (
              <span className="inline-flex items-center gap-1.5 font-mono text-[11px] font-semibold text-emerald-400 tabular-nums">
                <span className="h-1.5 w-1.5 rounded-full bg-emerald-400" />
                Ep.{series.nextAiringEpisode?.episode} · {countdown.compact}
              </span>
            ) : isUpcoming ? (
              <span className="text-[11px] font-semibold text-amber-300">Próximo</span>
            ) : (
              <span className="text-[11px] text-zinc-400">
                {isReleasing ? 'En emisión' : 'Finalizado'}
              </span>
            )}
          </div>

          <h3 className="mt-1 font-display text-sm sm:text-base font-bold text-zinc-100 transition-colors duration-200 group-hover:text-[#E9D5FF] truncate">
            {series.title}
          </h3>

          <p className="mt-0.5 flex items-center gap-1.5 text-xs text-zinc-400 truncate">
            {series.isCurated ? (
              <span className="inline-flex items-center gap-1 font-medium text-[#C084FC]">
                <BookOpen className="h-3.5 w-3.5 shrink-0" />
                <span>
                  {series.mangaBridge.volumeLabel} · {series.mangaBridge.chapterLabel}
                </span>
              </span>
            ) : (
              <span>{genresEs.join(' · ') || 'Anime'}</span>
            )}
            {series.isCurated && genresEs.length > 0 && (
              <>
                <span aria-hidden="true" className="text-zinc-600">·</span>
                <span className="truncate">{genresEs.join(' · ')}</span>
              </>
            )}
          </p>
        </div>

        <div className="flex shrink-0 items-center gap-2">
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
              className={`flex h-9 w-9 items-center justify-center rounded-xl border transition-all duration-200 hover:scale-105 active:scale-95 ${
                isInWatchlist
                  ? 'border-[#9333EA] bg-[#7C3AED] text-white'
                  : 'border-white/10 bg-[#08080A]/80 text-zinc-300 hover:border-[#9333EA] hover:text-white'
              }`}
            >
              {isInWatchlist ? <Check className="h-4 w-4" /> : <Bookmark className="h-3.5 w-3.5" />}
            </button>
          )}
          <ChevronRight className="h-4 w-4 text-zinc-500 transition-transform duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] group-hover:translate-x-1 group-hover:text-[#C084FC]" />
        </div>
      </article>
    );
  }

  const widthClass =
    variant === 'grid'
      ? 'w-full'
      : 'w-[156px] sm:w-[186px] lg:w-[206px] shrink-0 snap-start';

  return (
    <article
      onClick={() => onOpenDetail(series)}
      className={`group relative flex cursor-pointer flex-col overflow-hidden rounded-2xl border border-white/[0.07] bg-[#13141A] shadow-[0_8px_24px_-14px_rgba(0,0,0,0.85)] will-change-transform transition-[transform,border-color,background-color,box-shadow] duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] hover:-translate-y-1.5 hover:border-[#9333EA]/70 hover:bg-[#171822] hover:shadow-[0_22px_40px_-14px_rgba(124,58,237,0.48),0_0_0_1px_rgba(147,51,234,0.2)] active:translate-y-0 active:scale-[0.99] motion-reduce:hover:translate-y-0 motion-reduce:active:scale-100 ${widthClass}`}
    >
      {/* Póster vertical aspect-[2/3] con zoom suave en la portada y brillo sutil */}
      <div className="relative aspect-[2/3] w-full overflow-hidden bg-[#0E0F14]">
        <button
          type="button"
          onClick={(e) => {
            e.stopPropagation();
            onOpenDetail(series);
          }}
          aria-label={`Abrir detalles de ${series.title}`}
          className="block h-full w-full text-left focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-[#9333EA]"
        >
          <CoverImage
            src={series.coverUrl}
            alt={series.title}
            title={series.title}
            formatLabel={series.mangaBridge.format}
            className="h-full w-full"
            imgClassName="group-hover:scale-[1.08] motion-reduce:group-hover:scale-100"
          />

          {/* Degradado suave inferior permanente para legibilidad impecable */}
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 z-10 bg-gradient-to-t from-[#08080A]/92 via-[#08080A]/15 to-black/20 transition-opacity duration-300"
          />
          {/* Destello vítreo sutil que aparece al pasar el cursor */}
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 z-10 bg-gradient-to-tr from-transparent via-white/[0.04] to-[#C084FC]/[0.12] opacity-0 transition-opacity duration-500 ease-out group-hover:opacity-100"
          />
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 z-10 ring-1 ring-inset ring-white/[0.06] transition-all duration-300 group-hover:ring-[#C084FC]/25"
          />
        </button>

        {/* Botón Mi Lista en esquina superior izquierda con vidrio translúcido */}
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
            className={`absolute left-2 top-2 z-20 flex h-8 w-8 items-center justify-center rounded-xl border backdrop-blur-md transition-all duration-200 hover:scale-105 active:scale-95 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white ${
              isInWatchlist
                ? 'border-[#C084FC]/70 bg-[#7C3AED] text-white shadow-md shadow-[#7C3AED]/40'
                : 'border-white/15 bg-[#08080A]/70 text-zinc-200 hover:border-[#9333EA] hover:bg-[#7C3AED] hover:text-white'
            }`}
          >
            {isInWatchlist ? (
              <Check className="h-4 w-4" />
            ) : (
              <Bookmark className="h-3.5 w-3.5" />
            )}
          </button>
        )}

        {/* Posición Ranking si aplica */}
        {rankNumber !== undefined && (
          <div className="pointer-events-none absolute right-2 top-2 z-10 rounded-lg border border-white/10 bg-[#08080A]/80 px-2 py-0.5 font-mono text-[11px] font-extrabold text-[#D8B4FE] backdrop-blur-md tabular-nums transition-transform duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] group-hover:scale-105">
            #{rankNumber}
          </div>
        )}

        {/* Fila inferior sobre el póster: Estado/Cuenta regresiva + Nota */}
        <div className="pointer-events-none absolute inset-x-2.5 bottom-2.5 z-10 flex items-end justify-between gap-2 transition-transform duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] group-hover:-translate-y-0.5 motion-reduce:group-hover:translate-y-0">
          <div className="min-w-0">
            {countdown ? (
              <span className="inline-flex items-center gap-1.5 rounded-md bg-[#08080A]/80 px-2 py-0.5 font-mono text-[10px] font-semibold text-emerald-300 backdrop-blur-md tabular-nums">
                <span className="h-1.5 w-1.5 rounded-full bg-emerald-400" />
                Ep.{series.nextAiringEpisode?.episode} · {countdown.compact}
              </span>
            ) : isUpcoming ? (
              <span className="inline-block rounded-md bg-[#08080A]/80 px-2 py-0.5 text-[10px] font-semibold text-amber-300 backdrop-blur-md">
                Próximo
              </span>
            ) : isReleasing ? (
              <span className="inline-flex items-center gap-1.5 rounded-md bg-[#08080A]/80 px-2 py-0.5 text-[10px] font-semibold text-emerald-300 backdrop-blur-md">
                <span className="h-1.5 w-1.5 rounded-full bg-emerald-400" />
                En emisión
              </span>
            ) : showCountdown ? (
              <span className="inline-block rounded-md bg-[#08080A]/75 px-2 py-0.5 text-[10px] font-medium text-zinc-300 backdrop-blur-md">
                Finalizado
              </span>
            ) : null}
          </div>

          <span className="inline-flex shrink-0 items-center gap-1 rounded-md bg-[#08080A]/80 px-1.5 py-0.5 font-mono text-[11px] font-bold text-white backdrop-blur-md tabular-nums">
            <Star className="h-3 w-3 fill-amber-400 text-amber-400 shrink-0" />
            {series.malScore.toFixed(1)}
          </span>
        </div>
      </div>

      {/* Pie editorial limpio con indicador sutil al pasar el cursor */}
      <div className="flex flex-1 flex-col justify-between gap-1.5 p-3 sm:p-3.5">
        <h3 className="min-h-[2.4rem] font-display text-[13.5px] sm:text-sm leading-snug font-bold text-zinc-100 transition-colors duration-200 group-hover:text-[#E9D5FF] line-clamp-2">
          {series.title}
        </h3>

        <div className="flex items-center justify-between gap-2 text-[11.5px] text-zinc-400">
          {series.isCurated ? (
            <span className="inline-flex min-w-0 items-center gap-1 font-medium text-[#C084FC] truncate">
              <BookOpen className="h-3.5 w-3.5 shrink-0" />
              <span className="truncate">
                {series.mangaBridge.volumeLabel} · {series.mangaBridge.chapterLabel}
              </span>
            </span>
          ) : (
            <span className="truncate text-zinc-400 transition-colors duration-200 group-hover:text-zinc-300">
              {genresEs.join(' · ') || 'Anime'}
            </span>
          )}

          <div className="flex shrink-0 items-center gap-1">
            {userRating !== null && (
              <span className="font-mono text-[11px] font-bold text-amber-300 tabular-nums">
                ★{userRating}
              </span>
            )}
            <ChevronRight
              aria-hidden="true"
              className="h-3.5 w-3.5 -translate-x-1 text-[#C084FC] opacity-0 transition-all duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] group-hover:translate-x-0 group-hover:opacity-100"
            />
          </div>
        </div>
      </div>
    </article>
  );
}
