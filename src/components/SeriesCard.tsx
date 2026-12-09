import { BookOpen } from 'lucide-react';
import { AnimeSeries } from '../types/series';
import { getCountdownFromAiringAt } from '../utils/countdown';
import { CoverImage } from './CoverImage';

interface SeriesCardProps {
  series: AnimeSeries;
  nowMs: number;
  showCountdown?: boolean;
  variant?: 'carousel' | 'grid';
  onOpenDetail: (series: AnimeSeries) => void;
}

export function SeriesCard({
  series,
  nowMs,
  showCountdown = false,
  variant = 'carousel',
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
      : 'w-[145px] sm:w-[180px] lg:w-[210px] shrink-0 snap-start';

  return (
    <article className={`group ${widthClass}`}>
      {/* Póster vertical estricto aspect-[2/3] */}
      <div className="relative aspect-[2/3] w-full overflow-hidden rounded-lg bg-[#121216]">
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
            className="pointer-events-none absolute inset-0 bg-gradient-to-t from-black/90 via-black/25 to-transparent opacity-0 transition-opacity duration-200 group-hover:opacity-100 group-focus-within:opacity-100"
          />
        </button>

        {/* Estado real en la esquina superior izquierda */}
        {countdown ? (
          <div className="pointer-events-none absolute left-2 top-2 z-10 inline-flex items-center gap-1.5 rounded bg-[#08080A]/85 px-2 py-0.5 backdrop-blur-sm">
            <span className="h-1.5 w-1.5 rounded-full bg-emerald-400" aria-hidden="true" />
            <span className="font-mono text-[10px] font-semibold text-zinc-100 tabular-nums">
              Ep.{series.nextAiringEpisode?.episode} · {countdown.compact}
            </span>
          </div>
        ) : isUpcoming ? (
          <div className="pointer-events-none absolute left-2 top-2 z-10 inline-flex items-center rounded bg-[#08080A]/85 px-2 py-0.5 backdrop-blur-sm">
            <span className="text-[10px] font-semibold text-amber-300">PRÓXIMO</span>
          </div>
        ) : showCountdown && !isReleasing ? (
          <div className="pointer-events-none absolute left-2 top-2 z-10 inline-flex items-center rounded bg-[#08080A]/85 px-2 py-0.5 backdrop-blur-sm">
            <span className="text-[10px] font-semibold text-zinc-300">FINALIZADO</span>
          </div>
        ) : null}

        {/* Mini-botón limpio revelado en hover / focus (escritorio) */}
        <div className="pointer-events-none absolute inset-x-2 bottom-2 z-20 hidden md:block opacity-0 translate-y-1 transition-all duration-200 group-hover:pointer-events-auto group-hover:opacity-100 group-hover:translate-y-0 group-focus-within:pointer-events-auto group-focus-within:opacity-100 group-focus-within:translate-y-0">
          <button
            type="button"
            onClick={() => onOpenDetail(series)}
            className="inline-flex h-9 w-full items-center justify-center gap-1.5 rounded bg-[#121216]/90 px-2 text-xs font-semibold text-white backdrop-blur-md transition-colors hover:bg-[#7C3AED]"
          >
            <BookOpen className="h-3.5 w-3.5 shrink-0" />
            <span>Explorar Guía</span>
          </button>
        </div>
      </div>

      {/* Título con altura fija de 2 líneas y etiqueta inferior alineada */}
      <button
        type="button"
        onClick={() => onOpenDetail(series)}
        className="mt-2.5 block w-full text-left focus-visible:outline-none"
      >
        <h3 className="h-[2.5rem] font-display text-sm leading-[1.25rem] font-semibold text-zinc-100 transition-colors group-hover:text-white line-clamp-2">
          {series.title}
        </h3>
        <span className="mt-1.5 inline-block rounded bg-[#121216] px-2 py-0.5 font-mono text-[11px] font-medium text-[#C084FC] tabular-nums truncate max-w-full">
          {series.isCurated
            ? `${series.mangaBridge.volumeLabel} • ${series.mangaBridge.chapterLabel}`
            : series.status === 'RELEASING'
            ? 'En Emisión'
            : series.status === 'NOT_YET_RELEASED'
            ? 'Próximo Estreno'
            : 'Finalizado'}
        </span>
      </button>
    </article>
  );
}
