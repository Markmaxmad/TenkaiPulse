import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { User } from '@supabase/supabase-js';
import {
  ArrowLeft,
  Bookmark,
  BookOpen,
  Calendar,
  ChevronRight,
  Newspaper,
  Star,
} from 'lucide-react';
import { AnimatePresence, motion } from 'motion/react';
import { AnimeDetailPage } from './components/AnimeDetailPage';
import { AuthPage } from './components/AuthPage';
import { CarouselRow } from './components/CarouselRow';
import { DirectoryAZView } from './components/DirectoryAZView';
import { Footer } from './components/Footer';
import { Header } from './components/Header';
import { HeroCarousel } from './components/HeroCarousel';
import { HomePollsSection } from './components/HomePollsSection';
import { LoginBenefitsBlock } from './components/LoginBenefitsBlock';
import { MissionTitleBanner } from './components/MissionTitleBanner';
import { NewsSectionView } from './components/NewsSectionView';
import { PollsPageView } from './components/PollsPageView';
import { RadarIntroStage, RadarLoaderInline } from './components/RadarIntro';
import { SearchResultsView } from './components/SearchResultsView';
import { SeriesCard } from './components/SeriesCard';
import { WeeklyCalendarView } from './components/WeeklyCalendarView';
import { COMMUNITY_POLLS } from './data/pollsCatalog';
import { SERIES_CATALOG } from './data/seriesCatalog';
import { rankAndFilterSearchResults } from './utils/searchMatch';
import {
  fetchAnimeByTheme,
  fetchCoversByMalIds,
  fetchReleasingAnime,
  fetchSeriesByIdOrMalId,
  fetchUpcomingAnime,
  fetchWeeklyAiringSchedule,
  hydrateCuratedWithAniList,
  searchAnimeAniList,
} from './services/anilistApi';
import { fetchAnimeNews } from './services/newsApi';
import {
  buildEmptyPollSummaries,
  castPollVote,
  fetchAllPollsSummary,
} from './services/pollsService';
import {
  addToWatchlist,
  deleteUserRating,
  fetchUserRatings,
  fetchUserWatchlist,
  getSeriesNumericKey,
  removeFromWatchlist,
  supabase,
  upsertUserRating,
} from './services/supabaseClient';
import {
  AiringScheduleEntry,
  AniListRelationItem,
  AnimeNewsItem,
  AnimeRecommendationItem,
  AnimeSeries,
  NavFilterMode,
  PollVoteSummary,
  RatingEntry,
  ThemeFilter,
  WatchlistEntry,
} from './types/series';

const SPOILER_STORAGE_KEY = 'tenkai_pulse_spoiler_free';
const LAST_HERO_IDS_KEY = 'tenkai_last_hero_ids';

function readPreviousHeroIds(): Set<string> {
  try {
    const raw = localStorage.getItem(LAST_HERO_IDS_KEY);
    if (!raw) return new Set();
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? new Set(parsed.map(String)) : new Set();
  } catch {
    return new Set();
  }
}

function seededSlideOrder(seed: number, numericId: number): number {
  let x = (seed ^ Math.imul(numericId + 1, 2654435761)) >>> 0;
  x ^= x >>> 16;
  x = Math.imul(x, 2246822519) >>> 0;
  x ^= x >>> 13;
  return x >>> 0;
}

