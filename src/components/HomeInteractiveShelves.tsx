import { useMemo, useRef, useState } from 'react';
import {
  BookOpen,
  Check,
  ChevronLeft,
  ChevronRight,
  ExternalLink,
  Flame,
  Layers,
  Newspaper,
  Sparkles,
  Tv,
} from 'lucide-react';
import { AnimeNewsItem, AnimeSeries, StreamingPlatform } from '../types/series';
import { SeriesCard } from './SeriesCard';

const AVAILABLE_PLATFORMS: StreamingPlatform[] = [
  'Crunchyroll',
  'Netflix',
  'Prime Video',
  'Disney+',
  'Max',
  'HIDIVE',
  'Hulu',
];

interface HomeExploreShelfProps {
  allPool: AnimeSeries[];
  nowMs: number;
  subscribedPlatforms: StreamingPlatform[];
  onToggleSubscribedPlatform: (platform: StreamingPlatform) => void;
  isInWatchlist: (series: AnimeSeries) => boolean;
  getUserRating: (series: AnimeSeries) => number | null;
  onToggleWatchlist: (series: AnimeSeries) => void;
  onOpenDetail: (series: AnimeSeries) => void;
  onOpenDirectory: () => void;
  onOpenPopular: () => void;
}

type ExploreTabId =
  | 'tendencias'
  | 'mis-plataformas'
  | 'en-emision'
  | 'crunchyroll'
  | 'netflix'
  | 'shonen'
  | 'seinen'
  | 'fantasia-oscura'
  | 'deportes';

const EXPLORE_TABS: { id: ExploreTabId; label: string; subtitle: string }[] = [
  {
    id: 'tendencias',
    label: 'Tendencias',
    subtitle: 'Lo más buscado y mejor valorado hoy en Tenkai Radar',
  },
  {
    id: 'mis-plataformas',
    label: 'Mis Plataformas',
    subtitle: 'Filtra solo por los servicios de streaming a los que ya estás suscrito',
  },
  {
    id: 'en-emision',
    label: 'En Emisión',
    subtitle: 'Episodios activos cada semana con cuenta regresiva real',
  },
  {
    id: 'crunchyroll',
    label: 'Crunchyroll',
    subtitle: 'Series disponibles en Crunchyroll con puente al manga',
  },
  {
    id: 'netflix',
    label: 'Netflix',
    subtitle: 'Catálogo destacado disponible en Netflix',
  },
  {
    id: 'shonen',
    label: 'Shōnen',
    subtitle: 'Acción, aventura y grandes rivalidades del shōnen',
  },
  {
    id: 'seinen',
    label: 'Seinen',
    subtitle: 'Historias maduras, drama psicológico y mundos complejos',
  },
  {
    id: 'fantasia-oscura',
    label: 'Fantasía Oscura',
    subtitle: 'Maldiciones, batallas sobrenaturales y tono oscuro',
  },
  {
    id: 'deportes',
    label: 'Deportes',
    subtitle: 'Competencia, estrategia y superación en la cancha',
  },
];

function matchesGenres(series: AnimeSeries, needles: string[]): boolean {
  const lower = series.genres.map((g) => g.toLowerCase());
  return needles.some((needle) => lower.some((g) => g.includes(needle)));
}

