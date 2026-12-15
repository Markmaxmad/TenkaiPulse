import { ChangeEvent, FormEvent, useMemo, useRef, useState } from 'react';
import {
  ArrowLeft,
  BellRing,
  Bookmark,
  CheckCircle2,
  Download,
  Filter,
  LayoutGrid,
  List,
  Loader2,
  Plus,
  RefreshCw,
  Search,
  Share2,
  Sparkles,
  Star,
  Tv,
  Upload,
  X,
} from 'lucide-react';
import { fetchAniListUserAnimeList } from '../services/anilistApi';
import {
  exportPersonalBackupJson,
  findTrackerEntryForSeries,
  parsePersonalBackupJson,
  WATCH_STATUS_META,
} from '../services/personalTracking';
import {
  AnimeSeries,
  NavFilterMode,
  PersonalTrackerItem,
  StreamingPlatform,
  WatchStatus,
} from '../types/series';
import { CoverImage } from './CoverImage';
import { SeriesCard } from './SeriesCard';
import { SeriesCardSkeleton } from './SeriesCardSkeleton';

interface CatalogSectionViewProps {
  navMode: NavFilterMode;
  headingLabel: string;
  items: AnimeSeries[];
  myRatedSeries: Array<{ series: AnimeSeries; userScore: number }>;
  personalTracker: Record<number, PersonalTrackerItem>;
  subscribedPlatforms: StreamingPlatform[];
  loading: boolean;
  nowMs: number;
  isInWatchlist: (series: AnimeSeries) => boolean;
  getUserRating: (series: AnimeSeries) => number | null;
  onToggleWatchlist: (series: AnimeSeries) => void;
  onUpdateWatchStatus: (series: AnimeSeries, status: WatchStatus) => void;
  onIncrementEpisode: (series: AnimeSeries, delta?: number) => void;
  onImportBackup: (items: PersonalTrackerItem[], platforms?: StreamingPlatform[]) => void;
  onShareWeek: () => void;
  onSelectSeries: (series: AnimeSeries) => void;
  onSwitchCatalogTab: (mode: NavFilterMode) => void;
  onBackHome: () => void;
}