function parseAnimeIdFromHash(hash: string): number | null {
  const match = hash.match(/^#\/anime\/(\d+)/);
  if (!match) return null;
  const parsed = Number(match[1]);
  return Number.isFinite(parsed) && parsed > 0 ? parsed : null;
}

function isLoginHash(hash: string): boolean {
  return /^#\/login(?:\/|\?|$)/.test(hash);
}

function isPollsHash(hash: string): boolean {
  return /^#\/votaciones(?:\/|\?|$)/.test(hash);
}

function parseSearchQueryFromHash(hash: string): string | null {
  const match = hash.match(/^#\/buscar(?:\?(.*))?$/);
  if (!match) return null;
  const params = new URLSearchParams(match[1] || '');
  return params.get('q') || '';
}

function buildFallbackSeriesFromEntry(entry: {
  anime_id: number;
  anime_title: string;
  cover_url: string | null;
  genres: string[];
  score?: number;
}): AnimeSeries {
  return {
    id: `al-${entry.anime_id}`,
    aniListId: entry.anime_id,
    animeMalId: entry.anime_id,
    title: entry.anime_title,
    status: 'FINISHED',
    nextAiringEpisode: null,
    hypeScore: 85,
    malScore: entry.score || 8.0,
    demographics: [],
    genres: entry.genres || [],
    shortSynopsisSafe: 'Serie guardada en tu cuenta de Tenkai Radar.',
    coverUrl: entry.cover_url || '',
    backdropUrl: entry.cover_url || '',
    mangaBridge: {
      volumeLabel: 'Guía Manga',
      chapterLabel: 'Ver ficha',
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
  };
}

export default function App() {
  const [curatedCatalog, setCuratedCatalog] = useState<AnimeSeries[]>(SERIES_CATALOG);
  const [releasingNow, setReleasingNow] = useState<AnimeSeries[]>([]);
  const [upcomingNow, setUpcomingNow] = useState<AnimeSeries[]>([]);
  const [weeklySchedule, setWeeklySchedule] = useState<AiringScheduleEntry[]>([]);
  const [loadingSchedule, setLoadingSchedule] = useState(false);

  const [newsItems, setNewsItems] = useState<AnimeNewsItem[]>([]);
  const [loadingNews, setLoadingNews] = useState(false);

  const [navMode, setNavMode] = useState<NavFilterMode>(() => {
    if (isPollsHash(window.location.hash)) return 'votaciones';
    if (parseSearchQueryFromHash(window.location.hash) !== null) return 'buscar';
    return 'inicio';
  });
  const [selectedTheme, setSelectedTheme] = useState<ThemeFilter | null>(null);
  const [themeResults, setThemeResults] = useState<AnimeSeries[]>([]);
  const [loadingTheme, setLoadingTheme] = useState(false);

  const [searchQuery, setSearchQuery] = useState<string>(
    () => parseSearchQueryFromHash(window.location.hash) || ''
  );
  const [submittedSearchQuery, setSubmittedSearchQuery] = useState<string>(
    () => parseSearchQueryFromHash(window.location.hash) || ''
  );
  const [liveSearchResults, setLiveSearchResults] = useState<AnimeSeries[]>([]);
  const [isSearchingLive, setIsSearchingLive] = useState(false);

  // Pantalla de radar inicial centrada con el logotipo buscando señal antes de mostrar los animes
  const [showRadarIntro, setShowRadarIntro] = useState<boolean>(() => {
    const hash = window.location.hash;
    if (parseAnimeIdFromHash(hash) !== null || isLoginHash(hash) || isPollsHash(hash)) {
      return false;
    }
    return true;
  });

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

  // Estado de autenticación y datos personales en Supabase
  const [user, setUser] = useState<User | null>(null);
  const [watchlist, setWatchlist] = useState<WatchlistEntry[]>([]);
  const [ratings, setRatings] = useState<RatingEntry[]>([]);
  const [loginPageOpen, setLoginPageOpen] = useState<boolean>(() =>
    isLoginHash(window.location.hash)
  );
  const [authMode, setAuthMode] = useState<'login' | 'register'>('login');
  const [authMessage, setAuthMessage] = useState<string | null>(null);

  // Estado de Votaciones y Encuestas de la Comunidad (Supabase radar_poll_votes)
  const [pollSummaries, setPollSummaries] = useState<Record<string, PollVoteSummary>>(() =>
    buildEmptyPollSummaries()
  );
  const [loadingPolls, setLoadingPolls] = useState<boolean>(true);
  const [votingPollId, setVotingPollId] = useState<string | null>(null);
  const [votingOptionId, setVotingOptionId] = useState<string | null>(null);
  const [pollError, setPollError] = useState<string | null>(null);
  const [extraPollCoversByMalId, setExtraPollCoversByMalId] = useState<Record<number, string>>({});

  const savedScrollYRef = useRef<number>(0);
  const returnHashAfterAuthRef = useRef<string>('');
  const [heroPageSeed] = useState<number>(() => Math.floor(Math.random() * 1_000_000_000));
  const previousHeroIdsRef = useRef<Set<string> | null>(null);
  if (previousHeroIdsRef.current === null) {
    previousHeroIdsRef.current = readPreviousHeroIds();
  }

  // Reloj en tiempo real cada segundo para cuentas regresivas exactas
  useEffect(() => {
    const timer = window.setInterval(() => setNowMs(Date.now()), 1000);
    return () => window.clearInterval(timer);
  }, []);

  // Sincronización de sesión Supabase
  useEffect(() => {
    if (!supabase) return;
    let active = true;

    supabase.auth
      .getSession()
      .then(({ data }) => {
        if (active) setUser(data.session?.user ?? null);
      })
      .catch(() => {});

    const { data: listener } = supabase.auth.onAuthStateChange((_event, session) => {
      if (active) {
        setUser(session?.user ?? null);
      }
    });

    return () => {
      active = false;
      listener.subscription.unsubscribe();
    };
  }, []);

  // Cargar Watchlist y Valoraciones del usuario autenticado
  useEffect(() => {
    if (!user) {
      setWatchlist([]);
      setRatings([]);
      return;
    }

    let active = true;
    Promise.all([fetchUserWatchlist(user.id), fetchUserRatings(user.id)])
      .then(([wl, rt]) => {
        if (!active) return;
        setWatchlist(wl);
        setRatings(rt);
      })
      .catch(() => {});

    return () => {
      active = false;
    };
  }, [user]);

  useEffect(() => {
    try {
      localStorage.setItem(SPOILER_STORAGE_KEY, String(spoilerFreeMode));
    } catch {
      // Ignore storage errors
    }
  }, [spoilerFreeMode]);

  // Temporizador de intro radar centrada antes de presentar los animes
  useEffect(() => {
    if (!showRadarIntro) return;
    const prefersReduced =
      typeof window !== 'undefined' &&
      window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
    const delayMs = prefersReduced ? 180 : 1250;
    const timer = window.setTimeout(() => {
      setShowRadarIntro(false);
    }, delayMs);
    return () => window.clearTimeout(timer);
  }, [showRadarIntro]);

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

  // Cargar votos reales de encuestas de la comunidad desde Supabase
  useEffect(() => {
    let active = true;
    setLoadingPolls(true);
    fetchAllPollsSummary(user?.id ?? null)
      .then((summaries) => {
        if (active) {
          setPollSummaries(summaries);
          setLoadingPolls(false);
        }
      })
      .catch(() => {
        if (active) setLoadingPolls(false);
      });
    return () => {
      active = false;
    };
  }, [user?.id]);

  // Hidratar portadas verticales de AniList para nominados fuera del catálogo base
  useEffect(() => {
    const controller = new AbortController();
    const knownMalIds = new Set(curatedCatalog.map((s) => s.animeMalId));
    const missingMalIds = COMMUNITY_POLLS.flatMap((p) => p.options.map((o) => o.animeMalId)).filter(
      (id) => !knownMalIds.has(id)
    );
    if (missingMalIds.length === 0) return;

    fetchCoversByMalIds(missingMalIds, controller.signal)
      .then((map) => {
        if (!controller.signal.aborted && Object.keys(map).length > 0) {
          setExtraPollCoversByMalId(map);
        }
      })
      .catch(() => {});

    return () => controller.abort();
  }, [curatedCatalog]);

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

  // Búsqueda en vivo en AniList GraphQL (sincronizada con dropdown y página de resultados)
  const activeSearchTerm =
    navMode === 'buscar' && !searchQuery.trim() ? submittedSearchQuery : searchQuery;

  useEffect(() => {
    const trimmed = activeSearchTerm.trim();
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
    }, 260);

    return () => {
      window.clearTimeout(timer);
      controller.abort();
    };
  }, [activeSearchTerm]);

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
    const poolMap = new Map<number, AnimeSeries>();
    for (const c of curatedCatalog) poolMap.set(getSeriesNumericKey(c), c);
    for (const r of mergeWithCurated(releasingNow)) poolMap.set(getSeriesNumericKey(r), r);
    for (const u of mergeWithCurated(upcomingNow)) {
      const key = getSeriesNumericKey(u);
      if (!poolMap.has(key)) poolMap.set(key, u);
    }

    const candidates = Array.from(poolMap.values()).filter((s) =>
      Boolean(s.backdropUrl || s.coverUrl)
    );
    const prevIds = previousHeroIdsRef.current ?? new Set<string>();

    const sortBySeed = (items: AnimeSeries[]) =>
      [...items].sort(
        (a, b) =>
          seededSlideOrder(heroPageSeed, getSeriesNumericKey(a)) -
          seededSlideOrder(heroPageSeed, getSeriesNumericKey(b))
      );

    const fresh = candidates.filter((s) => !prevIds.has(s.id));
    const repeated = candidates.filter((s) => prevIds.has(s.id));

    const freshWithBackdrop = sortBySeed(fresh.filter((s) => Boolean(s.backdropUrl)));
    const freshCoverOnly = sortBySeed(fresh.filter((s) => !s.backdropUrl));
    const repeatedWithBackdrop = sortBySeed(repeated.filter((s) => Boolean(s.backdropUrl)));
    const repeatedCoverOnly = sortBySeed(repeated.filter((s) => !s.backdropUrl));

    return [
      ...freshWithBackdrop,
      ...freshCoverOnly,
      ...repeatedWithBackdrop,
      ...repeatedCoverOnly,
    ].slice(0, 5);
  }, [curatedCatalog, releasingNow, upcomingNow, mergeWithCurated, heroPageSeed]);

  useEffect(() => {
    if (heroSlides.length === 0) return;
    const isHydrated =
      releasingNow.length > 0 || heroSlides.some((slide) => Boolean(slide.backdropUrl));
    if (!isHydrated) return;
    try {
      localStorage.setItem(
        LAST_HERO_IDS_KEY,
        JSON.stringify(heroSlides.map((slide) => slide.id))
      );
    } catch {
      // Ignore storage errors
    }
  }, [heroSlides, releasingNow.length]);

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

  const isSeriesInWatchlist = useCallback(
    (series: AnimeSeries | null) => {
      if (!series) return false;
      return watchlist.some(
        (item) =>
          item.anime_id === getSeriesNumericKey(series) ||
          item.anime_id === series.animeMalId ||
          (series.aniListId !== undefined && item.anime_id === series.aniListId)
      );
    },
    [watchlist]
  );

  const getSeriesUserRating = useCallback(
    (series: AnimeSeries | null): number | null => {
      if (!series) return null;
      const found = ratings.find(
        (item) =>
          item.anime_id === getSeriesNumericKey(series) ||
          item.anime_id === series.animeMalId ||
          (series.aniListId !== undefined && item.anime_id === series.aniListId)
      );
      return found ? found.score : null;
    },
    [ratings]
  );

  const recommendedRow = useMemo(() => {
    if (!user) return [];
    const likedRatings = ratings.filter((r) => r.score >= 8);
    if (watchlist.length === 0 && likedRatings.length === 0) return [];

    const genreWeights = new Map<string, number>();
    const excludedIds = new Set<number>();

    for (const item of watchlist) {
      excludedIds.add(item.anime_id);
      for (const g of item.genres || []) {
        genreWeights.set(g, (genreWeights.get(g) || 0) + 2);
      }
    }

    for (const r of ratings) {
      excludedIds.add(r.anime_id);
      if (r.score >= 8) {
        for (const g of r.genres || []) {
          genreWeights.set(g, (genreWeights.get(g) || 0) + 3);
        }
      }
    }

    const candidates = allCombinedPool.filter((series) => {
      const primaryKey = getSeriesNumericKey(series);
      return (
        !excludedIds.has(primaryKey) &&
        !excludedIds.has(series.animeMalId) &&
        !(series.aniListId && excludedIds.has(series.aniListId))
      );
    });

    const scored = candidates
      .map((series) => {
        const genreScore = series.genres.reduce(
          (acc, g) => acc + (genreWeights.get(g) || 0),
          0
        );
        return {
          series,
          genreScore,
          totalScore: genreScore * 2 + series.malScore / 5,
        };
      })
      .sort((a, b) => b.totalScore - a.totalScore);

    const matchingGenre = scored.filter((item) => item.genreScore > 0).map((item) => item.series);
    if (matchingGenre.length >= 4) {
      return matchingGenre.slice(0, 16);
    }

    return scored.map((item) => item.series).slice(0, 16);
  }, [user, watchlist, ratings, allCombinedPool]);

  const openAnimePage = useCallback(
    (series: AnimeSeries) => {
      if (!selectedSeries && !loginPageOpen) {
        savedScrollYRef.current = window.scrollY;
      }
      setLoginPageOpen(false);
      setAuthMessage(null);
      setSelectedSeries(series);
      const routeId = series.aniListId || series.animeMalId;
      const targetHash = `#/anime/${routeId}`;
      if (window.location.hash !== targetHash) {
        window.location.hash = targetHash;
      }
      window.scrollTo({ top: 0, behavior: 'smooth' });
    },
    [selectedSeries, loginPageOpen]
  );

  // Sincronización con botón Atrás/Adelante del navegador (#/anime/:id, #/login y #/buscar?q=...)
  useEffect(() => {
    let activeController: AbortController | null = null;

    const syncFromHash = () => {
      if (isLoginHash(window.location.hash)) {
        setLoginPageOpen(true);
        setSelectedSeries(null);
        setLoadingHashSeries(false);
        window.scrollTo({ top: 0, behavior: 'smooth' });
        return;
      }

      setLoginPageOpen(false);

      const searchFromHash = parseSearchQueryFromHash(window.location.hash);
      if (searchFromHash !== null) {
        setSelectedSeries(null);
        setLoadingHashSeries(false);
        setSubmittedSearchQuery(searchFromHash);
        setSearchQuery(searchFromHash);
        setNavMode('buscar');
        window.scrollTo({ top: 0, behavior: 'smooth' });
        return;
      }

      if (isPollsHash(window.location.hash)) {
        setSelectedSeries(null);
        setLoadingHashSeries(false);
        setNavMode('votaciones');
        window.scrollTo({ top: 0, behavior: 'smooth' });
        return;
      }

      const hashId = parseAnimeIdFromHash(window.location.hash);
      if (hashId === null) {
        setSelectedSeries(null);
        setLoadingHashSeries(false);
        setNavMode((prev) => (prev === 'buscar' || prev === 'votaciones' ? 'inicio' : prev));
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

    if (
      parseAnimeIdFromHash(window.location.hash) !== null ||
      isLoginHash(window.location.hash) ||
      isPollsHash(window.location.hash) ||
      parseSearchQueryFromHash(window.location.hash) !== null
    ) {
      syncFromHash();
    }

    window.addEventListener('hashchange', syncFromHash);
    return () => {
      activeController?.abort();
      window.removeEventListener('hashchange', syncFromHash);
    };
  }, [allCombinedPool, liveSearchResults, mergeWithCurated]);

  const handleSelectNavMode = (mode: NavFilterMode) => {
    setShowRadarIntro(false);
    if (mode !== 'buscar') {
      setSearchQuery('');
    }
    setSelectedSeries(null);
    setLoginPageOpen(false);
    setAuthMessage(null);
    setLoadingHashSeries(false);
    if (mode === 'votaciones') {
      if (window.location.hash !== '#/votaciones') {
        window.location.hash = '#/votaciones';
      }
    } else if (
      window.location.hash.startsWith('#/anime/') ||
      isLoginHash(window.location.hash) ||
      isPollsHash(window.location.hash) ||
      parseSearchQueryFromHash(window.location.hash) !== null
    ) {
      window.history.replaceState(
        null,
        '',
        window.location.pathname + window.location.search
      );
    }
    setNavMode(mode);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleSubmitSearch = useCallback((nextQuery: string) => {
    const cleaned = nextQuery.trim();
    if (!cleaned) return;
    setShowRadarIntro(false);
    setSelectedSeries(null);
    setLoginPageOpen(false);
    setAuthMessage(null);
    setLoadingHashSeries(false);
    setSearchQuery(cleaned);
    setSubmittedSearchQuery(cleaned);
    setNavMode('buscar');
    const targetHash = `#/buscar?q=${encodeURIComponent(cleaned)}`;
    if (window.location.hash !== targetHash) {
      window.location.hash = targetHash;
    }
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }, []);

  const handleSelectTheme = (theme: ThemeFilter) => {
    setShowRadarIntro(false);
    setSearchQuery('');
    setSelectedSeries(null);
    setLoginPageOpen(false);
    setAuthMessage(null);
    setLoadingHashSeries(false);
    if (
      window.location.hash.startsWith('#/anime/') ||
      isLoginHash(window.location.hash) ||
      isPollsHash(window.location.hash) ||
      parseSearchQueryFromHash(window.location.hash) !== null
    ) {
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

  const handleSelectRecommendation = useCallback(
    (rec: AnimeRecommendationItem) => {
      const existing = allCombinedPool.find(
        (item) =>
          item.aniListId === rec.id ||
          (rec.malId && item.animeMalId === rec.malId) ||
          item.animeMalId === rec.id
      );
      if (existing) {
        openAnimePage(existing);
        return;
      }

      openAnimePage({
        id: `al-${rec.id}`,
        aniListId: rec.id,
        animeMalId: rec.malId || rec.id,
        title: rec.title,
        status: rec.status,
        nextAiringEpisode: null,
        hypeScore: Math.round((rec.score || 8.0) * 10),
        malScore: rec.score || 8.0,
        demographics: [],
        genres: [],
        shortSynopsisSafe: 'Ficha recomendada sincronizada desde AniList.',
        coverUrl: rec.coverUrl,
        backdropUrl: rec.coverUrl,
        mangaBridge: {
          volumeLabel: 'Obra base',
          chapterLabel: rec.status === 'RELEASING' ? 'En emisión' : 'Finalizado',
          format: 'Manga',
          totalEpisodes: rec.episodes ?? null,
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
    },
    [allCombinedPool, openAnimePage]
  );

  const navigateToAuthPage = useCallback(
    (mode: 'login' | 'register' = 'login', message: string | null = null) => {
      if (!isLoginHash(window.location.hash)) {
        returnHashAfterAuthRef.current = window.location.hash;
        savedScrollYRef.current = window.scrollY;
      }
      setAuthMode(mode);
      setAuthMessage(message);
      setSelectedSeries(null);
      setLoadingHashSeries(false);
      setLoginPageOpen(true);
      if (window.location.hash !== '#/login') {
        window.location.hash = '#/login';
      }
      window.scrollTo({ top: 0, behavior: 'smooth' });
    },
    []
  );

  const handleAuthSuccess = useCallback(() => {
    setLoginPageOpen(false);
    setAuthMessage(null);
    const returnHash = returnHashAfterAuthRef.current;
    returnHashAfterAuthRef.current = '';

    if (
      returnHash &&
      (returnHash.startsWith('#/anime/') ||
        isPollsHash(returnHash) ||
        parseSearchQueryFromHash(returnHash) !== null)
    ) {
      window.location.hash = returnHash;
    } else {
      window.history.replaceState(
        null,
        '',
        window.location.pathname + window.location.search
      );
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }
  }, []);

  useEffect(() => {
    if (user && loginPageOpen) {
      handleAuthSuccess();
    }
  }, [user, loginPageOpen, handleAuthSuccess]);

  const handleSignOut = useCallback(async () => {
    if (supabase) {
      await supabase.auth.signOut();
    }
    setUser(null);
    setWatchlist([]);
    setRatings([]);
    setNavMode((prev) =>
      prev === 'mi-lista' || prev === 'mis-valoraciones' ? 'inicio' : prev
    );
  }, []);

  const handleToggleWatchlist = useCallback(
    async (series: AnimeSeries) => {
      if (!user) {
        navigateToAuthPage(
          'login',
          'Inicia sesión para guardar este anime en Tu lista de seguimiento.'
        );
        return;
      }

      const existing = watchlist.find(
        (item) =>
          item.anime_id === getSeriesNumericKey(series) ||
          item.anime_id === series.animeMalId ||
          (series.aniListId !== undefined && item.anime_id === series.aniListId)
      );

      if (existing) {
        await removeFromWatchlist(user, existing.anime_id);
        setWatchlist((prev) => prev.filter((item) => item.anime_id !== existing.anime_id));
      } else {
        const created = await addToWatchlist(user, series);
        setWatchlist((prev) => [
          created,
          ...prev.filter((item) => item.anime_id !== created.anime_id),
        ]);
      }
    },
    [user, watchlist, navigateToAuthPage]
  );

  const handleSaveRating = useCallback(
    async (series: AnimeSeries, score: number) => {
      if (!user) {
        navigateToAuthPage(
          'login',
          'Inicia sesión para guardar tu valoración de 1 a 10 estrellas.'
        );
        return;
      }

      const saved = await upsertUserRating(user, series, score);
      setRatings((prev) => [
        saved,
        ...prev.filter((item) => item.anime_id !== saved.anime_id),
      ]);
    },
    [user, navigateToAuthPage]
  );

  const handleDeleteRating = useCallback(
    async (series: AnimeSeries) => {
      if (!user) return;
      const existing = ratings.find(
        (item) =>
          item.anime_id === getSeriesNumericKey(series) ||
          item.anime_id === series.animeMalId ||
          (series.aniListId !== undefined && item.anime_id === series.aniListId)
      );
      const targetId = existing?.anime_id ?? getSeriesNumericKey(series);
      await deleteUserRating(user, targetId);
      setRatings((prev) => prev.filter((item) => item.anime_id !== targetId));
    },
    [user, ratings]
  );

  const handleVotePoll = useCallback(
    async (pollId: string, optionId: string) => {
      if (!user) {
        navigateToAuthPage(
          'login',
          'Inicia sesión para registrar tu voto en las encuestas de la comunidad.'
        );
        return;
      }

      setPollError(null);
      setVotingPollId(pollId);
      setVotingOptionId(optionId);
      try {
        const updated = await castPollVote(user, pollId, optionId);
        setPollSummaries(updated);
      } catch (err) {
        setPollError(
          err instanceof Error
            ? err.message
            : 'No se pudo registrar tu voto en este momento.'
        );
      } finally {
        setVotingPollId(null);
        setVotingOptionId(null);
      }
    },
    [user, navigateToAuthPage]
  );

  const searchMatches = useMemo(() => {
    const q = searchQuery.trim();
    if (!q) return [];
    const poolMap = new Map<number, AnimeSeries>();
    for (const item of allCombinedPool) {
      poolMap.set(item.animeMalId, item);
    }
    for (const live of mergeWithCurated(liveSearchResults)) {
      if (!poolMap.has(live.animeMalId)) {
        poolMap.set(live.animeMalId, live);
      }
    }
    return rankAndFilterSearchResults(Array.from(poolMap.values()), q);
  }, [allCombinedPool, liveSearchResults, searchQuery, mergeWithCurated]);

  const submittedSearchMatches = useMemo(() => {
    const q = submittedSearchQuery.trim();
    if (!q) return [];
    const poolMap = new Map<number, AnimeSeries>();
    for (const item of allCombinedPool) {
      poolMap.set(item.animeMalId, item);
    }
    for (const live of mergeWithCurated(liveSearchResults)) {
      if (!poolMap.has(live.animeMalId)) {
        poolMap.set(live.animeMalId, live);
      }
    }
    return rankAndFilterSearchResults(Array.from(poolMap.values()), q);
  }, [allCombinedPool, liveSearchResults, submittedSearchQuery, mergeWithCurated]);

  const myListSeries = useMemo(() => {
    return watchlist.map((entry) => {
      const matched =
        allCombinedPool.find(
          (s) => s.aniListId === entry.anime_id || s.animeMalId === entry.anime_id
        ) || buildFallbackSeriesFromEntry(entry);
      return matched;
    });
  }, [watchlist, allCombinedPool]);

  const myRatedSeries = useMemo(() => {
    return ratings.map((entry) => {
      const matched = allCombinedPool.find(
        (s) => s.aniListId === entry.anime_id || s.animeMalId === entry.anime_id
      );
      const base = matched ? { ...matched } : buildFallbackSeriesFromEntry(entry);
      return { series: base, userScore: entry.score };
    });
  }, [ratings, allCombinedPool]);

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
      case 'mi-lista':
        return myListSeries;
      case 'mis-valoraciones':
        return myRatedSeries.map((r) => r.series);
      default:
        return [];
    }
  }, [
    navMode,
    allCombinedPool,
    radarWeeklyRow,
    curatedCatalog,
    themeResults,
    myListSeries,
    myRatedSeries,
  ]);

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
      case 'mi-lista':
        return 'Mi Lista de Seguimiento';
      case 'mis-valoraciones':
        return 'Mis Valoraciones';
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

  const currentViewKey = showRadarIntro
    ? 'radar-intro'
    : loginPageOpen
    ? 'login'
    : loadingHashSeries && !activeAnimePageSeries
    ? 'loading-anime'
    : activeAnimePageSeries
    ? `anime-${activeAnimePageSeries.id}`
    : navMode === 'buscar'
    ? `buscar-${submittedSearchQuery}`
    : navMode === 'tema'
    ? `tema-${selectedTheme?.id || 'all'}`
    : navMode;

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
        onSubmitSearch={handleSubmitSearch}
        searchResults={searchMatches}
        isSearchingLive={isSearchingLive}
        nowMs={nowMs}
        onSelectSearchResult={openAnimePage}
        spoilerFreeMode={spoilerFreeMode}
        onToggleSpoilerFree={() => setSpoilerFreeMode((prev) => !prev)}
        user={user}
        onOpenAuth={(mode = 'login') => navigateToAuthPage(mode, null)}
        onSignOut={handleSignOut}
      />

      <main className="flex-1 pb-16">
        <AnimatePresence mode="wait">
          {showRadarIntro ? (
            <RadarIntroStage key="radar-intro" label="Buscando señal de estrenos en vivo..." />
          ) : (
            <motion.div
              key={currentViewKey}
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -8 }}
              transition={{ duration: 0.24, ease: [0.16, 1, 0.3, 1] }}
            >
              {loginPageOpen ? (
                <AuthPage
                  initialMode={authMode}
                  contextMessage={authMessage}
                  onSuccess={handleAuthSuccess}
                />
              ) : loadingHashSeries && !activeAnimePageSeries ? (
                <div className="pt-20">
                  <RadarLoaderInline label="Sincronizando ficha de la serie..." />
                </div>
              ) : activeAnimePageSeries ? (
                <AnimeDetailPage
                  series={activeAnimePageSeries}
                  allPool={allCombinedPool}
                  nowMs={nowMs}
                  spoilerFreeMode={spoilerFreeMode}
                  user={user}
                  isInWatchlist={isSeriesInWatchlist(activeAnimePageSeries)}
                  userRating={getSeriesUserRating(activeAnimePageSeries)}
                  onToggleWatchlist={handleToggleWatchlist}
                  onSaveRating={handleSaveRating}
                  onDeleteRating={handleDeleteRating}
                  onRequireAuth={(msg) => navigateToAuthPage('login', msg)}
                  onSelectRelatedAnime={handleSelectRelatedAnime}
                  onSelectRecommendation={handleSelectRecommendation}
                  onSelectCategory={handleSelectTheme}
                  onSelectNavMode={handleSelectNavMode}
                  extraCoversByMalId={extraPollCoversByMalId}
                  pollSummaries={pollSummaries}
                  votingPollId={votingPollId}
                  votingOptionId={votingOptionId}
                  pollError={pollError}
                  onVotePoll={handleVotePoll}
                />
              ) : navMode === 'buscar' ? (
                <SearchResultsView
                  query={submittedSearchQuery}
                  results={submittedSearchMatches}
                  isSearching={isSearchingLive}
                  nowMs={nowMs}
                  onSubmitQuery={handleSubmitSearch}
                  onSelectSeries={openAnimePage}
                  onBackHome={() => handleSelectNavMode('inicio')}
                />
              ) : navMode === 'votaciones' ? (
                <PollsPageView
                  user={user}
                  allPool={allCombinedPool}
                  extraCoversByMalId={extraPollCoversByMalId}
                  pollSummaries={pollSummaries}
                  loadingPolls={loadingPolls}
                  votingPollId={votingPollId}
                  votingOptionId={votingOptionId}
                  pollError={pollError}
                  onVote={handleVotePoll}
                  onRequireAuth={(msg) => navigateToAuthPage('login', msg)}
                  onBackHome={() => handleSelectNavMode('inicio')}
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
                    <RadarLoaderInline label="Cargando catálogo en tiempo real..." />
                  ) : (navMode === 'mi-lista' || navMode === 'mis-valoraciones') &&
                    filteredGridItems.length === 0 ? (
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
                          ? 'Entra a la ficha de cualquier anime y presiona "+ Mi Lista" para seguir sus estrenos.'
                          : 'Califica tus animes favoritos de 1 a 10 estrellas para ver aquí tu historial y activar recomendaciones personalizadas.'}
                      </p>
                      <button
                        type="button"
                        onClick={() => handleSelectNavMode('inicio')}
                        className="mt-5 inline-flex min-h-[44px] items-center rounded-lg bg-[#7C3AED] px-5 text-xs sm:text-sm font-semibold text-white transition-colors hover:bg-[#9333EA]"
                      >
                        Explorar catálogo
                      </button>
                    </div>
                  ) : navMode === 'mis-valoraciones' ? (
                    <div className="grid grid-cols-2 gap-3.5 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 xl:grid-cols-6 sm:gap-5">
                      {myRatedSeries.map(({ series, userScore }) => (
                        <div key={series.id} className="space-y-2">
                          <SeriesCard
                            series={series}
                            nowMs={nowMs}
                            variant="grid"
                            showCountdown
                            onOpenDetail={openAnimePage}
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
                      <MissionTitleBanner />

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

                    {recommendedRow.length > 0 && (
                      <CarouselRow
                        id="recomendado-para-ti"
                        title="Recomendado para ti"
                        items={recommendedRow}
                        nowMs={nowMs}
                        showCountdown
                        onOpenDetail={openAnimePage}
                      />
                    )}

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

                    <HomePollsSection
                      allPool={allCombinedPool}
                      extraCoversByMalId={extraPollCoversByMalId}
                      pollSummaries={pollSummaries}
                      votingPollId={votingPollId}
                      votingOptionId={votingOptionId}
                      pollError={pollError}
                      onVote={handleVotePoll}
                      onExploreMorePolls={() => handleSelectNavMode('votaciones')}
                    />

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

                    {!user && (
                      <LoginBenefitsBlock
                        variant="section"
                        onOpenAuth={(mode) => navigateToAuthPage(mode, null)}
                      />
                    )}
                  </div>
                </>
              )}
            </motion.div>
          )}
        </AnimatePresence>
      </main>

      <Footer
        user={user}
        spoilerFreeMode={spoilerFreeMode}
        onToggleSpoilerFree={() => setSpoilerFreeMode((prev) => !prev)}
        onSelectNavMode={handleSelectNavMode}
        onOpenAuth={(mode = 'login') => navigateToAuthPage(mode, null)}
        onOpenContribute={() => {
          if (activeAnimePageSeries) {
            document.getElementById('section-contributions')?.scrollIntoView({ behavior: 'smooth' });
          } else {
            handleSelectNavMode('guias-manga');
          }
        }}
      />
    </div>
  );
}
