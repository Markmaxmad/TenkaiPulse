import { useMemo, useState } from 'react';
import {
  ArrowLeft,
  Bookmark,
  Filter,
  Search,
  Sparkles,
  Star,
  X,
} from 'lucide-react';
import { AnimeSeries, NavFilterMode } from '../types/series';
import { RadarLoaderInline } from './RadarIntro';
import { SeriesCard } from './SeriesCard';

interface CatalogSectionViewProps {
  navMode: NavFilterMode;
  headingLabel: string;
  items: AnimeSeries[];
  myRatedSeries: Array<{ series: AnimeSeries; userScore: number }>;
  loading: boolean;
  nowMs: number;
  isInWatchlist: (series: AnimeSeries) => boolean;
  getUserRating: (series: AnimeSeries) => number | null;
  onToggleWatchlist: (series: AnimeSeries) => void;
  onSelectSeries: (series: AnimeSeries) => void;
  onSwitchCatalogTab: (mode: NavFilterMode) => void;
  onBackHome: () => void;
}

type StatusFilter = 'all' | 'releasing' | 'finished' | 'filler-free';
type SortOrder = 'score' | 'hype' | 'alpha';

const CATALOG_TABS: { mode: NavFilterMode; label: string }[] = [
  { mode: 'en-emision', label: 'En Emisión' },
  { mode: 'popular', label: 'Más Populares' },
  { mode: 'guias-manga', label: 'Guías Manga' },
  { mode: 'directorio-az', label: 'Directorio A-Z' },
];