type StatusFilter = 'all' | 'releasing' | 'finished' | 'filler-free' | 'my-platforms';
type SortOrder = 'score' | 'hype' | 'alpha';
type ViewLayout = 'grid' | 'list';
type TrackerTab = 'all' | WatchStatus;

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
  personalTracker,
  subscribedPlatforms,
  loading,
  nowMs,
  isInWatchlist,
  getUserRating,
  onToggleWatchlist,
  onUpdateWatchStatus,
  onIncrementEpisode,
  onImportBackup,
  onShareWeek,
  onSelectSeries,
  onSwitchCatalogTab,
  onBackHome,
}: CatalogSectionViewProps) {
  const [localQuery, setLocalQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState<StatusFilter>('all');
  const [sortOrder, setSortOrder] = useState<SortOrder>(
    navMode === 'popular' ? 'score' : 'hype'
  );
  const [viewLayout, setViewLayout] = useState<ViewLayout>('grid');
  const [trackerTab, setTrackerTab] = useState<TrackerTab>('all');

  const [anilistUsername, setAnilistUsername] = useState('');
  const [syncingAniList, setSyncingAniList] = useState(false);
  const [syncMessage, setSyncMessage] = useState<string | null>(null);
  const [syncError, setSyncError] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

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

    if (navMode === 'mi-lista' && trackerTab !== 'all') {
      list = list.filter((s) => {
        const entry = findTrackerEntryForSeries(personalTracker, s);
        const st = entry?.status || 'watching';
        return st === trackerTab;
      });
    }

    if (statusFilter === 'releasing') {
      list = list.filter((s) => s.status === 'RELEASING');
    } else if (statusFilter === 'finished') {
      list = list.filter((s) => s.status === 'FINISHED');
    } else if (statusFilter === 'filler-free') {
      list = list.filter((s) => s.fillerGuide.isFillerFree);
    } else if (statusFilter === 'my-platforms' && subscribedPlatforms.length > 0) {
      list = list.filter((s) =>
        s.platforms?.some((p) => subscribedPlatforms.includes(p))
      );
    }

    list.sort((a, b) => {
      if (sortOrder === 'alpha') return a.title.localeCompare(b.title);
      if (sortOrder === 'score') return b.malScore - a.malScore || b.hypeScore - a.hypeScore;
      return b.hypeScore - a.hypeScore || b.malScore - a.malScore;
    });

    return list;
  }, [
    items,
    normalizedQuery,
    navMode,
    trackerTab,
    personalTracker,
    statusFilter,
    subscribedPlatforms,
    sortOrder,
  ]);

  const filteredRatedItems = useMemo(() => {
    if (!normalizedQuery) return myRatedSeries;
    return myRatedSeries.filter(({ series }) =>
      series.title.toLowerCase().includes(normalizedQuery)
    );
  }, [myRatedSeries, normalizedQuery]);

  const activeCount =
    navMode === 'mis-valoraciones' ? filteredRatedItems.length : filteredStandardItems.length;

  const hasActiveFilters =
    normalizedQuery.length > 0 || statusFilter !== 'all' || trackerTab !== 'all';

  const handleExportJson = () => {
    const json = exportPersonalBackupJson(personalTracker);
    const blob = new Blob([json], { type: 'application/json;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `tenkai-radar-lista-${new Date().toISOString().slice(0, 10)}.json`;
    document.body.appendChild(a);
    a.click();
    a.remove();
    window.setTimeout(() => URL.revokeObjectURL(url), 1000);
    setSyncError(null);
    setSyncMessage('Copia de seguridad JSON descargada correctamente.');
  };

  const handleFileChange = async (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    setSyncError(null);
    setSyncMessage(null);
    try {
      const text = await file.text();
      const { items: imported, subscribedPlatforms: importedPlatforms } =
        parsePersonalBackupJson(text);
      onImportBackup(imported, importedPlatforms);
      setSyncMessage(`Se importaron ${imported.length} animes desde tu copia de seguridad.`);
    } catch (err) {
      setSyncError(
        err instanceof Error ? err.message : 'No se pudo leer el archivo JSON.'
      );
    }
  };

  const handleAniListImport = async (e: FormEvent) => {
    e.preventDefault();
    const cleaned = anilistUsername.trim();
    if (!cleaned) return;
    setSyncError(null);
    setSyncMessage(null);
    setSyncingAniList(true);
    try {
      const imported = await fetchAniListUserAnimeList(cleaned);
      onImportBackup(imported);
      setSyncMessage(
        `¡Sincronizado con @${cleaned}! Se importaron ${imported.length} series públicas de AniList.`
      );
      setAnilistUsername('');
    } catch (err) {
      setSyncError(
        err instanceof Error
          ? err.message
          : 'No pudimos importar la lista pública de AniList.'
      );
    } finally {
      setSyncingAniList(false);
    }
  };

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

        <div className="flex flex-wrap items-center gap-2">
          {navMode === 'mi-lista' && (
            <button
              type="button"
              onClick={onShareWeek}
              className="inline-flex min-h-[42px] items-center gap-2 rounded-xl border border-[#9333EA]/50 bg-[#7C3AED]/20 px-4 text-xs sm:text-sm font-semibold text-[#E9D5FF] transition-colors hover:bg-[#7C3AED] hover:text-white"
            >
              <Share2 className="h-4 w-4" />
              <span>Compartir mi semana</span>
            </button>
          )}

          <button
            type="button"
            onClick={onBackHome}
            className="inline-flex min-h-[42px] items-center gap-2 rounded-xl border border-[#27272A] bg-[#141519] px-4 text-xs sm:text-sm font-medium text-zinc-200 transition-colors hover:border-[#9333EA]/70 hover:text-white"
          >
            <ArrowLeft className="h-4 w-4" />
            <span>Volver al Inicio</span>
          </button>
        </div>
      </div>

      {/* Panel de Copia de Seguridad JSON & Sincronización AniList (exclusivo en Mi Lista) */}
      {navMode === 'mi-lista' && (
        <div className="mb-6 rounded-2xl border border-[#27272A] bg-[#141519] p-4 space-y-4">
          <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
            <div>
              <h2 className="font-display text-sm sm:text-base font-bold text-white">
                Seguimiento Personal y Copias de Seguridad (Local + AniList)
              </h2>
              <p className="text-xs text-zinc-400">
                Tu progreso vive guardado en tu navegador. Exporta tu JSON cuando quieras o importa tu lista pública de AniList.
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={handleExportJson}
                className="inline-flex min-h-[38px] items-center gap-1.5 rounded-xl border border-[#27272A] bg-[#08080A] px-3.5 text-xs font-semibold text-zinc-200 transition-colors hover:border-[#9333EA] hover:text-white"
              >
                <Download className="h-3.5 w-3.5 text-[#C084FC]" />
                <span>Exportar JSON</span>
              </button>

              <input
                ref={fileInputRef}
                type="file"
                accept=".json,application/json"
                onChange={handleFileChange}
                className="hidden"
              />
              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                className="inline-flex min-h-[38px] items-center gap-1.5 rounded-xl border border-[#27272A] bg-[#08080A] px-3.5 text-xs font-semibold text-zinc-200 transition-colors hover:border-emerald-400 hover:text-white"
              >
                <Upload className="h-3.5 w-3.5 text-emerald-400" />
                <span>Importar JSON</span>
              </button>

              <form onSubmit={handleAniListImport} className="flex items-center gap-1.5">
                <input
                  type="text"
                  value={anilistUsername}
                  onChange={(e) => setAnilistUsername(e.target.value)}
                  placeholder="Usuario público AniList..."
                  aria-label="Nombre de usuario de AniList"
                  className="h-[38px] w-44 sm:w-48 rounded-xl border border-[#27272A] bg-[#08080A] px-3 text-xs text-white placeholder:text-zinc-500 focus:border-[#9333EA] focus:outline-none"
                />
                <button
                  type="submit"
                  disabled={syncingAniList || !anilistUsername.trim()}
                  className="inline-flex h-[38px] items-center gap-1.5 rounded-xl bg-[#7C3AED] px-3.5 text-xs font-semibold text-white transition-colors hover:bg-[#9333EA] disabled:opacity-50"
                >
                  {syncingAniList ? (
                    <Loader2 className="h-3.5 w-3.5 animate-spin" />
                  ) : (
                    <RefreshCw className="h-3.5 w-3.5" />
                  )}
                  <span>Sincronizar</span>
                </button>
              </form>
            </div>
          </div>

          {syncMessage && (
            <div className="flex items-center gap-2 rounded-xl border border-emerald-500/40 bg-emerald-500/10 px-3.5 py-2 text-xs text-emerald-200">
              <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-400" />
              <span>{syncMessage}</span>
            </div>
          )}

          {syncError && (
            <div className="rounded-xl border border-rose-500/40 bg-rose-500/10 px-3.5 py-2 text-xs text-rose-200">
              {syncError}
            </div>
          )}

          {/* Filtros por estado en Mi Lista */}
          <div className="flex flex-wrap items-center gap-2 border-t border-zinc-800 pt-3">
            {(
              [
                { id: 'all', label: 'Todos' },
                { id: 'watching', label: 'Viendo' },
                { id: 'plan', label: 'Pendiente' },
                { id: 'completed', label: 'Completado' },
                { id: 'dropped', label: 'Abandonado' },
              ] as const
            ).map((st) => (
              <button
                key={st.id}
                type="button"
                onClick={() => setTrackerTab(st.id)}
                className={`rounded-lg px-3 py-1.5 text-xs font-semibold transition-colors ${
                  trackerTab === st.id
                    ? 'bg-[#7C3AED] text-white'
                    : 'border border-[#27272A] bg-[#08080A] text-zinc-300 hover:text-white'
                }`}
              >
                {st.label}
              </button>
            ))}
          </div>
        </div>
      )}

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

      {/* Barra cómoda de búsqueda local, filtros, ordenamiento y modo vista */}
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

          <div className="flex flex-wrap items-center gap-2">
            {!isPersonalView && (
              <>
                <div className="inline-flex flex-wrap items-center gap-1 rounded-xl border border-[#27272A] bg-[#08080A] p-1">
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

                  {subscribedPlatforms.length > 0 && (
                    <button
                      type="button"
                      onClick={() =>
                        setStatusFilter((prev) =>
                          prev === 'my-platforms' ? 'all' : 'my-platforms'
                        )
                      }
                      className={`inline-flex items-center gap-1 rounded-lg px-2.5 py-1.5 text-xs font-semibold transition-colors ${
                        statusFilter === 'my-platforms'
                          ? 'bg-[#7C3AED] text-white'
                          : 'text-zinc-400 hover:text-white'
                      }`}
                    >
                      <Tv className="h-3 w-3" />
                      <span>Mis plataformas</span>
                    </button>
                  )}
                </div>

                <label className="inline-flex h-10 items-center gap-2 rounded-xl border border-[#27272A] bg-[#08080A] px-3 text-xs text-zinc-400">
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
              </>
            )}

            {navMode !== 'mi-lista' && (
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
            )}
          </div>
        </div>
      )}

      {/* Contenido principal */}
      {loading ? (
        <SeriesCardSkeleton variant={viewLayout} count={viewLayout === 'list' ? 6 : 12} />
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
              ? 'Presiona el icono de marcador en cualquier portada para seguir sus estrenos o importa tu lista pública de AniList arriba.'
              : 'Califica tus animes favoritos de 1 a 10 estrellas en su ficha para ver aquí tu historial.'}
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
                setTrackerTab('all');
              }}
              className="mt-4 inline-flex min-h-[40px] items-center rounded-lg bg-[#7C3AED] px-4 text-xs font-semibold text-white hover:bg-[#9333EA]"
            >
              Limpiar filtros
            </button>
          )}
        </div>
      ) : navMode === 'mi-lista' ? (
        /* Vista enriquecida de Seguimiento Personal */
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
          {filteredStandardItems.map((series) => {
            const tracker = findTrackerEntryForSeries(personalTracker, series);
            const status: WatchStatus = tracker?.status || 'watching';
            const watched = tracker?.episodesWatched ?? 0;
            const totalEp = tracker?.totalEpisodes ?? series.mangaBridge.totalEpisodes ?? null;
            const remaining = totalEp ? Math.max(0, totalEp - watched) : null;
            const pct = totalEp ? Math.min(100, Math.round((watched / totalEp) * 100)) : 0;

            const hasConfirmedSequel = Boolean(
              series.relations?.some(
                (r) => r.relationType === 'SEQUEL' && r.status === 'NOT_YET_RELEASED'
              )
            );
            const hasNewEp = Boolean(
              series.status === 'RELEASING' &&
                series.nextAiringEpisode &&
                series.nextAiringEpisode.episode - 1 > watched
            );

            return (
              <div
                key={series.id}
                className="flex gap-4 rounded-2xl border border-[#27272A] bg-[#141519] p-3.5 sm:p-4 transition-colors hover:border-[#9333EA]/60"
              >
                <button
                  type="button"
                  onClick={() => onSelectSeries(series)}
                  className="aspect-[2/3] w-20 sm:w-24 shrink-0 overflow-hidden rounded-xl bg-zinc-900"
                >
                  <CoverImage
                    src={series.coverUrl}
                    alt={series.title}
                    title={series.title}
                    className="h-full w-full"
                  />
                </button>

                <div className="min-w-0 flex-1 flex flex-col justify-between gap-2.5">
                  <div>
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <select
                        value={status}
                        onChange={(e) =>
                          onUpdateWatchStatus(series, e.target.value as WatchStatus)
                        }
                        aria-label={`Estado de ${series.title}`}
                        className={`rounded-lg border px-2 py-1 text-[11px] font-bold focus:outline-none ${WATCH_STATUS_META[status].badgeClass}`}
                      >
                        <option value="watching" className="bg-[#141519] text-white">
                          Viendo
                        </option>
                        <option value="plan" className="bg-[#141519] text-white">
                          Pendiente
                        </option>
                        <option value="completed" className="bg-[#141519] text-white">
                          Completado
                        </option>
                        <option value="dropped" className="bg-[#141519] text-white">
                          Abandonado
                        </option>
                      </select>

                      <div className="flex flex-wrap items-center gap-1.5">
                        {hasNewEp && (
                          <span className="inline-flex items-center gap-1 rounded-md border border-emerald-500/40 bg-emerald-500/15 px-2 py-0.5 text-[10px] font-bold text-emerald-300">
                            <BellRing className="h-3 w-3" />
                            Nuevo ep. disponible
                          </span>
                        )}
                        {hasConfirmedSequel && (
                          <span className="inline-flex items-center gap-1 rounded-md border border-amber-500/40 bg-amber-500/15 px-2 py-0.5 text-[10px] font-bold text-amber-300">
                            Secuela confirmada
                          </span>
                        )}
                      </div>
                    </div>

                    <button
                      type="button"
                      onClick={() => onSelectSeries(series)}
                      className="mt-1.5 block w-full text-left"
                    >
                      <h3 className="font-display text-sm sm:text-base font-bold text-white hover:text-[#C084FC] truncate">
                        {series.title}
                      </h3>
                    </button>

                    <div className="mt-1 flex flex-wrap items-center gap-2 text-xs text-zinc-400 tabular-nums">
                      <span className="font-mono font-semibold text-zinc-200">
                        {totalEp ? `Ep. ${watched} / ${totalEp}` : `${watched} ep. vistos`}
                      </span>
                      {remaining !== null && remaining > 0 && (
                        <span>· Faltan {remaining}</span>
                      )}
                      {remaining === 0 && totalEp !== null && (
                        <span className="text-emerald-400 font-semibold">· Al día</span>
                      )}
                    </div>

                    {totalEp && (
                      <div className="mt-2 h-1.5 w-full overflow-hidden rounded-full bg-[#08080A]">
                        <div
                          className="h-full bg-gradient-to-r from-[#7C3AED] to-[#C084FC] transition-all duration-300"
                          style={{ width: `${pct}%` }}
                        />
                      </div>
                    )}
                  </div>

                  <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
                    <div className="flex items-center gap-1.5">
                      <button
                        type="button"
                        onClick={() => onIncrementEpisode(series, 1)}
                        disabled={totalEp !== null && watched >= totalEp}
                        className="inline-flex items-center gap-1 rounded-lg bg-[#7C3AED] px-3 py-1.5 text-xs font-semibold text-white transition-colors hover:bg-[#9333EA] disabled:opacity-45"
                      >
                        <Plus className="h-3.5 w-3.5" />
                        <span>Siguiente episodio</span>
                      </button>

                      {watched > 0 && (
                        <button
                          type="button"
                          onClick={() => onIncrementEpisode(series, -1)}
                          aria-label="Restar un episodio"
                          className="rounded-lg border border-[#27272A] bg-[#08080A] px-2.5 py-1.5 text-xs font-semibold text-zinc-300 hover:text-white"
                        >
                          -1
                        </button>
                      )}
                    </div>

                    <button
                      type="button"
                      onClick={() => onToggleWatchlist(series)}
                      className="text-xs font-medium text-zinc-400 hover:text-rose-300"
                    >
                      Quitar
                    </button>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      ) : navMode === 'mis-valoraciones' ? (
        <div
          className={
            viewLayout === 'list'
              ? 'space-y-2.5'
              : 'grid grid-cols-2 gap-3.5 sm:grid-cols-3 sm:gap-4 md:grid-cols-4 lg:grid-cols-5 lg:gap-5 xl:grid-cols-6'
          }
        >
          {filteredRatedItems.map(({ series, userScore }) => (
            <div key={series.id} className="space-y-2">
              <SeriesCard
                series={series}
                nowMs={nowMs}
                variant={viewLayout}
                showCountdown
                isInWatchlist={isInWatchlist(series)}
                userRating={userScore}
                onToggleWatchlist={onToggleWatchlist}
                onOpenDetail={onSelectSeries}
              />
              {viewLayout === 'grid' && (
                <div className="flex items-center justify-between rounded-lg border border-[#27272A] bg-[#141519] px-2.5 py-1.5 text-xs">
                  <span className="text-zinc-400">Tu nota</span>
                  <span className="inline-flex items-center gap-1 font-mono font-bold text-amber-400 tabular-nums">
                    <Star className="h-3.5 w-3.5 fill-amber-400 text-amber-400" />
                    {userScore} / 10
                  </span>
                </div>
              )}
            </div>
          ))}
        </div>
      ) : viewLayout === 'list' ? (
        <div className="space-y-2.5">
          {filteredStandardItems.map((series) => (
            <SeriesCard
              key={series.id}
              series={series}
              nowMs={nowMs}
              variant="list"
              showCountdown
              isInWatchlist={isInWatchlist(series)}
              userRating={getUserRating(series)}
              onToggleWatchlist={onToggleWatchlist}
              onOpenDetail={onSelectSeries}
            />
          ))}
        </div>
      ) : (
        <div className="grid grid-cols-2 gap-3.5 sm:grid-cols-3 sm:gap-4 md:grid-cols-4 lg:grid-cols-5 lg:gap-5 xl:grid-cols-6">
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
