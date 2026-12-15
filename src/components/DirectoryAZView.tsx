import { useEffect, useMemo, useState } from 'react';
import {
  ArrowLeft,
  Filter,
  LayoutGrid,
  List,
  ListOrdered,
  Search,
  Sparkles,
  X,
} from 'lucide-react';
import { fetchAnimeDirectoryAZ } from '../services/anilistApi';
import { AnimeSeries, NavFilterMode } from '../types/series';
import { SeriesCard } from './SeriesCard';
import { SeriesCardSkeleton } from './SeriesCardSkeleton';

interface DirectoryAZViewProps {
  baseCatalog: AnimeSeries[];
  nowMs: number;
  isInWatchlist: (series: AnimeSeries) => boolean;
  getUserRating: (series: AnimeSeries) => number | null;
  onToggleWatchlist: (series: AnimeSeries) => void;
  onSelectSeries: (series: AnimeSeries) => void;
  onSwitchCatalogTab: (mode: NavFilterMode) => void;
  onBackHome: () => void;
}

const LETTERS = ['Todos', ...'ABCDEFGHIJKLMNOPQRSTUVWXYZ'.split('')];

const CATALOG_TABS: { mode: NavFilterMode; label: string }[] = [
  { mode: 'en-emision', label: 'En Emisión' },
  { mode: 'popular', label: 'Más Populares' },
  { mode: 'guias-manga', label: 'Guías Manga' },
  { mode: 'directorio-az', label: 'Directorio A-Z' },
];

type DirectorySort = 'alpha' | 'score' | 'hype';
type ViewLayout = 'grid' | 'list';

