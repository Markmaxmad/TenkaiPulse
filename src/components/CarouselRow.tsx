import { useRef } from 'react';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import { AnimeSeries } from '../types/series';
import { SeriesCard } from './SeriesCard';

interface CarouselRowProps {
  id: string;
  title: string;
  items: AnimeSeries[];
  nowMs: number;
  showCountdown?: boolean;
  onOpenDetail: (series: AnimeSeries) => void;
}

export function CarouselRow({
  id,
  title,
  items,
  nowMs,
  showCountdown = false,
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
        {/* Cabecera limpia de fila */}
        <div className="mb-3.5 flex items-center justify-between gap-4">
          <h2
            id={`${id}-heading`}
            className="font-display text-lg font-bold tracking-tight text-white sm:text-xl"
          >
            {title}
          </h2>

          <div className="hidden md:flex items-center gap-1.5">
            <button
              type="button"
              onClick={() => scrollTrack('left')}
              aria-label={`Desplazar ${title} a la izquierda`}
              className="inline-flex h-9 w-9 items-center justify-center rounded-full bg-[#121216] text-zinc-400 transition-colors hover:bg-[#8B5CF6]/25 hover:text-white"
            >
              <ChevronLeft className="h-4 w-4" />
            </button>
            <button
              type="button"
              onClick={() => scrollTrack('right')}
              aria-label={`Desplazar ${title} a la derecha`}
              className="inline-flex h-9 w-9 items-center justify-center rounded-full bg-[#121216] text-zinc-400 transition-colors hover:bg-[#8B5CF6]/25 hover:text-white"
            >
              <ChevronRight className="h-4 w-4" />
            </button>
          </div>
        </div>

        {/* Carrusel horizontal deslizable táctil */}
        <div
          ref={trackRef}
          className="scrollbar-none flex gap-3 sm:gap-4 overflow-x-auto pb-2 snap-x snap-mandatory"
        >
          {items.map((series) => (
            <SeriesCard
              key={`${id}-${series.id}`}
              series={series}
              nowMs={nowMs}
              showCountdown={showCountdown}
              onOpenDetail={onOpenDetail}
            />
          ))}
        </div>
      </div>
    </section>
  );
}
