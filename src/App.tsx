import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { ArrowLeft, BookOpen, Calendar, ChevronRight, Loader2, Newspaper } from 'lucide-react';
import { AnimeDetailPage } from './components/AnimeDetailPage';
import { CarouselRow } from './components/CarouselRow';
import { DirectoryAZView } from './components/DirectoryAZView';
import { Header } from './components/Header';
import { HeroCarousel } from './components/HeroCarousel';
import { NewsSectionView } from './components/NewsSectionView';
import { SeriesCard } from './components/SeriesCard';
import { WeeklyCalendarView } from './components/WeeklyCalendarView';
import { SERIES_CATALOG, TENKAI_VAULT_BASE_URL } from './data/seriesCatalog';
import {
  fetchAnimeByTheme,
  fetchReleasingAnime,
  fetchSeriesByIdOrMalId,
  fetchUpcomingAnime,
  fetchWeeklyAiringSchedule,
  hydrateCuratedWithAniList,
  searchAnimeAniList,
} from './services/anilistApi';
import { fetchAnimeNews } from './services/newsApi';
import {
  AiringScheduleEntry,
  AniListRelationItem,
  AnimeNewsItem,
  AnimeSeries,
  NavFilterMode,
  ThemeFilter,
} from './types/series';

const SPOILER_STORAGE_KEY = 'tenkai_pulse_spoiler_free';