export function DirectoryAZView({
  baseCatalog,
  nowMs,
  isInWatchlist,
  getUserRating,
  onToggleWatchlist,
  onSelectSeries,
  onSwitchCatalogTab,
  onBackHome,
}: DirectoryAZViewProps) {
  const [selectedLetter, setSelectedLetter] = useState('Todos');
  const [rawItems, setRawItems] = useState<AnimeSeries[]>(baseCatalog);
  const [localQuery, setLocalQuery] = useState('');
  const [onlyFillerFree, setOnlyFillerFree] = useState(false);
  const [sortOrder, setSortOrder] = useState<DirectorySort>('alpha');
  const [viewLayout, setViewLayout] = useState<ViewLayout>('grid');
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (selectedLetter === 'Todos') {
      setRawItems(baseCatalog);
      return;
    }

    const controller = new AbortController();
    setLoading(true);
    fetchAnimeDirectoryAZ(selectedLetter, controller.signal)
      .then((res) => {
        if (!controller.signal.aborted) {
          const filteredLocal = baseCatalog.filter((s) =>
            s.title.toUpperCase().startsWith(selectedLetter)
          );
          const localIds = new Set(filteredLocal.map((l) => l.animeMalId));
          const merged = [
            ...filteredLocal,
            ...res.filter(
              (r) =>
                !localIds.has(r.animeMalId) &&
                r.title.toUpperCase().startsWith(selectedLetter)
            ),
          ];
          setRawItems(merged);
          setLoading(false);
        }
      })
      .catch(() => {
        if (!controller.signal.aborted) {
          setRawItems(
            baseCatalog.filter((s) =>
              s.title.toUpperCase().startsWith(selectedLetter)
            )
          );
          setLoading(false);
        }
      });

    return () => controller.abort();
  }, [selectedLetter, baseCatalog]);

  const visibleItems = useMemo(() => {
    const q = localQuery.trim().toLowerCase();
    let list = [...rawItems];

    if (q) {
      list = list.filter(
        (s) =>
          s.title.toLowerCase().includes(q) ||
          s.altTitle?.toLowerCase().includes(q) ||
          s.genres.some((g) => g.toLowerCase().includes(q))
      );
    }

    if (onlyFillerFree) {
      list = list.filter((s) => s.fillerGuide.isFillerFree);
    }

    list.sort((a, b) => {
      if (sortOrder === 'score') return b.malScore - a.malScore || a.title.localeCompare(b.title);
      if (sortOrder === 'hype') return b.hypeScore - a.hypeScore || a.title.localeCompare(b.title);
      return a.title.localeCompare(b.title);
    });

    return list;
  }, [rawItems, localQuery, onlyFillerFree, sortOrder]);

  return (
    <section className="mx-auto max-w-[1440px] px-4 pt-24 pb-12 sm:px-6 lg:px-10">
      <div className="mb-5 flex flex-wrap items-end justify-between gap-4">
        <div>
          <div className="flex items-center gap-2.5">
            <ListOrdered className="h-6 w-6 text-[#9333EA]" />
            <h1 className="font-display text-2xl sm:text-3xl font-extrabold tracking-tight text-white">
              Directorio Completo (A-Z)
            </h1>
          </div>
          <p className="mt-1 text-xs sm:text-sm text-zinc-400 tabular-nums">
            {loading
              ? 'Consultando AniList...'
              : `${visibleItems.length} serie${visibleItems.length === 1 ? '' : 's'} listada${
                  visibleItems.length === 1 ? '' : 's'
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

      {/* Pestañas unificadas del catálogo */}
      <div
        role="tablist"
        aria-label="Cambiar vista del catálogo"
        className="scrollbar-none mb-5 flex items-center gap-2 overflow-x-auto border-b border-zinc-800/80 pb-3"
      >
        {CATALOG_TABS.map((tab) => {
          const active = tab.mode === 'directorio-az';
          return (
            <button
              key={tab.mode}
              type="button"
              role="tab"
              aria-selected={active}
              onClick={() => {
                if (!active) onSwitchCatalogTab(tab.mode);
              }}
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

      {/* Panel cómodo de controles A-Z + filtro + orden + vista */}
      <div className="mb-6 space-y-3 rounded-2xl border border-[#27272A] bg-[#111217] p-3.5">
        <div className="flex flex-col gap-3 sm:flex-row sm:flex-wrap sm:items-center sm:justify-between">
          <div className="relative flex-1 min-w-[210px] sm:max-w-xs">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-zinc-500" />
            <input
              type="text"
              value={localQuery}
              onChange={(e) => setLocalQuery(e.target.value)}
              placeholder="Filtrar título o género..."
              aria-label="Filtrar en el directorio"
              className="h-10 w-full rounded-xl border border-[#27272A] bg-[#08080A] pl-9 pr-8 text-xs sm:text-sm text-white placeholder:text-zinc-500 focus:border-[#9333EA] focus:outline-none"
            />
            {localQuery && (
              <button
                type="button"
                onClick={() => setLocalQuery('')}
                aria-label="Limpiar filtro"
                className="absolute right-2.5 top-1/2 -translate-y-1/2 text-zinc-400 hover:text-white"
              >
                <X className="h-3.5 w-3.5" />
              </button>
            )}
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => setOnlyFillerFree((prev) => !prev)}
              className={`inline-flex h-10 items-center gap-1.5 rounded-xl border px-3 text-xs font-semibold transition-colors ${
                onlyFillerFree
                  ? 'border-[#9333EA] bg-[#7C3AED] text-white'
                  : 'border-[#27272A] bg-[#08080A] text-zinc-300 hover:text-white'
              }`}
            >
              <Sparkles className="h-3.5 w-3.5" />
              <span>0% Relleno</span>
            </button>

            <label className="inline-flex h-10 items-center gap-2 rounded-xl border border-[#27272A] bg-[#08080A] px-3 text-xs text-zinc-400">
              <Filter className="h-3.5 w-3.5 text-[#C084FC]" />
              <select
                value={sortOrder}
                onChange={(e) => setSortOrder(e.target.value as DirectorySort)}
                aria-label="Ordenar directorio"
                className="bg-transparent font-semibold text-zinc-200 focus:outline-none"
              >
                <option value="alpha" className="bg-[#141519]">
                  Alfabético (A-Z)
                </option>
                <option value="score" className="bg-[#141519]">
                  Mejor puntuación
                </option>
                <option value="hype" className="bg-[#141519]">
                  Más populares
                </option>
              </select>
            </label>

            <div
              role="group"
              aria-label="Cambiar modo de vista"
              className="inline-flex h-10 items-center rounded-xl border border-[#27272A] bg-[#08080A] p-1"
            >
              <button
                type="button"
                onClick={() => setViewLayout('grid')}
                aria-label="Vista cuadrícula"
                title="Cuadrícula"
                className={`flex h-8 w-8 items-center justify-center rounded-lg transition-colors ${
                  viewLayout === 'grid' ? 'bg-[#7C3AED] text-white' : 'text-zinc-400 hover:text-white'
                }`}
              >
                <LayoutGrid className="h-4 w-4" />
              </button>
              <button
                type="button"
                onClick={() => setViewLayout('list')}
                aria-label="Vista lista compacta"
                title="Lista compacta"
                className={`flex h-8 w-8 items-center justify-center rounded-lg transition-colors ${
                  viewLayout === 'list' ? 'bg-[#7C3AED] text-white' : 'text-zinc-400 hover:text-white'
                }`}
              >
                <List className="h-4 w-4" />
              </button>
            </div>
          </div>
        </div>

        {/* Barra A-Z ordenada */}
        <div className="scrollbar-none flex items-center gap-1.5 overflow-x-auto border-t border-zinc-800/80 pt-3 sm:flex-wrap">
          {LETTERS.map((letter) => {
            const isSelected = selectedLetter === letter;
            return (
              <button
                key={letter}
                type="button"
                onClick={() => setSelectedLetter(letter)}
                className={`min-h-[34px] min-w-[34px] shrink-0 rounded-lg px-2.5 py-1 font-mono text-xs font-semibold transition-colors ${
                  isSelected
                    ? 'bg-[#7C3AED] text-white shadow-sm'
                    : 'bg-[#08080A] text-zinc-300 border border-[#27272A] hover:border-zinc-700 hover:text-white'
                }`}
              >
                {letter}
              </button>
            );
          })}
        </div>
      </div>

      {loading ? (
        <SeriesCardSkeleton variant={viewLayout} count={viewLayout === 'list' ? 6 : 12} />
      ) : visibleItems.length === 0 ? (
        <div className="rounded-2xl border border-[#27272A] bg-[#141519] p-8 text-center">
          <p className="text-sm text-zinc-300">
            No hay títulos que coincidan con “{selectedLetter}” y tus filtros actuales.
          </p>
          {(localQuery || onlyFillerFree || selectedLetter !== 'Todos') && (
            <button
              type="button"
              onClick={() => {
                setLocalQuery('');
                setOnlyFillerFree(false);
                setSelectedLetter('Todos');
              }}
              className="mt-4 inline-flex min-h-[40px] items-center rounded-lg bg-[#7C3AED] px-4 text-xs font-semibold text-white hover:bg-[#9333EA]"
            >
              Mostrar todo el catálogo
            </button>
          )}
        </div>
      ) : viewLayout === 'list' ? (
        <div className="space-y-2.5">
          {visibleItems.map((series) => (
            <SeriesCard
              key={series.id}
              series={series}
              nowMs={nowMs}
              variant="list"
              showCountdown={series.status === 'RELEASING'}
              isInWatchlist={isInWatchlist(series)}
              userRating={getUserRating(series)}
              onToggleWatchlist={onToggleWatchlist}
              onOpenDetail={onSelectSeries}
            />
          ))}
        </div>
      ) : (
        <div className="grid grid-cols-2 gap-3.5 sm:grid-cols-3 sm:gap-4 md:grid-cols-4 lg:grid-cols-5 lg:gap-5 xl:grid-cols-6">
          {visibleItems.map((series) => (
            <SeriesCard
              key={series.id}
              series={series}
              nowMs={nowMs}
              variant="grid"
              showCountdown={series.status === 'RELEASING'}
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
