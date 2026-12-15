import { ArrowLeft, CalendarClock, ExternalLink, Loader2, Megaphone, Newspaper, Rss } from 'lucide-react';
import { AnimeNewsItem, AnimeSeries } from '../types/series';
import { downloadWeeklyRssXml } from '../utils/calendarAndShare';
import { SeriesCard } from './SeriesCard';

interface NewsSectionViewProps {
  news: AnimeNewsItem[];
  loadingNews: boolean;
  recentReleases: AnimeSeries[];
  nextSeasonItems?: AnimeSeries[];
  nextSeasonLabel?: string;
  recentAnnouncements?: AnimeSeries[];
  nowMs: number;
  onSelectSeries: (series: AnimeSeries) => void;
  onBackHome: () => void;
}

export function NewsSectionView({
  news,
  loadingNews,
  recentReleases,
  nextSeasonItems = [],
  nextSeasonLabel = 'Próxima temporada',
  recentAnnouncements = [],
  nowMs,
  onSelectSeries,
  onBackHome,
}: NewsSectionViewProps) {
  return (
    <section className="mx-auto max-w-[1440px] px-4 pt-24 pb-12 sm:px-6 lg:px-8 space-y-10">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-2.5">
          <Newspaper className="h-5 w-5 text-[#9333EA]" />
          <h1 className="font-display text-2xl sm:text-3xl font-bold text-white">
            Radar de Novedades y Noticias
          </h1>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => downloadWeeklyRssXml([], recentReleases)}
            className="inline-flex min-h-[42px] items-center gap-1.5 rounded-lg border border-[#27272A] bg-[#121216] px-3.5 text-xs font-semibold text-zinc-200 transition-colors hover:border-amber-400/60 hover:text-amber-300"
          >
            <Rss className="h-3.5 w-3.5 text-amber-400" />
            <span>Feed RSS Estrenos</span>
          </button>

          <button
            type="button"
            onClick={onBackHome}
            className="inline-flex min-h-[42px] items-center gap-2 rounded-lg bg-[#121216] px-3.5 py-2 text-xs font-medium text-zinc-200 transition-colors hover:bg-[#23252B] hover:text-white"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            <span>Volver al Inicio</span>
          </button>
        </div>
      </div>

      {/* Próxima temporada */}
      {nextSeasonItems.length > 0 && (
        <div>
          <div className="mb-4 flex items-center gap-2">
            <CalendarClock className="h-5 w-5 text-[#C084FC]" />
            <h2 className="font-display text-lg font-bold text-white">
              Próxima Temporada · {nextSeasonLabel}
            </h2>
          </div>
          <div className="grid grid-cols-2 gap-3.5 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 xl:grid-cols-6 sm:gap-5">
            {nextSeasonItems.slice(0, 12).map((series) => (
              <SeriesCard
                key={`next-${series.id}`}
                series={series}
                nowMs={nowMs}
                variant="grid"
                onOpenDetail={onSelectSeries}
              />
            ))}
          </div>
        </div>
      )}

      {/* Anuncios recientes */}
      {recentAnnouncements.length > 0 && (
        <div>
          <div className="mb-4 flex items-center gap-2">
            <Megaphone className="h-5 w-5 text-amber-400" />
            <h2 className="font-display text-lg font-bold text-white">
              Anuncios Recientes (Secuelas, Películas y Nuevas Adaptaciones)
            </h2>
          </div>
          <div className="grid grid-cols-2 gap-3.5 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 xl:grid-cols-6 sm:gap-5">
            {recentAnnouncements.slice(0, 12).map((series) => (
              <SeriesCard
                key={`ann-${series.id}`}
                series={series}
                nowMs={nowMs}
                variant="grid"
                onOpenDetail={onSelectSeries}
              />
            ))}
          </div>
        </div>
      )}

      {/* Noticias reales RSS */}
      <div>
        <h2 className="mb-4 font-display text-lg font-bold text-white">
          Titulares Recientes
        </h2>

        {loadingNews ? (
          <div className="flex items-center gap-2.5 py-10 text-zinc-400">
            <Loader2 className="h-4 w-4 animate-spin text-[#9333EA]" />
            <span className="text-sm">Cargando titulares en tiempo real...</span>
          </div>
        ) : news.length === 0 ? (
          <p className="rounded-xl bg-[#121216] p-6 text-sm text-zinc-400">
            No se pudieron cargar titulares externos en este momento. Explora los estrenos activos debajo.
          </p>
        ) : (
          <div className="grid grid-cols-1 gap-3.5 md:grid-cols-2 lg:grid-cols-3">
            {news.map((item) => (
              <a
                key={item.id}
                href={item.link}
                target="_blank"
                rel="noopener noreferrer"
                className="group flex flex-col justify-between rounded-xl bg-[#121216] p-4 transition-colors hover:bg-[#1a1a22]"
              >
                <div>
                  <div className="mb-2 flex items-center justify-between text-[11px] text-zinc-500">
                    <span className="font-semibold text-[#C084FC]">{item.source}</span>
                    <span className="font-mono tabular-nums">
                      {Number.isNaN(Date.parse(item.pubDate))
                        ? ''
                        : new Date(item.pubDate).toLocaleDateString('es-ES', {
                            day: 'numeric',
                            month: 'short',
                          })}
                    </span>
                  </div>
                  <h3 className="font-display text-sm sm:text-base font-bold text-white group-hover:text-[#C084FC] transition-colors line-clamp-2">
                    {item.title}
                  </h3>
                  {item.excerpt && (
                    <p className="mt-1.5 text-xs text-zinc-400 line-clamp-2">
                      {item.excerpt}
                    </p>
                  )}
                </div>

                <span className="mt-3 inline-flex items-center gap-1 text-[11px] font-semibold text-zinc-300 group-hover:text-white">
                  Leer nota <ExternalLink className="h-3 w-3" />
                </span>
              </a>
            ))}
          </div>
        )}
      </div>

      {/* Estrenos de temporada actual */}
      <div>
        <h2 className="mb-4 font-display text-lg font-bold text-white">
          En Emisión Esta Temporada
        </h2>
        <div className="grid grid-cols-2 gap-3.5 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 xl:grid-cols-6 sm:gap-5">
          {recentReleases.map((series) => (
            <SeriesCard
              key={series.id}
              series={series}
              nowMs={nowMs}
              variant="grid"
              showCountdown
              onOpenDetail={onSelectSeries}
            />
          ))}
        </div>
      </div>
    </section>
  );
}