function parseAnimeIdFromHash(hash: string): number | null {
  const match = hash.match(/^#\/anime\/(\d+)/);
  if (!match) return null;
  const parsed = Number(match[1]);
  return Number.isFinite(parsed) && parsed > 0 ? parsed : null;
}

export default function App() {
  const [curatedCatalog, setCuratedCatalog] = useState<AnimeSeries[]>(SERIES_CATALOG);
  const [releasingNow, setReleasingNow] = useState<AnimeSeries[]>([]);
  const [upcomingNow, setUpcomingNow] = useState<AnimeSeries[]>([]);
  const [weeklySchedule, setWeeklySchedule] = useState<AiringScheduleEntry[]>([]);
  const [loadingSchedule, setLoadingSchedule] = useState(false);

  const [newsItems, setNewsItems] = useState<AnimeNewsItem[]>([]);
  const [loadingNews, setLoadingNews] = useState(false);

  const [navMode, setNavMode] = useState<NavFilterMode>('inicio');
  const [selectedTheme, setSelectedTheme] = useState<ThemeFilter | null>(null);
  const [themeResults, setThemeResults] = useState<AnimeSeries[]>([]);
  const [loadingTheme, setLoadingTheme] = useState(false);

  const [searchQuery, setSearchQuery] = useState('');
  const [liveSearchResults, setLiveSearchResults] = useState<AnimeSeries[]>([]);
  const [isSearchingLive, setIsSearchingLive] = useState(false);

  const [spoilerFreeMode, setSpoilerFreeMode] = useState<boolean>(() => {
    try {
      const saved = localStorage.getItem(SPOILER_STORAGE_KEY);
      return saved === null ? true : saved === 'true';
    } catch {
      return true;
    }
  });

  const [selectedSeries, setSelectedSeries] = useState<AnimeSeries | null>(null);
  const [loadingHashSeries, setLoadingHashSeries] = useState(false);
  const [nowMs, setNowMs] = useState<number>(() => Date.now());

  const savedScrollYRef = useRef<number>(0);

  // Reloj en tiempo real cada segundo para cuentas regresivas exactas
  useEffect(() => {
    const timer = window.setInterval(() => setNowMs(Date.now()), 1000);
    return () => window.clearInterval(timer);
  }, []);

  useEffect(() => {
    try {
      localStorage.setItem(SPOILER_STORAGE_KEY, String(spoilerFreeMode));
    } catch {
      // Ignore storage errors
    }
  }, [spoilerFreeMode]);

  // Carga inicial en tiempo real desde AniList GraphQL
  useEffect(() => {
    const controller = new AbortController();

    hydrateCuratedWithAniList(SERIES_CATALOG, controller.signal).then((hydrated) => {
      if (!controller.signal.aborted) {
        setCuratedCatalog(hydrated);
      }
    });

    fetchReleasingAnime(controller.signal)
      .then((list) => {
        if (!controller.signal.aborted) setReleasingNow(list);
      })
      .catch(() => {});

    fetchUpcomingAnime(controller.signal)
      .then((list) => {
        if (!controller.signal.aborted) setUpcomingNow(list);
      })
      .catch(() => {});

    return () => controller.abort();
  }, []);

  // Cargar Calendario Semanal real cuando el usuario entra a "calendario"
  useEffect(() => {
    if (navMode !== 'calendario' || weeklySchedule.length > 0) return;
    const controller = new AbortController();
    setLoadingSchedule(true);
    fetchWeeklyAiringSchedule(controller.signal)
      .then((entries) => {
        if (!controller.signal.aborted) {
          setWeeklySchedule(entries);
          setLoadingSchedule(false);
        }
      })
      .catch(() => {
        if (!controller.signal.aborted) setLoadingSchedule(false);
      });
    return () => controller.abort();
  }, [navMode, weeklySchedule.length]);

  // Cargar Noticias RSS cuando el usuario entra a "novedades"
  useEffect(() => {
    if (navMode !== 'novedades' || newsItems.length > 0) return;
    const controller = new AbortController();
    setLoadingNews(true);
    fetchAnimeNews(controller.signal)
      .then((items) => {
        if (!controller.signal.aborted) {
          setNewsItems(items);
          setLoadingNews(false);
        }
      })
      .catch(() => {
        if (!controller.signal.aborted) setLoadingNews(false);
      });
    return () => controller.abort();
  }, [navMode, newsItems.length]);

  // Búsqueda en vivo en AniList GraphQL
  useEffect(() => {
    const trimmed = searchQuery.trim();
    if (trimmed.length < 2) {
      setLiveSearchResults([]);
      setIsSearchingLive(false);
      return;
    }

    const controller = new AbortController();
    setIsSearchingLive(true);

    const timer = window.setTimeout(async () => {
      try {
        const res = await searchAnimeAniList(trimmed, controller.signal);
        if (!controller.signal.aborted) {
          setLiveSearchResults(res);
          setIsSearchingLive(false);
        }
      } catch {
        if (!controller.signal.aborted) setIsSearchingLive(false);
      }
    }, 320);

    return () => {
      window.clearTimeout(timer);
      controller.abort();
    };
  }, [searchQuery]);

  // Fusión inteligente: preserva guía de Tomo/Relleno curada
  const mergeWithCurated = useCallback(
    (liveList: AnimeSeries[]): AnimeSeries[] => {
      const curatedByMalId = new Map(curatedCatalog.map((c) => [c.animeMalId, c]));
      return liveList.map((live) => {
        const match = curatedByMalId.get(live.animeMalId);
        if (!match) return live;
        return {
          ...match,
          aniListId: live.aniListId || match.aniListId,
          status: live.status,
          nextAiringEpisode: live.nextAiringEpisode,
          platforms:
            live.platforms && live.platforms.length > 0 ? live.platforms : match.platforms,
          coverUrl: live.coverUrl || match.coverUrl,
          backdropUrl: live.backdropUrl || match.backdropUrl,
          trailerYoutubeId: match.trailerYoutubeId || live.trailerYoutubeId,
        };
      });
    },
    [curatedCatalog]
  );

  const heroSlides = useMemo(() => {
    const mergedReleasing = mergeWithCurated(releasingNow);
    const withTrailers = mergedReleasing.filter((s) => Boolean(s.trailerYoutubeId));
    const withoutTrailers = mergedReleasing.filter((s) => !s.trailerYoutubeId);
    const liveTop = [...withTrailers, ...withoutTrailers].slice(0, 5);

    if (liveTop.length >= 3) return liveTop;

    return curatedCatalog.filter((s) => Boolean(s.trailerYoutubeId)).slice(0, 5);
  }, [releasingNow, curatedCatalog, mergeWithCurated]);

  const radarWeeklyRow = useMemo(() => {
    const merged = mergeWithCurated(releasingNow);
    if (merged.length > 0) return merged;
    return curatedCatalog.filter((s) => s.status === 'RELEASING');
  }, [releasingNow, curatedCatalog, mergeWithCurated]);

  const upcomingRow = useMemo(
    () => mergeWithCurated(upcomingNow),
    [upcomingNow, mergeWithCurated]
  );

  const mangaBridgeRow = useMemo(
    () => [...curatedCatalog].sort((a, b) => b.hypeScore - a.hypeScore),
    [curatedCatalog]
  );

  const fillerFreeRow = useMemo(
    () => curatedCatalog.filter((s) => s.fillerGuide.isFillerFree),
    [curatedCatalog]
  );

  const allCombinedPool = useMemo(() => {
    const map = new Map<number, AnimeSeries>();
    for (const c of curatedCatalog) map.set(c.animeMalId, c);
    for (const r of mergeWithCurated(releasingNow)) map.set(r.animeMalId, r);
    for (const u of mergeWithCurated(upcomingNow)) {
      if (!map.has(u.animeMalId)) map.set(u.animeMalId, u);
    }
    return Array.from(map.values());
  }, [curatedCatalog, releasingNow, upcomingNow, mergeWithCurated]);

  const openAnimePage = useCallback(
    (series: AnimeSeries) => {
      if (!selectedSeries) {
        savedScrollYRef.current = window.scrollY;
      }
      setSelectedSeries(series);
      const routeId = series.aniListId || series.animeMalId;
      const targetHash = `#/anime/${routeId}`;
      if (window.location.hash !== targetHash) {
        window.location.hash = targetHash;
      }
      window.scrollTo({ top: 0, behavior: 'smooth' });
    },
    [selectedSeries]
  );

  const handleBackFromAnime = useCallback(() => {
    setSelectedSeries(null);
    setLoadingHashSeries(false);
    if (window.location.hash.startsWith('#/anime/')) {
      window.history.replaceState(
        null,
        '',
        window.location.pathname + window.location.search
      );
    }
    const targetY = savedScrollYRef.current;
    window.requestAnimationFrame(() => {
      window.scrollTo({ top: targetY, behavior: 'auto' });
    });
  }, []);

  // Sincronización con botón Atrás/Adelante del navegador y enlaces compartidos #/anime/:id
  useEffect(() => {
    let activeController: AbortController | null = null;

    const syncFromHash = () => {
      const hashId = parseAnimeIdFromHash(window.location.hash);
      if (hashId === null) {
        setSelectedSeries(null);
        setLoadingHashSeries(false);
        const targetY = savedScrollYRef.current;
        window.requestAnimationFrame(() => {
          window.scrollTo({ top: targetY, behavior: 'auto' });
        });
        return;
      }

      const found =
        allCombinedPool.find(
          (item) => item.aniListId === hashId || item.animeMalId === hashId
        ) ||
        liveSearchResults.find(
          (item) => item.aniListId === hashId || item.animeMalId === hashId
        );

      if (found) {
        setSelectedSeries(found);
        setLoadingHashSeries(false);
        window.scrollTo({ top: 0, behavior: 'smooth' });
        return;
      }

      activeController?.abort();
      activeController = new AbortController();
      setLoadingHashSeries(true);

      fetchSeriesByIdOrMalId(hashId, activeController.signal)
        .then((fetched) => {
          if (!activeController?.signal.aborted) {
            if (fetched) {
              const merged = mergeWithCurated([fetched])[0];
              setSelectedSeries(merged);
              window.scrollTo({ top: 0, behavior: 'smooth' });
            }
            setLoadingHashSeries(false);
          }
        })
        .catch(() => {
          if (!activeController?.signal.aborted) {
            setLoadingHashSeries(false);
          }
        });
    };

    if (parseAnimeIdFromHash(window.location.hash) !== null) {
      syncFromHash();
    }

    window.addEventListener('hashchange', syncFromHash);
    return () => {
      activeController?.abort();
      window.removeEventListener('hashchange', syncFromHash);
    };
  }, [allCombinedPool, liveSearchResults, mergeWithCurated]);

  const handleSelectNavMode = (mode: NavFilterMode) => {
    setSearchQuery('');
    setSelectedSeries(null);
    setLoadingHashSeries(false);
    if (window.location.hash.startsWith('#/anime/')) {
      window.history.replaceState(
        null,
        '',
        window.location.pathname + window.location.search
      );
    }
    setNavMode(mode);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleSelectTheme = (theme: ThemeFilter) => {
    setSearchQuery('');
    setSelectedSeries(null);
    setLoadingHashSeries(false);
    if (window.location.hash.startsWith('#/anime/')) {
      window.history.replaceState(
        null,
        '',
        window.location.pathname + window.location.search
      );
    }
    setSelectedTheme(theme);
    setNavMode('tema');
    setLoadingTheme(true);
    window.scrollTo({ top: 0, behavior: 'smooth' });

    fetchAnimeByTheme(theme)
      .then((list) => {
        setThemeResults(mergeWithCurated(list));
        setLoadingTheme(false);
      })
      .catch(() => {
        setThemeResults([]);
        setLoadingTheme(false);
      });
  };

  const handleSurpriseMe = () => {
    const pool = allCombinedPool;
    if (pool.length === 0) return;
    const randomPick = pool[Math.floor(Math.random() * pool.length)];
    openAnimePage(randomPick);
  };

  const handleSelectRelatedAnime = (rel: AniListRelationItem) => {
    const existing = allCombinedPool.find(
      (item) =>
        item.aniListId === rel.id ||
        (rel.malId && item.animeMalId === rel.malId)
    );
    if (existing) {
      openAnimePage(existing);
      return;
    }

    openAnimePage({
      id: `al-${rel.id}`,
      aniListId: rel.id,
      animeMalId: rel.malId || rel.id,
      title: rel.title,
      status: rel.status,
      nextAiringEpisode: null,
      hypeScore: 85,
      malScore: 8.0,
      demographics: [],
      genres: [rel.format],
      shortSynopsisSafe: 'Ficha relacionada sincronizada desde AniList.',
      coverUrl: rel.coverUrl,
      backdropUrl: rel.coverUrl,
      mangaBridge: {
        volumeLabel: 'Obra base',
        chapterLabel: rel.status === 'RELEASING' ? 'En emisión' : 'Finalizado',
        format: 'Manga',
        totalEpisodes: null,
        rows: [],
      },
      fillerGuide: {
        canonPercentage: 100,
        fillerPercentage: 0,
        isFillerFree: true,
        skippableEpisodes: [],
      },
      isCurated: false,
    });
  };

  const searchMatches = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return [];
    const localMatches = curatedCatalog.filter(
      (s) =>
        s.title.toLowerCase().includes(q) ||
        (s.altTitle?.toLowerCase().includes(q) ?? false) ||
        s.genres.some((g) => g.toLowerCase().includes(q))
    );
    const localIds = new Set(localMatches.map((m) => m.animeMalId));
    const mergedLive = mergeWithCurated(liveSearchResults).filter(
      (l) => !localIds.has(l.animeMalId)
    );
    return [...localMatches, ...mergedLive];
  }, [curatedCatalog, liveSearchResults, searchQuery, mergeWithCurated]);

  const filteredGridItems = useMemo(() => {
    switch (navMode) {
      case 'popular':
        return [...allCombinedPool].sort((a, b) => b.malScore - a.malScore);
      case 'en-emision':
        return radarWeeklyRow;
      case 'guias-manga':
        return curatedCatalog;
      case 'tema':
        return themeResults;
      default:
        return [];
    }
  }, [navMode, allCombinedPool, radarWeeklyRow, curatedCatalog, themeResults]);

  const navHeadingLabel = useMemo(() => {
    switch (navMode) {
      case 'popular':
        return 'Más Populares';
      case 'en-emision':
        return 'En Emisión Ahora (Radar en Vivo)';
      case 'guias-manga':
        return 'Guías Manga (Puente Anime → Tomo)';
      case 'tema':
        return `Tema: ${selectedTheme?.labelEs || ''}`;
      default:
        return '';
    }
  }, [navMode, selectedTheme]);

  const activeAnimePageSeries = useMemo(() => {
    if (!selectedSeries) return null;
    return (
      allCombinedPool.find((s) => s.id === selectedSeries.id) ||
      liveSearchResults.find((s) => s.id === selectedSeries.id) ||
      selectedSeries
    );
  }, [selectedSeries, allCombinedPool, liveSearchResults]);

  return (
    <div className="min-h-screen overflow-x-hidden bg-[#08080A] text-zinc-100 flex flex-col">
      <Header
        navMode={navMode}
        selectedTheme={selectedTheme}
        onSelectNavMode={handleSelectNavMode}
        onSelectTheme={handleSelectTheme}
        onSurpriseMe={handleSurpriseMe}
        searchQuery={searchQuery}
        onSearchChange={setSearchQuery}
        searchResults={searchMatches}
        isSearchingLive={isSearchingLive}
        nowMs={nowMs}
        onSelectSearchResult={openAnimePage}
        spoilerFreeMode={spoilerFreeMode}
        onToggleSpoilerFree={() => setSpoilerFreeMode((prev) => !prev)}
      />

      <main className="flex-1 pb-16">
        {loadingHashSeries && !activeAnimePageSeries ? (
          <div className="flex min-h-[65vh] items-center justify-center gap-3 pt-20 text-zinc-300">
            <Loader2 className="h-5 w-5 animate-spin text-[#9333EA]" />
            <span className="text-sm">Cargando página de la serie...</span>
          </div>
        ) : activeAnimePageSeries ? (
          <AnimeDetailPage
            series={activeAnimePageSeries}
            nowMs={nowMs}
            spoilerFreeMode={spoilerFreeMode}
            onBack={handleBackFromAnime}
            onSelectRelatedAnime={handleSelectRelatedAnime}
          />
        ) : navMode === 'calendario' ? (
          <WeeklyCalendarView
            entries={weeklySchedule}
            loading={loadingSchedule}
            nowMs={nowMs}
            onSelectSeries={openAnimePage}
            onBackHome={() => handleSelectNavMode('inicio')}
          />
        ) : navMode === 'directorio-az' ? (
          <DirectoryAZView
            baseCatalog={allCombinedPool}
            nowMs={nowMs}
            onSelectSeries={openAnimePage}
            onBackHome={() => handleSelectNavMode('inicio')}
          />
        ) : navMode === 'novedades' ? (
          <NewsSectionView
            news={newsItems}
            loadingNews={loadingNews}
            recentReleases={radarWeeklyRow}
            nowMs={nowMs}
            onSelectSeries={openAnimePage}
            onBackHome={() => handleSelectNavMode('inicio')}
          />
        ) : navMode !== 'inicio' ? (
          <section className="mx-auto max-w-[1440px] px-4 pt-24 sm:px-6 lg:px-8">
            <div className="mb-6 flex flex-wrap items-center justify-between gap-4">
              <div>
                <h1 className="font-display text-2xl sm:text-3xl font-bold text-white">
                  {navHeadingLabel}
                </h1>
                <p className="mt-1 font-mono text-xs text-zinc-400 tabular-nums">
                  {loadingTheme ? 'Consultando AniList...' : `${filteredGridItems.length} series`}
                </p>
              </div>

              <button
                type="button"
                onClick={() => handleSelectNavMode('inicio')}
                className="inline-flex min-h-[44px] items-center gap-2 rounded-lg bg-[#121216] px-3.5 py-2 text-xs font-medium text-zinc-200 transition-colors hover:bg-[#23252B] hover:text-white"
              >
                <ArrowLeft className="h-3.5 w-3.5" />
                <span>Volver al Inicio</span>
              </button>
            </div>

            {loadingTheme ? (
              <div className="flex items-center gap-2.5 py-16 text-zinc-400">
                <Loader2 className="h-5 w-5 animate-spin text-[#9333EA]" />
                <span className="text-sm">Cargando catálogo en tiempo real...</span>
              </div>
            ) : (
              <div className="grid grid-cols-2 gap-3.5 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 xl:grid-cols-6 sm:gap-5">
                {filteredGridItems.map((series) => (
                  <SeriesCard
                    key={series.id}
                    series={series}
                    nowMs={nowMs}
                    variant="grid"
                    showCountdown
                    onOpenDetail={openAnimePage}
                  />
                ))}
              </div>
            )}
          </section>
        ) : (
          <>
            <HeroCarousel
              slides={heroSlides}
              nowMs={nowMs}
              spoilerFreeMode={spoilerFreeMode}
              onOpenDetail={openAnimePage}
            />

            <div className="mt-6 sm:mt-8 relative z-20 space-y-9 sm:space-y-12">
              {/* Accesos rápidos destacados arriba del Radar Semanal */}
              <section
                aria-label="Accesos rápidos"
                className="mx-auto max-w-[1440px] px-4 sm:px-6 lg:px-10"
              >
                <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
                  {/* Botón principal llamativo: Calendario Semanal */}
                  <button
                    type="button"
                    onClick={() => handleSelectNavMode('calendario')}
                    className="group flex min-h-[60px] items-center justify-between gap-3 rounded-xl bg-gradient-to-r from-[#7C3AED] to-[#9333EA] px-4 py-3.5 text-left text-white shadow-lg shadow-[#7C3AED]/25 transition-transform duration-150 hover:scale-[1.01] hover:from-[#8B5CF6] hover:to-[#A855F7] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white"
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-black/20">
                        <Calendar className="h-5 w-5 text-white" />
                      </span>
                      <div className="min-w-0">
                        <p className="font-display text-sm sm:text-base font-extrabold tracking-tight truncate">
                          Animes Semanales · Calendario
                        </p>
                        <p className="text-[11px] sm:text-xs text-purple-100/90 truncate">
                          Horarios reales de hoy y los 7 días
                        </p>
                      </div>
                    </div>
                    <ChevronRight className="h-5 w-5 shrink-0 transition-transform duration-150 group-hover:translate-x-0.5" />
                  </button>

                  {/* Botón 2: Guías Anime -> Manga */}
                  <button
                    type="button"
                    onClick={() => handleSelectNavMode('guias-manga')}
                    className="group flex min-h-[60px] items-center justify-between gap-3 rounded-xl border border-white/10 bg-[#121216] px-4 py-3.5 text-left transition-colors hover:border-[#8B5CF6]/70 hover:bg-[#18181f] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#8B5CF6]"
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-[#8B5CF6]/15">
                        <BookOpen className="h-5 w-5 text-[#A855F7]" />
                      </span>
                      <div className="min-w-0">
                        <p className="font-display text-sm sm:text-base font-bold text-white truncate">
                          Guías Anime → Manga
                        </p>
                        <p className="text-[11px] sm:text-xs text-zinc-400 truncate">
                          Tomo exacto, orden y 0% relleno
                        </p>
                      </div>
                    </div>
                    <ChevronRight className="h-4 w-4 shrink-0 text-zinc-500 transition-transform duration-150 group-hover:translate-x-0.5 group-hover:text-white" />
                  </button>

                  {/* Botón 3: Noticias y Novedades */}
                  <button
                    type="button"
                    onClick={() => handleSelectNavMode('novedades')}
                    className="group flex min-h-[60px] items-center justify-between gap-3 rounded-xl border border-white/10 bg-[#121216] px-4 py-3.5 text-left transition-colors hover:border-amber-400/70 hover:bg-[#18181f] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-400"
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-amber-400/15">
                        <Newspaper className="h-5 w-5 text-amber-400" />
                      </span>
                      <div className="min-w-0">
                        <p className="font-display text-sm sm:text-base font-bold text-white truncate">
                          Noticias y Novedades
                        </p>
                        <p className="text-[11px] sm:text-xs text-zinc-400 truncate">
                          Titulares del día y estrenos en curso
                        </p>
                      </div>
                    </div>
                    <ChevronRight className="h-4 w-4 shrink-0 text-zinc-500 transition-transform duration-150 group-hover:translate-x-0.5 group-hover:text-white" />
                  </button>
                </div>
              </section>

              <CarouselRow
                id="radar-semanal"
                title="Radar Semanal (En Emisión Ahora)"
                items={radarWeeklyRow}
                nowMs={nowMs}
                showCountdown
                onOpenDetail={openAnimePage}
              />

              {upcomingRow.length > 0 && (
                <CarouselRow
                  id="proximos-estrenos"
                  title="Próximos Estrenos"
                  items={upcomingRow}
                  nowMs={nowMs}
                  showCountdown
                  onOpenDetail={openAnimePage}
                />
              )}

              <CarouselRow
                id="puente-manga"
                title="Puente al Manga (¿Dónde continuar?)"
                items={mangaBridgeRow}
                nowMs={nowMs}
                onOpenDetail={openAnimePage}
              />

              <CarouselRow
                id="cero-relleno"
                title="0% Relleno (Directo al Grano)"
                items={fillerFreeRow}
                nowMs={nowMs}
                onOpenDetail={openAnimePage}
              />
            </div>
          </>
        )}
      </main>

      <footer className="border-t border-white/[0.06] bg-[#08080A] py-7">
        <div className="mx-auto flex max-w-[1440px] flex-wrap items-center justify-between gap-4 px-4 sm:px-6 lg:px-8">
          <span className="font-display text-sm font-bold tracking-tight text-white">
            Tenkai <span className="text-[#9333EA]">Pulse</span>
          </span>
          <a
            href={TENKAI_VAULT_BASE_URL}
            target="_blank"
            rel="noopener noreferrer"
            className="text-xs font-medium text-zinc-400 transition-colors hover:text-[#C084FC]"
          >
            Tenkai Vault →
          </a>
        </div>
      </footer>
    </div>
  );
}