export function HomeExploreShelf({
  allPool,
  nowMs,
  subscribedPlatforms,
  onToggleSubscribedPlatform,
  isInWatchlist,
  getUserRating,
  onToggleWatchlist,
  onOpenDetail,
  onOpenDirectory,
  onOpenPopular,
}: HomeExploreShelfProps) {
  const [activeTab, setActiveTab] = useState<ExploreTabId>('tendencias');
  const trackRef = useRef<HTMLDivElement>(null);

  const currentTabMeta =
    EXPLORE_TABS.find((t) => t.id === activeTab) ?? EXPLORE_TABS[0];

  const filteredItems = useMemo(() => {
    let list: AnimeSeries[] = [];
    switch (activeTab) {
      case 'tendencias':
        list = [...allPool].sort(
          (a, b) => b.hypeScore * 0.4 + b.malScore * 6 - (a.hypeScore * 0.4 + a.malScore * 6)
        );
        break;
      case 'mis-plataformas':
        list =
          subscribedPlatforms.length === 0
            ? allPool
            : allPool.filter((s) =>
                s.platforms?.some((p) => subscribedPlatforms.includes(p))
              );
        break;
      case 'en-emision':
        list = allPool.filter((s) => s.status === 'RELEASING');
        break;
      case 'crunchyroll':
        list = allPool.filter((s) => s.platforms?.includes('Crunchyroll'));
        break;
      case 'netflix':
        list = allPool.filter((s) => s.platforms?.includes('Netflix'));
        break;
      case 'shonen':
        list = allPool.filter(
          (s) =>
            s.demographics.includes('Shōnen') ||
            matchesGenres(s, ['action', 'adventure', 'shounen'])
        );
        break;
      case 'seinen':
        list = allPool.filter(
          (s) =>
            s.demographics.includes('Seinen') ||
            matchesGenres(s, ['psychological', 'thriller', 'mystery', 'drama'])
        );
        break;
      case 'fantasia-oscura':
        list = allPool.filter(
          (s) =>
            s.demographics.includes('Fantasía Oscura') ||
            matchesGenres(s, ['horror', 'supernatural', 'dark'])
        );
        break;
      case 'deportes':
        list = allPool.filter(
          (s) =>
            s.demographics.includes('Deportes') || matchesGenres(s, ['sports'])
        );
        break;
    }

    return list.slice(0, 18);
  }, [allPool, activeTab, subscribedPlatforms]);

  const scrollTrack = (direction: 'left' | 'right') => {
    if (!trackRef.current) return;
    const distance = Math.max(320, trackRef.current.clientWidth * 0.75);
    trackRef.current.scrollBy({
      left: direction === 'left' ? -distance : distance,
      behavior: 'smooth',
    });
  };

  const handleSelectTab = (tabId: ExploreTabId) => {
    setActiveTab(tabId);
    if (trackRef.current) {
      trackRef.current.scrollTo({ left: 0, behavior: 'smooth' });
    }
  };

  return (
    <section
      id="que-ver-explorar"
      aria-labelledby="que-ver-heading"
      className="mx-auto max-w-[1440px] px-4 sm:px-6 lg:px-10"
    >
      <div className="mb-4 flex flex-wrap items-end justify-between gap-3">
        <div>
          <div className="flex items-center gap-2.5">
            <span className="inline-flex h-7 w-7 items-center justify-center rounded-lg bg-[#9333EA]/15 text-[#C084FC]">
              <Tv className="h-4 w-4" />
            </span>
            <h2
              id="que-ver-heading"
              className="font-display text-lg font-bold tracking-tight text-white sm:text-xl lg:text-2xl"
            >
              Qué ver hoy · Explora el catálogo
            </h2>
            <button
              type="button"
              onClick={onOpenDirectory}
              className="hidden sm:inline-flex items-center gap-1 text-xs font-semibold text-[#C084FC] transition-colors hover:text-white"
            >
              <span>Directorio A-Z</span>
              <ChevronRight className="h-3.5 w-3.5" />
            </button>
          </div>
          <p className="mt-1 text-xs sm:text-sm text-zinc-400">
            {currentTabMeta.subtitle}
          </p>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={onOpenPopular}
            className="inline-flex items-center gap-1 rounded-lg border border-zinc-800 bg-[#141519] px-3 py-1.5 text-xs font-semibold text-zinc-200 transition-colors hover:border-[#9333EA] hover:text-white"
          >
            <Flame className="h-3.5 w-3.5 text-[#C084FC]" />
            <span>Ranking completo</span>
          </button>

          <div className="hidden md:flex items-center gap-1.5">
            <button
              type="button"
              onClick={() => scrollTrack('left')}
              aria-label="Desplazar explorador a la izquierda"
              className="inline-flex h-9 w-9 items-center justify-center rounded-full border border-zinc-800 bg-[#141519] text-zinc-300 transition-colors hover:border-[#9333EA] hover:bg-[#23252B] hover:text-white"
            >
              <ChevronLeft className="h-4 w-4" />
            </button>
            <button
              type="button"
              onClick={() => scrollTrack('right')}
              aria-label="Desplazar explorador a la derecha"
              className="inline-flex h-9 w-9 items-center justify-center rounded-full border border-zinc-800 bg-[#141519] text-zinc-300 transition-colors hover:border-[#9333EA] hover:bg-[#23252B] hover:text-white"
            >
              <ChevronRight className="h-4 w-4" />
            </button>
          </div>
        </div>
      </div>

      {/* Pestañas interactivas estilo IMDb Streaming / Genres */}
      <div
        role="tablist"
        aria-label="Filtrar catálogo en inicio"
        className="scrollbar-none mb-4 flex items-center gap-2 overflow-x-auto border-b border-zinc-800/80 pb-3"
      >
        {EXPLORE_TABS.map((tab) => {
          const isActive = tab.id === activeTab;
          return (
            <button
              key={tab.id}
              type="button"
              role="tab"
              aria-selected={isActive}
              onClick={() => handleSelectTab(tab.id)}
              className={`shrink-0 rounded-lg px-3.5 py-2 text-xs sm:text-sm font-semibold transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#9333EA] ${
                isActive
                  ? 'bg-[#7C3AED] text-white shadow-sm shadow-[#7C3AED]/30'
                  : 'bg-[#141519] text-zinc-300 border border-[#27272A] hover:border-zinc-700 hover:bg-[#23252B] hover:text-white'
              }`}
            >
              {tab.label}
            </button>
          );
        })}
      </div>

      {/* Selector de plataformas suscritas cuando el usuario elige 'Mis Plataformas' */}
      {activeTab === 'mis-plataformas' && (
        <div className="mb-4 flex flex-wrap items-center gap-2 rounded-xl border border-[#27272A] bg-[#141519] p-3">
          <span className="text-xs font-semibold text-zinc-400 mr-1">
            Tus plataformas:
          </span>
          {AVAILABLE_PLATFORMS.map((platform) => {
            const active = subscribedPlatforms.includes(platform);
            return (
              <button
                key={platform}
                type="button"
                onClick={() => onToggleSubscribedPlatform(platform)}
                className={`inline-flex items-center gap-1.5 rounded-lg border px-2.5 py-1.5 text-xs font-semibold transition-colors ${
                  active
                    ? 'border-[#9333EA] bg-[#7C3AED] text-white'
                    : 'border-[#27272A] bg-[#08080A] text-zinc-300 hover:border-zinc-700 hover:text-white'
                }`}
              >
                {active && <Check className="h-3 w-3" />}
                <span>{platform}</span>
              </button>
            );
          })}
        </div>
      )}

      {/* Carrusel dinámico del filtro activo */}
      <div
        ref={trackRef}
        className="scrollbar-none flex gap-3.5 sm:gap-4 overflow-x-auto pt-2.5 pb-5 snap-x snap-mandatory"
      >
        {filteredItems.map((series) => (
          <SeriesCard
            key={`explore-${activeTab}-${series.id}`}
            series={series}
            nowMs={nowMs}
            showCountdown={series.status === 'RELEASING'}
            isInWatchlist={isInWatchlist(series)}
            userRating={getUserRating(series)}
            onToggleWatchlist={onToggleWatchlist}
            onOpenDetail={onOpenDetail}
          />
        ))}
      </div>
    </section>
  );
}

