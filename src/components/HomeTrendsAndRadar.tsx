import { useMemo, useRef, useState } from 'react';
import {
  Award,
  BellRing,
  CalendarClock,
  ChevronLeft,
  ChevronRight,
  Flame,
  Gem,
  Megaphone,
  TrendingUp,
} from 'lucide-react';
import { AnimeSeries } from '../types/series';
import { SeriesCard } from './SeriesCard';
import { SeriesCardSkeleton } from './SeriesCardSkeleton';

interface HomeTrendsAndRadarProps {
  trendingExploding: AnimeSeries[];
  weeklyPopular: AnimeSeries[];
  seasonTopRated: AnimeSeries[];
  hiddenGems: AnimeSeries[];
  nextSeasonItems: AnimeSeries[];
  nextSeasonLabel: string;
  recentAnnouncements: AnimeSeries[];
  loadingTrends: boolean;
  nowMs: number;
  isInWatchlist: (series: AnimeSeries) => boolean;
  getUserRating: (series: AnimeSeries) => number | null;
  onToggleWatchlist: (series: AnimeSeries) => void;
  onOpenDetail: (series: AnimeSeries) => void;
}

type CommunityTrendTab = 'exploding' | 'popular-week' | 'top-season' | 'hidden-gems';
type RadarNewsTab = 'next-season' | 'announcements';

function formatPremiereCountdown(series: AnimeSeries, nowMs: number): string {
  const year = series.startDate?.year || series.seasonYear;
  const month = series.startDate?.month;
  const day = series.startDate?.day;
  if (!year) return 'Fecha por confirmar';

  const targetMonth = month ? month - 1 : 0;
  const targetDay = day || 1;
  const targetMs = new Date(year, targetMonth, targetDay).getTime();
  const diffDays = Math.ceil((targetMs - nowMs) / (1000 * 60 * 60 * 24));

  const dateText = day && month
    ? `${String(day).padStart(2, '0')}/${String(month).padStart(2, '0')}/${year}`
    : month
    ? `${String(month).padStart(2, '0')}/${year}`
    : `${year}`;

  if (diffDays > 0 && diffDays <= 180) {
    return `En ${diffDays}d · ${dateText}`;
  }
  return dateText;
}