export function CatalogSectionView({
  navMode,
  headingLabel,
  items,
  myRatedSeries,
  loading,
  nowMs,
  isInWatchlist,
  getUserRating,
  onToggleWatchlist,
  onSelectSeries,
  onSwitchCatalogTab,
  onBackHome,
}: CatalogSectionViewProps) {
  const [localQuery, setLocalQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState<StatusFilter>('all');
  const [sortOrder, setSortOrder] = useState<SortOrder>(
    navMode === 'popular' ? 'score' : 'hype'
  );

  const isPersonalView = navMode === 'mi-lista' || navMode === 'mis-valoraciones';
  const showCatalogSwitchTabs =
    navMode === 'en-emision' || navMode === 'popular' || navMode === 'guias-manga';

  const normalizedQuery = localQuery.trim().toLowerCase();

  const filteredStandardItems = useMemo(() => {
    let list = [...items];

    if (normalizedQuery) {
      list = list.filter(
        (s) =>
          s.title.toLowerCase().includes(normalizedQuery) ||
          s.altTitle?.toLowerCase().includes(normalizedQuery) ||
          s.genres.some((g) => g.toLowerCase().includes(normalizedQuery))
      );
    }

    if (statusFilter === 'releasing') {
      list = list.filter((s) => s.status === 'RELEASING');
    } else if (statusFilter === 'finished') {
      list = list.filter((s) => s.status === 'FINISHED');
    } else if (statusFilter === 'filler-free') {
      list = list.filter((s) => s.fillerGuide.isFillerFree);
    }

    list.sort((a, b) => {
      if (sortOrder === 'alpha') return a.title.localeCompare(b.title);
      if (sortOrder === 'score') return b.malScore - a.malScore || b.hypeScore - a.hypeScore;
      return b.hypeScore - a.hypeScore || b.malScore - a.malScore;
    });

    return list;
  }, [items, normalizedQuery, statusFilter, sortOrder]);

  const filteredRatedItems = useMemo(() => {
    if (!normalizedQuery) return myRatedSeries;
    return myRatedSeries.filter(({ series }) =>
      series.title.toLowerCase().includes(normalizedQuery)
    );
  }, [myRatedSeries, normalizedQuery]);

  const activeCount =
    navMode === 'mis-valoraciones' ? filteredRatedItems.length : filteredStandardItems.length;

  const hasActiveFilters =
    normalizedQuery.length > 0 || statusFilter !== 'all';

  return (
    <section className="mx-auto max-w-[1440px] px-4 pt-24 pb-12 sm:px-6 lg:px-10">
      {/* Cabecera limpia y cómoda */}
      <div className="mb-5 flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl sm:text-3xl font-extrabold tracking-tight text-white">
            {headingLabel}
          </h1>
          <p className="mt-1 text-xs sm:text-sm text-zinc-400 tabular-nums">
            {loading
              ? 'Sincronizando catálogo desde AniList...'
              : `${activeCount} serie${activeCount === 1 ? '' : 's'} disponible${
                  activeCount === 1 ? '' : 's'
                }`}
          </p>
        </div>

        <button
          type="button"
          onClick={onBackHome}
          className="inline-flex min-h-[42px] items-center gap-2 rounded-xl border border-[#27272A] bg-[#141519] px-4 text-xs sm:text-sm font-medium text-zinc-200 transition-colors hover:border-[#9333EA]/70 hover:text-white"
        >
          <ArrowLeft className="h-4 w-4" />
          <span>Volver al Inicio</span>
        </button>
      </div>

      {/* Navegación rápida entre secciones principales del catálogo */}
      {showCatalogSwitchTabs && (
        <div
          role="tablist"
          aria-label="Cambiar vista del catálogo"
          className="scrollbar-none mb-5 flex items-center gap-2 overflow-x-auto border-b border-zinc-800/80 pb-3"
        >
          {CATALOG_TABS.map((tab) => {
            const active = navMode === tab.mode;
            return (
              <button
                key={tab.mode}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => onSwitchCatalogTab(tab.mode)}
                className={`shrink-0 rounded-lg px-4 py-2 text-xs sm:text-sm font-semibold transition-colors whitespace-nowrap ${
                  active
                    ? 'bg-[#7C3AED] text-white shadow-sm shadow-[#7C3AED]/30'
                    : 'border border-[#27272A] bg-[#141519] text-zinc-300 hover:border-zinc-700 hover:text-white'
                }`}
              >
                {tab.label}
              </button>
            );
          })}
        </div>
      )}

      {/* Barra cómoda de búsqueda local, filtros y ordenamiento */}
      {!loading && items.length > 0 && (
        <div className="mb-6 flex flex-col gap-3 rounded-2xl border border-[#27272A] bg-[#111217] p-3.5 sm:flex-row sm:flex-wrap sm:items-center sm:justify-between">
          <div className="relative flex-1 min-w-[210px] sm:max-w-xs">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-zinc-500" />
            <input
              type="text"
              value={localQuery}
              onChange={(e) => setLocalQuery(e.target.value)}
              placeholder="Filtrar por título o género..."
              aria-label="Filtrar resultados de esta lista"
              className="h-10 w-full rounded-xl border border-[#27272A] bg-[#08080A] pl-9 pr-8 text-xs sm:text-sm text-white placeholder:text-zinc-500 focus:border-[#9333EA] focus:outline-none"
            />
            {localQuery && (
              <button
                type="button"
                onClick={() => setLocalQuery('')}
                aria-label="Limpiar filtro de texto"
                className="absolute right-2.5 top-1/2 -translate-y-1/2 text-zinc-400 hover:text-white"
              >
                <X className="h-3.5 w-3.5" />
              </button>
            )}
          </div>

          {!isPersonalView && (
            <div className="flex flex-wrap items-center gap-2">
              <div className="inline-flex items-center gap-1 rounded-xl border border-[#27272A] bg-[#08080A] p-1">
                {navMode !== 'en-emision' && (
                  <>
                    <button
                      type="button"
                      onClick={() => setStatusFilter('all')}
                      className={`rounded-lg px-2.5 py-1.5 text-xs font-semibold transition-colors ${
                        statusFilter === 'all'
                          ? 'bg-[#23252B] text-white'
                          : 'text-zinc-400 hover:text-white'
                      }`}
                    >
                      Todos
                    </button>
                    <button
                      type="button"
                      onClick={() => setStatusFilter('releasing')}
                      className={`rounded-lg px-2.5 py-1.5 text-xs font-semibold transition-colors ${
                        statusFilter === 'releasing'
                          ? 'bg-[#7C3AED] text-white'
                          : 'text-zinc-400 hover:text-white'
                      }`}
                    >
                      En Emisión
                    </button>
                    <button
                      type="button"
                      onClick={() => setStatusFilter('finished')}
                      className={`rounded-lg px-2.5 py-1.5 text-xs font-semibold transition-colors ${
                        statusFilter === 'finished'
                          ? 'bg-[#7C3AED] text-white'
                          : 'text-zinc-400 hover:text-white'
                      }`}
                    >
                      Finalizados
                    </button>
                  </>
                )}

                <button
                  type="button"
                  onClick={() =>
                    setStatusFilter((prev) =>
                      prev === 'filler-free' ? 'all' : 'filler-free'
                    )
                  }
                  className={`inline-flex items-center gap-1 rounded-lg px-2.5 py-1.5 text-xs font-semibold transition-colors ${
                    statusFilter === 'filler-free'
                      ? 'bg-[#7C3AED] text-white'
                      : 'text-zinc-400 hover:text-white'
                  }`}
                >
                  <Sparkles className="h-3 w-3" />
                  <span>0% Relleno</span>
                </button>
              </div>

              <label className="inline-flex items-center gap-2 rounded-xl border border-[#27272A] bg-[#08080A] px-3 py-1.5 text-xs text-zinc-400">
                <Filter className="h-3.5 w-3.5 text-[#C084FC]" />
                <select
                  value={sortOrder}
                  onChange={(e) => setSortOrder(e.target.value as SortOrder)}
                  aria-label="Ordenar catálogo"
                  className="bg-transparent font-semibold text-zinc-200 focus:outline-none"
                >
                  <option value="hype" className="bg-[#141519]">
                    Más populares
                  </option>
                  <option value="score" className="bg-[#141519]">
                    Mejor puntuación
                  </option>
                  <option value="alpha" className="bg-[#141519]">
                    Alfabético (A-Z)
                  </option>
                </select>
              </label>
            </div>
          )}
        </div>
      )}

      {/* Contenido principal */}
      {loading ? (
        <RadarLoaderInline label="Cargando catálogo en tiempo real..." />
      ) : isPersonalView && items.length === 0 ? (
        <div className="rounded-2xl border border-[#27272A] bg-[#141519] p-8 text-center">
          <span className="mx-auto flex h-12 w-12 items-center justify-center rounded-xl bg-[#9333EA]/15 text-[#9333EA]">
            {navMode === 'mi-lista' ? (
              <Bookmark className="h-6 w-6" />
            ) : (
              <Star className="h-6 w-6" />
            )}
          </span>
          <h2 className="mt-4 font-display text-lg font-bold text-white">
            {navMode === 'mi-lista'
              ? 'Tu lista de seguimiento está vacía'
              : 'Aún no has calificado ningún anime'}
          </h2>
          <p className="mx-auto mt-1.5 max-w-md text-xs sm:text-sm text-zinc-400">
            {navMode === 'mi-lista'
              ? 'Presiona el icono de marcador en cualquier portada para seguir sus estrenos aquí.'
              : 'Califica tus animes favoritos de 1 a 10 estrellas para ver aquí tu historial.'}
          </p>
          <button
            type="button"
            onClick={onBackHome}
            className="mt-5 inline-flex min-h-[44px] items-center rounded-lg bg-[#7C3AED] px-5 text-xs sm:text-sm font-semibold text-white transition-colors hover:bg-[#9333EA]"
          >
            Explorar catálogo
          </button>
        </div>
      ) : activeCount === 0 ? (
        <div className="rounded-2xl border border-[#27272A] bg-[#141519] p-8 text-center">
          <p className="text-sm text-zinc-300">
            No encontramos series con esos filtros en esta vista.
          </p>
          {hasActiveFilters && (
            <button
              type="button"
              onClick={() => {
                setLocalQuery('');
                setStatusFilter('all');
              }}
              className="mt-4 inline-flex min-h-[40px] items-center rounded-lg bg-[#7C3AED] px-4 text-xs font-semibold text-white hover:bg-[#9333EA]"
            >
              Limpiar filtros
            </button>
          )}
        </div>
      ) : navMode === 'mis-valoraciones' ? (
        <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 xl:grid-cols-6 sm:gap-5">
          {filteredRatedItems.map(({ series, userScore }) => (
            <div key={series.id} className="space-y-2">
              <SeriesCard
                series={series}
                nowMs={nowMs}
                variant="grid"
                showCountdown
                isInWatchlist={isInWatchlist(series)}
                userRating={userScore}
                onToggleWatchlist={onToggleWatchlist}
                onOpenDetail={onSelectSeries}
              />
              <div className="flex items-center justify-between rounded-lg border border-[#27272A] bg-[#141519] px-2.5 py-1.5 text-xs">
                <span className="text-zinc-400">Tu nota</span>
                <span className="inline-flex items-center gap-1 font-mono font-bold text-amber-400 tabular-nums">
                  <Star className="h-3.5 w-3.5 fill-amber-400 text-amber-400" />
                  {userScore} / 10
                </span>
              </div>
            </div>
          ))}
        </div>
      ) : (
        <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 xl:grid-cols-6 sm:gap-5">
          {filteredStandardItems.map((series) => (
            <SeriesCard
              key={series.id}
              series={series}
              nowMs={nowMs}
              variant="grid"
              showCountdown
              isInWatchlist={isInWatchlist(series)}
              userRating={getUserRating(series)}
              onToggleWatchlist={onToggleWatchlist}
              onOpenDetail={onSelectSeries}
            />
          ))}
        </div>
      )}
    </section>
  );
}