interface HomeMangaFillerShelfProps {
  curatedCatalog: AnimeSeries[];
  nowMs: number;
  isInWatchlist: (series: AnimeSeries) => boolean;
  getUserRating: (series: AnimeSeries) => number | null;
  onToggleWatchlist: (series: AnimeSeries) => void;
  onOpenDetail: (series: AnimeSeries) => void;
  onOpenGuides: () => void;
}

type GuideMode = 'manga-bridge' | 'filler-free';
type DemographicFilter = 'Todos' | 'Shōnen' | 'Seinen' | 'Fantasía Oscura' | 'Deportes';

const DEMOGRAPHIC_FILTERS: DemographicFilter[] = [
  'Todos',
  'Shōnen',
  'Seinen',
  'Fantasía Oscura',
  'Deportes',
];

export function HomeMangaFillerShelf({
  curatedCatalog,
  nowMs,
  isInWatchlist,
  getUserRating,
  onToggleWatchlist,
  onOpenDetail,
  onOpenGuides,
}: HomeMangaFillerShelfProps) {
  const [guideMode, setGuideMode] = useState<GuideMode>('manga-bridge');
  const [demographic, setDemographic] = useState<DemographicFilter>('Todos');
  const trackRef = useRef<HTMLDivElement>(null);

  const items = useMemo(() => {
    const base =
      guideMode === 'manga-bridge'
        ? [...curatedCatalog].sort((a, b) => b.hypeScore - a.hypeScore)
        : curatedCatalog
            .filter((s) => s.fillerGuide.isFillerFree)
            .sort((a, b) => b.malScore - a.malScore);

    if (demographic === 'Todos') return base;
    return base.filter((s) => s.demographics.includes(demographic));
  }, [curatedCatalog, guideMode, demographic]);

  const scrollTrack = (direction: 'left' | 'right') => {
    if (!trackRef.current) return;
    const distance = Math.max(320, trackRef.current.clientWidth * 0.75);
    trackRef.current.scrollBy({
      left: direction === 'left' ? -distance : distance,
      behavior: 'smooth',
    });
  };

  return (
    <section
      id="guias-interactivas"
      aria-labelledby="guias-interactivas-heading"
      className="mx-auto max-w-[1440px] px-4 sm:px-6 lg:px-10"
    >
      <div className="mb-4 flex flex-wrap items-end justify-between gap-3">
        <div>
          <div className="flex items-center gap-2.5">
            <span className="inline-flex h-7 w-7 items-center justify-center rounded-lg bg-[#9333EA]/15 text-[#C084FC]">
              <BookOpen className="h-4 w-4" />
            </span>
            <h2
              id="guias-interactivas-heading"
              className="font-display text-lg font-bold tracking-tight text-white sm:text-xl lg:text-2xl"
            >
              Guías Anime → Manga y Sin Relleno
            </h2>
            <button
              type="button"
              onClick={onOpenGuides}
              className="hidden sm:inline-flex items-center gap-1 text-xs font-semibold text-[#C084FC] transition-colors hover:text-white"
            >
              <span>Ver todas</span>
              <ChevronRight className="h-3.5 w-3.5" />
            </button>
          </div>
          <p className="mt-1 text-xs sm:text-sm text-zinc-400">
            Cambia entre dónde continuar la lectura y las series 100% canon sin episodios de relleno.
          </p>
        </div>

        <div className="hidden md:flex items-center gap-1.5">
          <button
            type="button"
            onClick={() => scrollTrack('left')}
            aria-label="Desplazar guías a la izquierda"
            className="inline-flex h-9 w-9 items-center justify-center rounded-full border border-zinc-800 bg-[#141519] text-zinc-300 transition-colors hover:border-[#9333EA] hover:bg-[#23252B] hover:text-white"
          >
            <ChevronLeft className="h-4 w-4" />
          </button>
          <button
            type="button"
            onClick={() => scrollTrack('right')}
            aria-label="Desplazar guías a la derecha"
            className="inline-flex h-9 w-9 items-center justify-center rounded-full border border-zinc-800 bg-[#141519] text-zinc-300 transition-colors hover:border-[#9333EA] hover:bg-[#23252B] hover:text-white"
          >
            <ChevronRight className="h-4 w-4" />
          </button>
        </div>
      </div>

      {/* Barra interactiva doble: Modo + Demografía */}
      <div className="mb-4 flex flex-wrap items-center justify-between gap-3 border-b border-zinc-800/80 pb-3">
        <div className="inline-flex rounded-lg border border-[#27272A] bg-[#141519] p-1">
          <button
            type="button"
            onClick={() => setGuideMode('manga-bridge')}
            className={`inline-flex items-center gap-1.5 rounded-md px-3 py-1.5 text-xs font-semibold transition-colors ${
              guideMode === 'manga-bridge'
                ? 'bg-[#7C3AED] text-white'
                : 'text-zinc-400 hover:text-white'
            }`}
          >
            <Layers className="h-3.5 w-3.5" />
            <span>Puente al Manga</span>
          </button>
          <button
            type="button"
            onClick={() => setGuideMode('filler-free')}
            className={`inline-flex items-center gap-1.5 rounded-md px-3 py-1.5 text-xs font-semibold transition-colors ${
              guideMode === 'filler-free'
                ? 'bg-[#7C3AED] text-white'
                : 'text-zinc-400 hover:text-white'
            }`}
          >
            <Sparkles className="h-3.5 w-3.5" />
            <span>0% Relleno</span>
          </button>
        </div>

        <div className="scrollbar-none flex items-center gap-1.5 overflow-x-auto">
          {DEMOGRAPHIC_FILTERS.map((demo) => {
            const active = demographic === demo;
            return (
              <button
                key={demo}
                type="button"
                onClick={() => setDemographic(demo)}
                className={`shrink-0 rounded-lg px-3 py-1.5 text-xs font-semibold transition-colors ${
                  active
                    ? 'border border-[#9333EA] bg-[#9333EA]/15 text-[#E9D5FF]'
                    : 'border border-zinc-800 bg-[#141519] text-zinc-400 hover:border-zinc-700 hover:text-white'
                }`}
              >
                {demo}
              </button>
            );
          })}
        </div>
      </div>

      {items.length === 0 ? (
        <div className="rounded-xl border border-[#27272A] bg-[#141519] px-5 py-8 text-center">
          <p className="text-sm text-zinc-300">
            No hay series en esta combinación de filtro. Prueba seleccionando otra categoría.
          </p>
        </div>
      ) : (
        <div
          ref={trackRef}
          className="scrollbar-none flex gap-3.5 sm:gap-4 overflow-x-auto pt-2.5 pb-5 snap-x snap-mandatory"
        >
          {items.map((series) => (
            <SeriesCard
              key={`guide-${guideMode}-${series.id}`}
              series={series}
              nowMs={nowMs}
              isInWatchlist={isInWatchlist(series)}
              userRating={getUserRating(series)}
              onToggleWatchlist={onToggleWatchlist}
              onOpenDetail={onOpenDetail}
            />
          ))}
        </div>
      )}
    </section>
  );
}