export function HomeTrendsAndRadar({
  trendingExploding,
  weeklyPopular,
  seasonTopRated,
  hiddenGems,
  nextSeasonItems,
  nextSeasonLabel,
  recentAnnouncements,
  loadingTrends,
  nowMs,
  isInWatchlist,
  getUserRating,
  onToggleWatchlist,
  onOpenDetail,
}: HomeTrendsAndRadarProps) {
  const [trendTab, setTrendTab] = useState<CommunityTrendTab>('exploding');
  const [radarTab, setRadarTab] = useState<RadarNewsTab>('next-season');

  const trendsTrackRef = useRef<HTMLDivElement>(null);
  const radarTrackRef = useRef<HTMLDivElement>(null);

  const activeTrendItems = useMemo(() => {
    switch (trendTab) {
      case 'exploding':
        return trendingExploding;
      case 'popular-week':
        return weeklyPopular;
      case 'top-season':
        return seasonTopRated;
      case 'hidden-gems':
        return hiddenGems;
    }
  }, [trendTab, trendingExploding, weeklyPopular, seasonTopRated, hiddenGems]);

  const activeRadarItems = useMemo(
    () => (radarTab === 'next-season' ? nextSeasonItems : recentAnnouncements),
    [radarTab, nextSeasonItems, recentAnnouncements]
  );

  const scrollTrack = (ref: { current: HTMLDivElement | null }, dir: 'left' | 'right') => {
    if (!ref.current) return;
    const dist = Math.max(320, ref.current.clientWidth * 0.75);
    ref.current.scrollBy({
      left: dir === 'left' ? -dist : dist,
      behavior: 'smooth',
    });
  };

  return (
    <>
      {/* 6) TENDENCIAS Y COMUNIDAD */}
      <section
        id="tendencias-comunidad"
        aria-labelledby="tendencias-comunidad-heading"
        className="mx-auto max-w-[1440px] px-4 sm:px-6 lg:px-10"
      >
        <div className="mb-4 flex flex-wrap items-end justify-between gap-3">
          <div>
            <div className="flex items-center gap-2.5">
              <span className="inline-flex h-7 w-7 items-center justify-center rounded-lg bg-[#9333EA]/15 text-[#C084FC]">
                <TrendingUp className="h-4 w-4" />
              </span>
              <h2
                id="tendencias-comunidad-heading"
                className="font-display text-lg font-bold tracking-tight text-white sm:text-xl lg:text-2xl"
              >
                Tendencias y Comunidad
              </h2>
            </div>
            <p className="mt-1 text-xs sm:text-sm text-zinc-400">
              {trendTab === 'exploding'
                ? 'Animes que están explotando ahora mismo por subida de actividad en AniList.'
                : trendTab === 'popular-week'
                ? 'Las series semanales más seguidas en la comunidad.'
                : trendTab === 'top-season'
                ? 'Las mejor puntuadas de la temporada actual.'
                : 'Joyas ocultas con excelente nota (7.8+) fuera del radar masivo.'}
            </p>
          </div>

          <div className="hidden md:flex items-center gap-1.5">
            <button
              type="button"
              onClick={() => scrollTrack(trendsTrackRef, 'left')}
              aria-label="Desplazar tendencias a la izquierda"
              className="inline-flex h-9 w-9 items-center justify-center rounded-full border border-zinc-800 bg-[#141519] text-zinc-300 transition-colors hover:border-[#9333EA] hover:bg-[#23252B] hover:text-white"
            >
              <ChevronLeft className="h-4 w-4" />
            </button>
            <button
              type="button"
              onClick={() => scrollTrack(trendsTrackRef, 'right')}
              aria-label="Desplazar tendencias a la derecha"
              className="inline-flex h-9 w-9 items-center justify-center rounded-full border border-zinc-800 bg-[#141519] text-zinc-300 transition-colors hover:border-[#9333EA] hover:bg-[#23252B] hover:text-white"
            >
              <ChevronRight className="h-4 w-4" />
            </button>
          </div>
        </div>

        <div
          role="tablist"
          aria-label="Rankings de tendencias y comunidad"
          className="scrollbar-none mb-4 flex items-center gap-2 overflow-x-auto border-b border-zinc-800/80 pb-3"
        >
          <button
            type="button"
            role="tab"
            aria-selected={trendTab === 'exploding'}
            onClick={() => setTrendTab('exploding')}
            className={`inline-flex shrink-0 items-center gap-1.5 rounded-lg px-3.5 py-2 text-xs sm:text-sm font-semibold transition-colors ${
              trendTab === 'exploding'
                ? 'bg-[#7C3AED] text-white'
                : 'border border-[#27272A] bg-[#141519] text-zinc-300 hover:text-white'
            }`}
          >
            <TrendingUp className="h-3.5 w-3.5" />
            <span>Explotando ahora</span>
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={trendTab === 'popular-week'}
            onClick={() => setTrendTab('popular-week')}
            className={`inline-flex shrink-0 items-center gap-1.5 rounded-lg px-3.5 py-2 text-xs sm:text-sm font-semibold transition-colors ${
              trendTab === 'popular-week'
                ? 'bg-[#7C3AED] text-white'
                : 'border border-[#27272A] bg-[#141519] text-zinc-300 hover:text-white'
            }`}
          >
            <Flame className="h-3.5 w-3.5" />
            <span>Populares semana</span>
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={trendTab === 'top-season'}
            onClick={() => setTrendTab('top-season')}
            className={`inline-flex shrink-0 items-center gap-1.5 rounded-lg px-3.5 py-2 text-xs sm:text-sm font-semibold transition-colors ${
              trendTab === 'top-season'
                ? 'bg-[#7C3AED] text-white'
                : 'border border-[#27272A] bg-[#141519] text-zinc-300 hover:text-white'
            }`}
          >
            <Award className="h-3.5 w-3.5" />
            <span>Mejor valorados</span>
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={trendTab === 'hidden-gems'}
            onClick={() => setTrendTab('hidden-gems')}
            className={`inline-flex shrink-0 items-center gap-1.5 rounded-lg px-3.5 py-2 text-xs sm:text-sm font-semibold transition-colors ${
              trendTab === 'hidden-gems'
                ? 'bg-[#7C3AED] text-white'
                : 'border border-[#27272A] bg-[#141519] text-zinc-300 hover:text-white'
            }`}
          >
            <Gem className="h-3.5 w-3.5" />
            <span>Joyas ocultas</span>
          </button>
        </div>

        {loadingTrends && activeTrendItems.length === 0 ? (
          <SeriesCardSkeleton variant="carousel" count={6} />
        ) : (
          <div
            ref={trendsTrackRef}
            className="scrollbar-none flex gap-3.5 sm:gap-4 overflow-x-auto pt-2.5 pb-5 snap-x snap-mandatory"
          >
            {activeTrendItems.map((series, idx) => (
              <div key={`trend-${trendTab}-${series.id}`} className="group/badge relative shrink-0 snap-start">
                <SeriesCard
                  series={series}
                  nowMs={nowMs}
                  rankNumber={idx + 1}
                  showCountdown={series.status === 'RELEASING'}
                  isInWatchlist={isInWatchlist(series)}
                  userRating={getUserRating(series)}
                  onToggleWatchlist={onToggleWatchlist}
                  onOpenDetail={onOpenDetail}
                />
                {trendTab === 'exploding' && typeof series.trending === 'number' && series.trending > 0 && (
                  <div className="pointer-events-none absolute left-11 top-2 z-20 rounded bg-emerald-500/90 px-1.5 py-0.5 font-mono text-[10px] font-bold text-black shadow transition-transform duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] group-hover/badge:-translate-y-1.5">
                    +{series.trending} hype
                  </div>
                )}
              </div>
            ))}
          </div>
        )}
      </section>

      {/* 5) RADAR DE NOVEDADES (PRÓXIMA TEMPORADA Y ANUNCIOS RECIENTES) */}
      <section
        id="radar-novedades"
        aria-labelledby="radar-novedades-heading"
        className="mx-auto max-w-[1440px] px-4 sm:px-6 lg:px-10"
      >
        <div className="mb-4 flex flex-wrap items-end justify-between gap-3">
          <div>
            <div className="flex items-center gap-2.5">
              <span className="inline-flex h-7 w-7 items-center justify-center rounded-lg bg-amber-400/15 text-amber-400">
                <Megaphone className="h-4 w-4" />
              </span>
              <h2
                id="radar-novedades-heading"
                className="font-display text-lg font-bold tracking-tight text-white sm:text-xl lg:text-2xl"
              >
                Radar de Novedades
              </h2>
            </div>
            <p className="mt-1 text-xs sm:text-sm text-zinc-400">
              {radarTab === 'next-season'
                ? `Estrenos confirmados para ${nextSeasonLabel} con cuenta regresiva y fecha oficial.`
                : 'Secuelas confirmadas, películas y nuevas adaptaciones recién registradas.'}
            </p>
          </div>

          <div className="hidden md:flex items-center gap-1.5">
            <button
              type="button"
              onClick={() => scrollTrack(radarTrackRef, 'left')}
              aria-label="Desplazar novedades a la izquierda"
              className="inline-flex h-9 w-9 items-center justify-center rounded-full border border-zinc-800 bg-[#141519] text-zinc-300 transition-colors hover:border-[#9333EA] hover:bg-[#23252B] hover:text-white"
            >
              <ChevronLeft className="h-4 w-4" />
            </button>
            <button
              type="button"
              onClick={() => scrollTrack(radarTrackRef, 'right')}
              aria-label="Desplazar novedades a la derecha"
              className="inline-flex h-9 w-9 items-center justify-center rounded-full border border-zinc-800 bg-[#141519] text-zinc-300 transition-colors hover:border-[#9333EA] hover:bg-[#23252B] hover:text-white"
            >
              <ChevronRight className="h-4 w-4" />
            </button>
          </div>
        </div>

        <div
          role="tablist"
          aria-label="Próxima temporada y anuncios recientes"
          className="scrollbar-none mb-4 flex items-center gap-2 overflow-x-auto border-b border-zinc-800/80 pb-3"
        >
          <button
            type="button"
            role="tab"
            aria-selected={radarTab === 'next-season'}
            onClick={() => setRadarTab('next-season')}
            className={`inline-flex shrink-0 items-center gap-1.5 rounded-lg px-3.5 py-2 text-xs sm:text-sm font-semibold transition-colors ${
              radarTab === 'next-season'
                ? 'bg-[#7C3AED] text-white'
                : 'border border-[#27272A] bg-[#141519] text-zinc-300 hover:text-white'
            }`}
          >
            <CalendarClock className="h-3.5 w-3.5" />
            <span>Próxima temporada ({nextSeasonLabel})</span>
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={radarTab === 'announcements'}
            onClick={() => setRadarTab('announcements')}
            className={`inline-flex shrink-0 items-center gap-1.5 rounded-lg px-3.5 py-2 text-xs sm:text-sm font-semibold transition-colors ${
              radarTab === 'announcements'
                ? 'bg-[#7C3AED] text-white'
                : 'border border-[#27272A] bg-[#141519] text-zinc-300 hover:text-white'
            }`}
          >
            <BellRing className="h-3.5 w-3.5" />
            <span>Anuncios recientes</span>
          </button>
        </div>

        {loadingTrends && activeRadarItems.length === 0 ? (
          <SeriesCardSkeleton variant="carousel" count={6} />
        ) : (
          <div
            ref={radarTrackRef}
            className="scrollbar-none flex gap-3.5 sm:gap-4 overflow-x-auto pt-2.5 pb-5 snap-x snap-mandatory"
          >
            {activeRadarItems.map((series) => (
              <div key={`radar-${radarTab}-${series.id}`} className="group/badge relative shrink-0 snap-start">
                <SeriesCard
                  series={series}
                  nowMs={nowMs}
                  isInWatchlist={isInWatchlist(series)}
                  userRating={getUserRating(series)}
                  onToggleWatchlist={onToggleWatchlist}
                  onOpenDetail={onOpenDetail}
                />
                <div className="pointer-events-none absolute right-2 top-2 z-20 rounded bg-[#08080A]/90 px-2 py-0.5 font-mono text-[10px] font-semibold text-amber-300 backdrop-blur-sm transition-transform duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] group-hover/badge:-translate-y-1.5">
                  {formatPremiereCountdown(series, nowMs)}
                </div>
              </div>
            ))}
          </div>
        )}
      </section>
    </>
  );
}
