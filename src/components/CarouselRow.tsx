import { useRef } from 'react';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import { AnimeSeries } from '../types/series';
import { SeriesCard } from './SeriesCard';

interface CarouselRowProps {
  id: string;
  title: string;
  subtitle?: string;
  items: AnimeSeries[];
  nowMs: number;
  showCountdown?: boolean;
  ranked?: boolean;
  isInWatchlist?: (series: AnimeSeries) => boolean;
  getUserRating?: (series: AnimeSeries) => number | null;
  onToggleWatchlist?: (series: AnimeSeries) => void;
  onViewAll?: () => void;
  viewAllLabel?: string;
  onOpenDetail: (series: AnimeSeries) => void;
}

export function CarouselRow({
  id,
  title,
  subtitle,
  items,
  nowMs,
  showCountdown = false,
  ranked = false,
  isInWatchlist,
  getUserRating,
  onToggleWatchlist,
  onViewAll,
  viewAllLabel = 'Ver todo',
  onOpenDetail,
}: CarouselRowProps) {
  const trackRef = useRef<HTMLDivElement>(null);

  if (items.length === 0) return null;

  const scrollTrack = (direction: 'left' | 'right') => {
    if (!trackRef.current) return;
    const distance = Math.max(320, trackRef.current.clientWidth * 0.75);
    trackRef.current.scrollBy({
      left: direction === 'left' ? -distance : distance,
      behavior: 'smooth',
    });
  };

  return (
    <section id={id} aria-labelledby={`${id}-heading`} className="relative scroll-mt-20">
      <div className="mx-auto max-w-[1440px] px-4 sm:px-6 lg:px-10">
        {/* Cabecera limpia estilo IMDb */}
        <div className="mb-4 flex flex-wrap items-end justify-between gap-3">
          <div className="min-w-0">
            <div className="flex items-center gap-2.5">
              <h2
                id={`${id}-heading`}
                className="font-display text-lg font-bold tracking-tight text-white sm:text-xl lg:text-2xl"
              >
                {title}
              </h2>
              {onViewAll && (
                <button
                  type="button"
                  onClick={onViewAll}
                  className="inline-flex items-center gap-1 text-xs font-semibold text-[#C084FC] transition-colors hover:text-white whitespace-nowrap"
                >
                  <span>{viewAllLabel}</span>
                  <ChevronRight className="h-3.5 w-3.5" />
                </button>
              )}
            </div>
            {subtitle && (
              <p className="mt-0.5 text-xs sm:text-sm text-zinc-400">{subtitle}</p>
            )}
          </div>

          <div className="hidden md:flex items-center gap-1.5">
            <button
              type="button"
              onClick={() => scrollTrack('left')}
              aria-label={`Desplazar ${title} a la izquierda`}
              className="inline-flex h-9 w-9 items-center justify-center rounded-full border border-zinc-800 bg-[#141519] text-zinc-300 transition-colors hover:border-[#9333EA] hover:bg-[#23252B] hover:text-white"
            >
              <ChevronLeft className="h-4 w-4" />
            </button>
            <button
              type="button"
              onClick={() => scrollTrack('right')}
              aria-label={`Desplazar ${title} a la derecha`}
              className="inline-flex h-9 w-9 items-center justify-center rounded-full border border-zinc-800 bg-[#141519] text-zinc-300 transition-colors hover:border-[#9333EA] hover:bg-[#23252B] hover:text-white"
            >
              <ChevronRight className="h-4 w-4" />
            </button>
          </div>
        </div>

        {/* Carrusel horizontal deslizable táctil */}
        <div
          ref={trackRef}
          className="scrollbar-none flex gap-3.5 sm:gap-4 overflow-x-auto pt-2.5 pb-5 snap-x snap-mandatory"
        >
          {items.map((series, idx) => (
            <SeriesCard
              key={`${id}-${series.id}`}
              series={series}
              nowMs={nowMs}
              showCountdown={showCountdown}
              rankNumber={ranked ? idx + 1 : undefined}
              isInWatchlist={isInWatchlist ? isInWatchlist(series) : false}
              userRating={getUserRating ? getUserRating(series) : null}
              onToggleWatchlist={onToggleWatchlist}
              onOpenDetail={onOpenDetail}
            />
          ))}
        </div>
      </div>
    </section>
  );
}