interface HomeNewsStripProps {
  news: AnimeNewsItem[];
  loading: boolean;
  onViewAllNews: () => void;
}

function formatNewsDateShort(rawDate: string): string {
  const parsed = new Date(rawDate);
  if (Number.isNaN(parsed.getTime())) return 'Reciente';
  return parsed.toLocaleDateString('es-ES', {
    day: 'numeric',
    month: 'short',
  });
}

export function HomeNewsStrip({
  news,
  loading,
  onViewAllNews,
}: HomeNewsStripProps) {
  const topNews = news.slice(0, 3);

  if (!loading && topNews.length === 0) return null;

  return (
    <section
      id="noticias-destacadas-inicio"
      aria-labelledby="noticias-inicio-heading"
      className="mx-auto max-w-[1440px] px-4 sm:px-6 lg:px-10"
    >
      <div className="mb-4 flex flex-wrap items-end justify-between gap-3">
        <div>
          <div className="flex items-center gap-2.5">
            <span className="inline-flex h-7 w-7 items-center justify-center rounded-lg bg-amber-400/15 text-amber-400">
              <Newspaper className="h-4 w-4" />
            </span>
            <h2
              id="noticias-inicio-heading"
              className="font-display text-lg font-bold tracking-tight text-white sm:text-xl lg:text-2xl"
            >
              Noticias de Anime y Manga
            </h2>
          </div>
          <p className="mt-1 text-xs sm:text-sm text-zinc-400">
            Titulares destacados del día en la industria del anime.
          </p>
        </div>

        <button
          type="button"
          onClick={onViewAllNews}
          className="inline-flex items-center gap-1 text-xs sm:text-sm font-semibold text-[#C084FC] transition-colors hover:text-white"
        >
          <span>Todas las noticias</span>
          <ChevronRight className="h-4 w-4" />
        </button>
      </div>

      {loading && topNews.length === 0 ? (
        <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
          {[0, 1, 2].map((skeletonIdx) => (
            <div
              key={skeletonIdx}
              className="h-40 animate-pulse rounded-xl border border-[#27272A] bg-[#141519]"
            />
          ))}
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
          {topNews.map((item) => (
            <a
              key={item.id}
              href={item.link}
              target="_blank"
              rel="noopener noreferrer"
              className="group flex gap-3.5 overflow-hidden rounded-xl border border-[#27272A] bg-[#141519] p-3.5 transition-[transform,border-color,background-color,box-shadow] duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] hover:-translate-y-1 hover:border-[#9333EA]/70 hover:bg-[#1a1b22] hover:shadow-[0_18px_34px_-16px_rgba(124,58,237,0.4)]"
            >
              <div className="h-24 w-20 shrink-0 overflow-hidden rounded-lg bg-[#23252B]">
                {item.thumbnail ? (
                  <img
                    src={item.thumbnail}
                    alt={item.title}
                    loading="lazy"
                    className="h-full w-full object-cover will-change-transform transition-transform duration-500 ease-[cubic-bezier(0.22,1,0.36,1)] group-hover:scale-[1.08]"
                  />
                ) : (
                  <div className="flex h-full w-full items-center justify-center bg-gradient-to-br from-[#23252B] to-[#141519] text-[#9333EA]">
                    <Newspaper className="h-6 w-6" />
                  </div>
                )}
              </div>

              <div className="flex min-w-0 flex-1 flex-col justify-between">
                <div>
                  <div className="flex items-center gap-2 text-[11px] font-medium text-zinc-400">
                    <span className="truncate text-[#C084FC]">{item.source}</span>
                    <span>·</span>
                    <span className="shrink-0 tabular-nums">
                      {formatNewsDateShort(item.pubDate)}
                    </span>
                  </div>
                  <h3 className="mt-1 font-display text-sm font-bold leading-snug text-white transition-colors group-hover:text-[#E9D5FF] line-clamp-2">
                    {item.title}
                  </h3>
                  {item.excerpt && (
                    <p className="mt-1 text-xs leading-relaxed text-zinc-400 line-clamp-2">
                      {item.excerpt}
                    </p>
                  )}
                </div>

                <span className="mt-2 inline-flex items-center gap-1 text-[11px] font-semibold text-zinc-300 group-hover:text-white">
                  <span>Leer artículo</span>
                  <ExternalLink className="h-3 w-3" />
                </span>
              </div>
            </a>
          ))}
        </div>
      )}
    </section>
  );
}
