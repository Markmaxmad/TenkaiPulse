import { FormEvent, useEffect, useRef, useState } from 'react';
import { User } from '@supabase/supabase-js';
import {
  Bookmark,
  Calendar,
  ChevronDown,
  Dices,
  ExternalLink,
  Eye,
  EyeOff,
  Flame,
  Home,
  ListOrdered,
  Loader2,
  LogIn,
  LogOut,
  Menu,
  Newspaper,
  Search,
  Star,
  Vote,
  X,
} from 'lucide-react';
import { CRUNCHYROLL_CATEGORIES, translateGenresToEs } from '../services/anilistApi';
import { isDemoUser } from '../services/demoAccount';
import { TENKAI_VAULT_BASE_URL } from '../data/seriesCatalog';
import { AnimeSeries, NavFilterMode, ThemeFilter } from '../types/series';
import { getCountdownFromAiringAt } from '../utils/countdown';
import { CoverImage } from './CoverImage';

export const CUSTOM_LOGO_URL = './assets/aistudio/logo_Tenkai_Radar_0e83e60c.png';

interface HeaderProps {
  navMode: NavFilterMode;
  selectedTheme: ThemeFilter | null;
  onSelectNavMode: (mode: NavFilterMode) => void;
  onSelectTheme: (theme: ThemeFilter) => void;
  onSurpriseMe: () => void;
  searchQuery: string;
  onSearchChange: (value: string) => void;
  onSubmitSearch: (query: string) => void;
  searchResults: AnimeSeries[];
  isSearchingLive: boolean;
  nowMs: number;
  onSelectSearchResult: (series: AnimeSeries) => void;
  spoilerFreeMode: boolean;
  onToggleSpoilerFree: () => void;
  user: User | null;
  onOpenAuth: (mode?: 'login' | 'register') => void;
  onSignOut: () => void;
}

export function Header({
  navMode,
  selectedTheme,
  onSelectNavMode,
  onSelectTheme,
  onSurpriseMe,
  searchQuery,
  onSearchChange,
  onSubmitSearch,
  searchResults,
  isSearchingLive,
  nowMs,
  onSelectSearchResult,
  spoilerFreeMode,
  onToggleSpoilerFree,
  user,
  onOpenAuth,
  onSignOut,
}: HeaderProps) {
  const [mobileSearchOpen, setMobileSearchOpen] = useState(false);
  const [desktopSearchFocused, setDesktopSearchFocused] = useState(false);
  const [catalogOpen, setCatalogOpen] = useState(false);
  const [accountOpen, setAccountOpen] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const desktopSearchRef = useRef<HTMLInputElement>(null);
  const mobileSearchRef = useRef<HTMLInputElement>(null);
  const headerRef = useRef<HTMLElement>(null);

  useEffect(() => {
    if (mobileSearchOpen) {
      const id = window.setTimeout(() => mobileSearchRef.current?.focus(), 40);
      return () => window.clearTimeout(id);
    }
  }, [mobileSearchOpen]);

  useEffect(() => {
    function handleOutside(e: MouseEvent) {
      if (headerRef.current && !headerRef.current.contains(e.target as Node)) {
        setCatalogOpen(false);
        setAccountOpen(false);
        setDesktopSearchFocused(false);
      }
    }
    function handleEsc(e: KeyboardEvent) {
      if (e.key === 'Escape') {
        setCatalogOpen(false);
        setAccountOpen(false);
        setMobileMenuOpen(false);
        setMobileSearchOpen(false);
        setDesktopSearchFocused(false);
      }
    }
    document.addEventListener('mousedown', handleOutside);
    document.addEventListener('keydown', handleEsc);
    return () => {
      document.removeEventListener('mousedown', handleOutside);
      document.removeEventListener('keydown', handleEsc);
    };
  }, []);

  useEffect(() => {
    if (!mobileMenuOpen) return;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      document.body.style.overflow = prevOverflow;
    };
  }, [mobileMenuOpen]);

  const closeAllMenus = () => {
    setCatalogOpen(false);
    setAccountOpen(false);
    setMobileMenuOpen(false);
    setMobileSearchOpen(false);
    setDesktopSearchFocused(false);
  };

  const handleModeSelect = (mode: NavFilterMode) => {
    onSelectNavMode(mode);
    closeAllMenus();
  };

  const handleThemeClick = (theme: ThemeFilter) => {
    onSelectTheme(theme);
    closeAllMenus();
  };

  const userInitial = (
    (typeof user?.user_metadata?.full_name === 'string' && user.user_metadata.full_name) ||
    user?.email ||
    'U'
  )
    .trim()
    .charAt(0)
    .toUpperCase();

  const navLinkClass = (active: boolean) =>
    `relative flex h-[64px] items-center px-2.5 xl:px-3 text-sm font-medium transition-colors duration-150 whitespace-nowrap shrink-0 after:absolute after:inset-x-2.5 after:bottom-0 after:h-[2px] after:rounded-full after:transition-opacity after:duration-150 ${
      active
        ? 'text-white after:bg-[#9333EA] after:opacity-100'
        : 'text-zinc-300 hover:text-white after:bg-[#9333EA]/60 after:opacity-0 hover:after:opacity-100'
    }`;

  const isCatalogMenuMode =
    navMode === 'tema' ||
    navMode === 'popular' ||
    navMode === 'novedades' ||
    navMode === 'directorio-az' ||
    navMode === 'votaciones';

  const trimmedQuery = searchQuery.trim();

  const handleSubmitSearchBar = (e?: FormEvent) => {
    e?.preventDefault();
    if (!trimmedQuery) {
      desktopSearchRef.current?.focus();
      mobileSearchRef.current?.focus();
      return;
    }
    closeAllMenus();
    onSubmitSearch(trimmedQuery);
  };

  return (
    <>
      <header
        ref={headerRef}
        className="fixed inset-x-0 top-0 z-40 h-[64px] border-b border-white/[0.08] bg-[#111217]/95 text-zinc-200 backdrop-blur-md shadow-lg shadow-black/40"
      >
        <div className="mx-auto flex h-full max-w-[1440px] items-center justify-between gap-4 lg:gap-6 px-4 sm:px-6 lg:px-8">
          {/* Zona 1: Marca */}
          <button
            type="button"
            onClick={() => {
              onSearchChange('');
              handleModeSelect('inicio');
              window.scrollTo({ top: 0, behavior: 'smooth' });
            }}
            className="flex min-h-[42px] items-center gap-2 rounded-lg py-1 text-left focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#9333EA] shrink-0"
          >
            {CUSTOM_LOGO_URL.trim() !== '' && (
              <img
                src={CUSTOM_LOGO_URL}
                alt="Logo de Tenkai Radar"
                referrerPolicy="no-referrer"
                className="h-7 sm:h-8 w-auto max-w-[100px] shrink-0 object-contain rounded-none"
              />
            )}
            <span className="font-display text-lg sm:text-xl font-extrabold tracking-tight text-white whitespace-nowrap shrink-0">
              Tenkai <span className="text-[#9333EA]">Radar</span>
            </span>
          </button>

          {/* Zona 2: Navegación limpia y equilibrada (5 enlaces claros) */}
          <nav
            aria-label="Navegación principal"
            className="hidden lg:flex h-full items-center gap-1 xl:gap-2"
          >
            <button
              type="button"
              onClick={() => handleModeSelect('en-emision')}
              className={navLinkClass(navMode === 'en-emision')}
            >
              En Emisión
            </button>

            <button
              type="button"
              onClick={() => handleModeSelect('calendario')}
              className={navLinkClass(navMode === 'calendario')}
            >
              Calendario
            </button>

            <button
              type="button"
              onClick={() => handleModeSelect('guias-manga')}
              className={navLinkClass(navMode === 'guias-manga')}
            >
              Guías Manga
            </button>

            {/* Menú unificado: Catálogo ▾ */}
            <div className="relative h-full">
              <button
                type="button"
                aria-expanded={catalogOpen}
                aria-haspopup="menu"
                onClick={() => {
                  setCatalogOpen((prev) => !prev);
                  setAccountOpen(false);
                  setDesktopSearchFocused(false);
                }}
                className={`${navLinkClass(isCatalogMenuMode || catalogOpen)} gap-1.5`}
              >
                <span>Catálogo</span>
                <ChevronDown
                  className={`h-3.5 w-3.5 transition-transform duration-150 ${
                    catalogOpen ? 'rotate-180' : ''
                  }`}
                />
              </button>

              {catalogOpen && (
                <div
                  role="menu"
                  aria-label="Explorar catálogo de anime"
                  className="fixed left-1/2 top-[64px] w-[min(92vw,760px)] -translate-x-1/2 lg:left-0 lg:translate-x-0 lg:absolute rounded-b-2xl bg-[#141519] border border-t-0 border-[#27272A] shadow-2xl shadow-black/85 overflow-hidden"
                >
                  <div className="grid grid-cols-1 md:grid-cols-[245px_1fr]">
                    {/* Columna izquierda: Secciones y preferencias */}
                    <div className="border-b md:border-b-0 md:border-r border-zinc-800/90 p-3.5 space-y-1">
                      <button
                        type="button"
                        role="menuitem"
                        onClick={() => handleModeSelect('directorio-az')}
                        className={`flex w-full items-center gap-2.5 rounded-lg px-3 py-2 text-left text-sm transition-colors ${
                          navMode === 'directorio-az'
                            ? 'bg-[#23252B] text-white font-semibold'
                            : 'text-zinc-200 hover:bg-[#23252B]/80 hover:text-white'
                        }`}
                      >
                        <ListOrdered className="h-4 w-4 text-[#C084FC] shrink-0" />
                        <span>Directorio completo (A-Z)</span>
                      </button>

                      <button
                        type="button"
                        role="menuitem"
                        onClick={() => handleModeSelect('popular')}
                        className={`flex w-full items-center gap-2.5 rounded-lg px-3 py-2 text-left text-sm transition-colors ${
                          navMode === 'popular'
                            ? 'bg-[#23252B] text-white font-semibold'
                            : 'text-zinc-200 hover:bg-[#23252B]/80 hover:text-white'
                        }`}
                      >
                        <Flame className="h-4 w-4 text-amber-400 shrink-0" />
                        <span>Más Populares</span>
                      </button>

                      <button
                        type="button"
                        role="menuitem"
                        onClick={() => handleModeSelect('novedades')}
                        className={`flex w-full items-center gap-2.5 rounded-lg px-3 py-2 text-left text-sm transition-colors ${
                          navMode === 'novedades'
                            ? 'bg-[#23252B] text-white font-semibold'
                            : 'text-zinc-200 hover:bg-[#23252B]/80 hover:text-white'
                        }`}
                      >
                        <Newspaper className="h-4 w-4 text-emerald-400 shrink-0" />
                        <span>Noticias y Novedades</span>
                      </button>

                      <button
                        type="button"
                        role="menuitem"
                        onClick={() => handleModeSelect('votaciones')}
                        className={`flex w-full items-center gap-2.5 rounded-lg px-3 py-2 text-left text-sm transition-colors ${
                          navMode === 'votaciones'
                            ? 'bg-[#23252B] text-white font-semibold'
                            : 'text-zinc-200 hover:bg-[#23252B]/80 hover:text-white'
                        }`}
                      >
                        <Vote className="h-4 w-4 text-[#9333EA] shrink-0" />
                        <span>Votaciones</span>
                      </button>

                      <div className="my-2 border-t border-zinc-800/80" />

                      <button
                        type="button"
                        role="menuitem"
                        onClick={() => {
                          closeAllMenus();
                          onSurpriseMe();
                        }}
                        className="flex w-full items-center gap-2.5 rounded-lg px-3 py-2 text-left text-sm text-zinc-200 transition-colors hover:bg-[#23252B]/80 hover:text-white"
                      >
                        <Dices className="h-4 w-4 text-[#C084FC] shrink-0" />
                        <span>Sorpréndeme (Al azar)</span>
                      </button>

                      <button
                        type="button"
                        role="switch"
                        aria-checked={spoilerFreeMode}
                        onClick={onToggleSpoilerFree}
                        className="flex w-full items-center justify-between gap-2 rounded-lg px-3 py-2 text-left text-sm text-zinc-200 transition-colors hover:bg-[#23252B]/80 hover:text-white"
                      >
                        <span className="inline-flex items-center gap-2.5">
                          {spoilerFreeMode ? (
                            <EyeOff className="h-4 w-4 text-[#C084FC] shrink-0" />
                          ) : (
                            <Eye className="h-4 w-4 text-amber-400 shrink-0" />
                          )}
                          <span>Sin Spoilers</span>
                        </span>
                        <span
                          className={`text-[11px] font-semibold ${
                            spoilerFreeMode ? 'text-[#C084FC]' : 'text-amber-400'
                          }`}
                        >
                          {spoilerFreeMode ? 'Activo' : 'Inactivo'}
                        </span>
                      </button>
                    </div>

                    {/* Columna derecha: Géneros ordenados */}
                    <div className="p-4">
                      <p className="mb-2.5 px-2 text-xs font-semibold text-zinc-400">
                        Explorar por género
                      </p>
                      <div className="grid grid-cols-2 sm:grid-cols-3 gap-1">
                        {CRUNCHYROLL_CATEGORIES.map((theme) => {
                          const isSelected =
                            navMode === 'tema' && selectedTheme?.id === theme.id;
                          return (
                            <button
                              key={theme.id}
                              type="button"
                              role="menuitem"
                              onClick={() => handleThemeClick(theme)}
                              className={`rounded-lg px-2.5 py-2 text-left text-[13px] transition-colors whitespace-nowrap truncate ${
                                isSelected
                                  ? 'bg-[#7C3AED] text-white font-semibold'
                                  : 'text-zinc-300 hover:bg-[#23252B] hover:text-white'
                              }`}
                            >
                              {theme.labelEs}
                            </button>
                          );
                        })}
                      </div>
                    </div>
                  </div>
                </div>
              )}
            </div>

            <a
              href={TENKAI_VAULT_BASE_URL}
              target="_blank"
              rel="noopener noreferrer"
              className={`${navLinkClass(false)} gap-1`}
            >
              <span>Tenkai Vault</span>
              <ExternalLink className="h-3 w-3 text-[#C084FC] opacity-80" />
            </a>
          </nav>

          {/* Zona 3: Buscador + Sorpréndeme + Sin Spoilers + Iniciar sesión siempre a la derecha */}
          <div className="flex shrink-0 items-center gap-1.5 sm:gap-2">
            {/* Buscador cómodo integrado en escritorio */}
            <div className="relative hidden md:block w-[185px] lg:w-[200px] xl:w-[245px]">
              <form
                onSubmit={handleSubmitSearchBar}
                className={`flex h-9 items-center gap-2 rounded-lg border bg-[#08080A]/90 px-3 transition-colors ${
                  desktopSearchFocused
                    ? 'border-[#9333EA] ring-1 ring-[#9333EA]/40'
                    : 'border-white/10 hover:border-white/20'
                }`}
              >
                <Search className="h-3.5 w-3.5 shrink-0 text-zinc-400" />
                <input
                  ref={desktopSearchRef}
                  type="text"
                  value={searchQuery}
                  onFocus={() => {
                    setDesktopSearchFocused(true);
                    setCatalogOpen(false);
                    setAccountOpen(false);
                  }}
                  onChange={(e) => {
                    onSearchChange(e.target.value);
                    setDesktopSearchFocused(true);
                  }}
                  placeholder="Buscar anime o manga..."
                  aria-label="Buscar anime en Tenkai Radar"
                  className="w-full bg-transparent text-xs sm:text-[13px] text-white placeholder:text-zinc-500 focus:outline-none"
                />
                {searchQuery.length > 0 && (
                  <button
                    type="button"
                    onClick={() => {
                      onSearchChange('');
                      desktopSearchRef.current?.focus();
                    }}
                    aria-label="Limpiar búsqueda"
                    className="text-zinc-400 hover:text-white"
                  >
                    <X className="h-3.5 w-3.5" />
                  </button>
                )}
              </form>

              {/* Sugerencias rápidas bajo el buscador integrado */}
              {desktopSearchFocused && trimmedQuery.length > 0 && (
                <div className="absolute right-0 top-[46px] z-50 w-[360px] xl:w-[400px] overflow-hidden rounded-xl border border-[#27272A] bg-[#141519] shadow-2xl shadow-black/90">
                  <div className="flex items-center justify-between border-b border-zinc-800 px-3.5 py-2 text-xs text-zinc-400">
                    <span className="truncate">
                      Resultados para <strong className="text-white">«{trimmedQuery}»</strong>
                    </span>
                    {isSearchingLive ? (
                      <span className="inline-flex items-center gap-1 text-[#C084FC] shrink-0">
                        <Loader2 className="h-3 w-3 animate-spin" />
                        Buscando...
                      </span>
                    ) : (
                      <button
                        type="button"
                        onClick={() => handleSubmitSearchBar()}
                        className="font-semibold text-[#C084FC] hover:text-white whitespace-nowrap shrink-0"
                      >
                        Ver todos ({searchResults.length}) →
                      </button>
                    )}
                  </div>

                  {searchResults.length === 0 ? (
                    <p className="px-4 py-5 text-center text-xs text-zinc-500">
                      {isSearchingLive
                        ? 'Consultando catálogo en vivo...'
                        : 'Presiona Enter para buscar o prueba con otro título.'}
                    </p>
                  ) : (
                    <div className="max-h-[340px] divide-y divide-zinc-800/60 overflow-y-auto">
                      {searchResults.slice(0, 6).map((item) => {
                        const countdown =
                          item.status === 'RELEASING' && item.nextAiringEpisode?.airingAt
                            ? getCountdownFromAiringAt(item.nextAiringEpisode.airingAt, nowMs)
                            : null;

                        return (
                          <button
                            key={item.id}
                            type="button"
                            onClick={() => {
                              closeAllMenus();
                              onSelectSearchResult(item);
                            }}
                            className="flex w-full items-center gap-3 px-3.5 py-2.5 text-left transition-colors hover:bg-[#23252B]"
                          >
                            <div className="aspect-[2/3] w-9 shrink-0 overflow-hidden rounded bg-zinc-900">
                              <CoverImage
                                src={item.coverUrl}
                                alt={item.title}
                                title={item.title}
                                className="h-full w-full"
                              />
                            </div>
                            <div className="min-w-0 flex-1">
                              <p className="font-display text-xs sm:text-sm font-bold text-white truncate">
                                {item.title}
                              </p>
                              <p className="mt-0.5 text-[11px] text-zinc-400 truncate">
                                {item.isCurated
                                  ? `${item.mangaBridge.volumeLabel} · ${item.mangaBridge.chapterLabel}`
                                  : translateGenresToEs(item.genres).slice(0, 2).join(' · ') || 'Anime'}
                                {countdown
                                  ? ` · Ep. ${item.nextAiringEpisode?.episode} (${countdown.compact})`
                                  : ''}
                              </p>
                            </div>
                          </button>
                        );
                      })}
                    </div>
                  )}
                </div>
              )}
            </div>

            {/* Botón lupa solo en móvil compacto */}
            <button
              type="button"
              onClick={() => {
                setMobileSearchOpen((prev) => !prev);
                setCatalogOpen(false);
                setAccountOpen(false);
                setMobileMenuOpen(false);
              }}
              aria-expanded={mobileSearchOpen}
              aria-label="Buscar anime o manga"
              className={`flex md:hidden h-9 w-9 shrink-0 items-center justify-center rounded-lg border transition-colors ${
                mobileSearchOpen
                  ? 'border-[#9333EA] bg-[#141519] text-[#A855F7]'
                  : 'border-white/10 bg-[#141519]/80 text-zinc-200 hover:border-[#9333EA]/60 hover:text-white'
              }`}
            >
              {mobileSearchOpen ? <X className="h-4 w-4" /> : <Search className="h-4 w-4" />}
            </button>

            {/* Sorpréndeme (Icono al lado de Sin Spoilers / Iniciar sesión) */}
            <div className="relative group hidden sm:block">
              <button
                type="button"
                onClick={() => {
                  closeAllMenus();
                  onSurpriseMe();
                }}
                aria-label="Sorpréndeme: abrir un anime popular al azar"
                className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-white/10 bg-[#141519]/85 text-zinc-200 transition-colors hover:border-[#9333EA]/70 hover:bg-[#1B1D24] hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#9333EA]"
              >
                <Dices className="h-4 w-4 text-[#A855F7]" />
              </button>
              <span
                role="tooltip"
                className="pointer-events-none absolute left-1/2 top-[calc(100%+9px)] z-50 -translate-x-1/2 translate-y-1 rounded-lg border border-zinc-700/80 bg-[#141519] px-2.5 py-1 text-[11px] font-medium text-white opacity-0 shadow-xl shadow-black/80 transition-all duration-150 group-hover:translate-y-0 group-hover:opacity-100 group-focus-within:translate-y-0 group-focus-within:opacity-100 whitespace-nowrap"
              >
                Sorpréndeme · Anime al azar
              </span>
            </div>

            {/* Sin Spoilers (Icono justo al lado de Iniciar sesión) */}
            <div className="relative group hidden sm:block">
              <button
                type="button"
                role="switch"
                aria-checked={spoilerFreeMode}
                aria-label={
                  spoilerFreeMode
                    ? 'Modo Sin Spoilers activado: oculta sinopsis con spoilers'
                    : 'Modo Sin Spoilers desactivado: muestra sinopsis completas'
                }
                onClick={onToggleSpoilerFree}
                className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#9333EA] ${
                  spoilerFreeMode
                    ? 'border-[#9333EA]/60 bg-[#7C3AED]/15 text-white hover:border-[#9333EA]'
                    : 'border-amber-500/50 bg-amber-500/10 text-amber-300 hover:border-amber-400'
                }`}
              >
                {spoilerFreeMode ? (
                  <EyeOff className="h-4 w-4 text-[#C084FC]" />
                ) : (
                  <Eye className="h-4 w-4 text-amber-400" />
                )}
              </button>
              <span
                role="tooltip"
                className="pointer-events-none absolute left-1/2 top-[calc(100%+9px)] z-50 -translate-x-1/2 translate-y-1 rounded-lg border border-zinc-700/80 bg-[#141519] px-2.5 py-1 text-[11px] font-medium text-white opacity-0 shadow-xl shadow-black/80 transition-all duration-150 group-hover:translate-y-0 group-hover:opacity-100 group-focus-within:translate-y-0 group-focus-within:opacity-100 whitespace-nowrap"
              >
                {spoilerFreeMode ? 'Sin Spoilers · Activado' : 'Sin Spoilers · Desactivado'}
              </span>
            </div>

            {/* Menú hamburguesa en móvil y tablet (antes del botón de Iniciar sesión) */}
            <button
              type="button"
              onClick={() => {
                setMobileMenuOpen(true);
                setMobileSearchOpen(false);
              }}
              aria-expanded={mobileMenuOpen}
              aria-label="Abrir menú"
              className="inline-flex lg:hidden h-9 w-9 items-center justify-center rounded-lg border border-white/10 bg-[#141519] text-white"
            >
              <Menu className="h-4 w-4" />
            </button>

            {/* Cuenta / Iniciar sesión SIEMPRE en el extremo derecho */}
            {user ? (
              <div className="relative">
                <button
                  type="button"
                  aria-expanded={accountOpen}
                  aria-haspopup="menu"
                  aria-label="Menú de cuenta"
                  onClick={() => {
                    setAccountOpen((prev) => !prev);
                    setCatalogOpen(false);
                    setDesktopSearchFocused(false);
                  }}
                  className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-[#9333EA]/60 bg-[#141519] px-2.5 text-xs font-semibold text-white transition-colors hover:border-[#9333EA] hover:bg-[#1b1c22]"
                >
                  <span className="flex h-6 w-6 items-center justify-center rounded-full bg-[#7C3AED] font-display text-[11px] font-extrabold text-white">
                    {userInitial}
                  </span>
                  <ChevronDown
                    className={`h-3.5 w-3.5 text-zinc-400 transition-transform duration-150 ${
                      accountOpen ? 'rotate-180' : ''
                    }`}
                  />
                </button>

                {accountOpen && (
                  <div
                    role="menu"
                    aria-label="Opciones de cuenta"
                    className="absolute right-0 top-[48px] z-50 w-64 rounded-xl border border-[#27272A] bg-[#141519] py-2 shadow-2xl shadow-black/85"
                  >
                    <div className="border-b border-zinc-800 px-4 py-2.5">
                      <p className="text-[11px] font-medium text-zinc-400">
                        {isDemoUser(user) ? 'Cuenta de demostración' : 'Sesión iniciada'}
                      </p>
                      <p className="truncate text-xs font-semibold text-white">
                        {user.email || 'Usuario Tenkai'}
                      </p>
                    </div>

                    <button
                      type="button"
                      role="menuitem"
                      onClick={() => handleModeSelect('mi-lista')}
                      className={`flex w-full items-center gap-2.5 px-4 py-2.5 text-left text-sm transition-colors ${
                        navMode === 'mi-lista'
                          ? 'bg-[#23252B] font-semibold text-white'
                          : 'text-zinc-200 hover:bg-[#23252B] hover:text-white'
                      }`}
                    >
                      <Bookmark className="h-4 w-4 text-[#9333EA]" />
                      <span>Mi Lista de Seguimiento</span>
                    </button>

                    <button
                      type="button"
                      role="menuitem"
                      onClick={() => handleModeSelect('mis-valoraciones')}
                      className={`flex w-full items-center gap-2.5 px-4 py-2.5 text-left text-sm transition-colors ${
                        navMode === 'mis-valoraciones'
                          ? 'bg-[#23252B] font-semibold text-white'
                          : 'text-zinc-200 hover:bg-[#23252B] hover:text-white'
                      }`}
                    >
                      <Star className="h-4 w-4 text-amber-400" />
                      <span>Mis Valoraciones</span>
                    </button>

                    <button
                      type="button"
                      role="switch"
                      aria-checked={spoilerFreeMode}
                      onClick={onToggleSpoilerFree}
                      className="flex w-full items-center justify-between px-4 py-2.5 text-left text-sm text-zinc-200 transition-colors hover:bg-[#23252B] hover:text-white"
                    >
                      <span className="inline-flex items-center gap-2.5">
                        {spoilerFreeMode ? (
                          <EyeOff className="h-4 w-4 text-[#C084FC]" />
                        ) : (
                          <Eye className="h-4 w-4 text-amber-400" />
                        )}
                        <span>Sin Spoilers</span>
                      </span>
                      <span className="text-[11px] font-semibold text-[#C084FC]">
                        {spoilerFreeMode ? 'Sí' : 'No'}
                      </span>
                    </button>

                    <div className="my-1 border-t border-zinc-800" />

                    <button
                      type="button"
                      role="menuitem"
                      onClick={() => {
                        setAccountOpen(false);
                        onSignOut();
                      }}
                      className="flex w-full items-center gap-2.5 px-4 py-2.5 text-left text-sm text-rose-300 transition-colors hover:bg-[#23252B] hover:text-rose-200"
                    >
                      <LogOut className="h-4 w-4" />
                      <span>Cerrar sesión</span>
                    </button>
                  </div>
                )}
              </div>
            ) : (
              <button
                type="button"
                onClick={() => {
                  closeAllMenus();
                  onOpenAuth('login');
                }}
                className="inline-flex h-9 items-center gap-1.5 rounded-lg bg-[#7C3AED] px-3 sm:px-4 text-xs sm:text-[13px] font-semibold text-white transition-colors hover:bg-[#9333EA] whitespace-nowrap shrink-0"
              >
                <LogIn className="h-3.5 w-3.5 shrink-0" />
                <span className="hidden sm:inline">Iniciar sesión</span>
                <span className="sm:hidden">Entrar</span>
              </button>
            )}
          </div>
        </div>

        {/* Barra de Búsqueda Desplegable Solo para Móvil (<md) */}
        {mobileSearchOpen && (
          <div className="fixed inset-x-0 top-[64px] z-30 w-full border-b border-zinc-800 bg-[#141519]/98 backdrop-blur-md shadow-2xl shadow-black/90 md:hidden animate-slide-down">
            <div className="px-4 py-3">
              <form
                onSubmit={handleSubmitSearchBar}
                className="flex items-center gap-2 rounded-xl border border-zinc-700 bg-[#08080A] px-3 py-1.5 focus-within:border-[#9333EA]"
              >
                <Search className="h-4 w-4 shrink-0 text-zinc-400" />
                <input
                  ref={mobileSearchRef}
                  type="text"
                  value={searchQuery}
                  onChange={(e) => onSearchChange(e.target.value)}
                  placeholder="Buscar anime o manga..."
                  aria-label="Buscar anime en Tenkai Radar"
                  className="min-h-[38px] w-full bg-transparent text-sm text-white placeholder:text-zinc-500 focus:outline-none"
                />
                <button
                  type="submit"
                  className="inline-flex min-h-[34px] shrink-0 items-center rounded-lg bg-[#7C3AED] px-3 text-xs font-semibold text-white"
                >
                  Buscar
                </button>
              </form>

              {trimmedQuery.length > 0 && (
                <div className="mt-2.5 max-h-[55vh] overflow-y-auto border-t border-zinc-800 pt-2.5 space-y-1.5">
                  <div className="flex items-center justify-between text-xs text-zinc-400">
                    <span>Resultados ({searchResults.length})</span>
                    <button
                      type="button"
                      onClick={() => handleSubmitSearchBar()}
                      className="font-semibold text-[#C084FC]"
                    >
                      Ver todos →
                    </button>
                  </div>
                  {searchResults.slice(0, 5).map((item) => (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => {
                        closeAllMenus();
                        onSelectSearchResult(item);
                      }}
                      className="flex w-full items-center gap-3 rounded-lg bg-[#08080A] p-2 text-left"
                    >
                      <div className="aspect-[2/3] w-9 shrink-0 overflow-hidden rounded bg-zinc-900">
                        <CoverImage
                          src={item.coverUrl}
                          alt={item.title}
                          title={item.title}
                          className="h-full w-full"
                        />
                      </div>
                      <span className="font-display text-xs font-bold text-white line-clamp-1">
                        {item.title}
                      </span>
                    </button>
                  ))}
                </div>
              )}
            </div>
          </div>
        )}
      </header>

      {/* Menú Hamburguesa Móvil Full-Height Drawer */}
      {mobileMenuOpen && (
        <div className="fixed inset-0 z-50 lg:hidden">
          <div
            aria-hidden="true"
            onClick={() => setMobileMenuOpen(false)}
            className="fixed inset-0 bg-black/75 backdrop-blur-sm"
          />

          <aside
            aria-label="Menú móvil"
            className="fixed inset-y-0 right-0 flex w-[min(88vw,360px)] flex-col border-l border-zinc-800 bg-[#141519] shadow-2xl"
          >
            <div className="flex h-[64px] shrink-0 items-center justify-between border-b border-zinc-800 px-4">
              <div className="flex items-center gap-2">
                {CUSTOM_LOGO_URL.trim() !== '' && (
                  <img
                    src={CUSTOM_LOGO_URL}
                    alt="Logo de Tenkai Radar"
                    referrerPolicy="no-referrer"
                    className="h-7 w-auto shrink-0 object-contain rounded-none"
                  />
                )}
                <span className="font-display text-base font-extrabold text-white">
                  Tenkai <span className="text-[#9333EA]">Radar</span>
                </span>
              </div>
              <button
                type="button"
                onClick={() => setMobileMenuOpen(false)}
                aria-label="Cerrar menú"
                className="flex h-10 w-10 items-center justify-center rounded-lg bg-[#23252B] text-white"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <div className="flex-1 overflow-y-auto px-4 py-4 space-y-5">
              <div className="space-y-1.5">
                <button
                  type="button"
                  onClick={() => handleModeSelect('inicio')}
                  className={`flex min-h-[44px] w-full items-center gap-3 rounded-lg px-3.5 text-left text-sm font-semibold ${
                    navMode === 'inicio'
                      ? 'bg-[#7C3AED] text-white'
                      : 'bg-[#23252B]/70 text-zinc-200 hover:bg-[#23252B]'
                  }`}
                >
                  <Home className="h-4 w-4 shrink-0" />
                  <span>Inicio</span>
                </button>

                <div className="grid grid-cols-2 gap-2 pt-1">
                  <button
                    type="button"
                    onClick={() => handleModeSelect('en-emision')}
                    className="min-h-[44px] rounded-lg bg-[#23252B]/70 px-3 text-left text-sm font-medium text-zinc-200 hover:bg-[#23252B] hover:text-white"
                  >
                    En Emisión
                  </button>
                  <button
                    type="button"
                    onClick={() => handleModeSelect('calendario')}
                    className="min-h-[44px] rounded-lg bg-[#23252B]/70 px-3 text-left text-sm font-semibold text-emerald-400 hover:bg-[#23252B]"
                  >
                    Calendario 7d
                  </button>
                  <button
                    type="button"
                    onClick={() => handleModeSelect('guias-manga')}
                    className="min-h-[44px] rounded-lg bg-[#23252B]/70 px-3 text-left text-sm font-medium text-zinc-200 hover:bg-[#23252B] hover:text-white"
                  >
                    Guías Manga
                  </button>
                  <button
                    type="button"
                    onClick={() => handleModeSelect('directorio-az')}
                    className="min-h-[44px] rounded-lg bg-[#23252B]/70 px-3 text-left text-sm font-semibold text-[#C084FC] hover:bg-[#23252B]"
                  >
                    Catálogo A-Z
                  </button>
                  <button
                    type="button"
                    onClick={() => handleModeSelect('popular')}
                    className="min-h-[44px] rounded-lg bg-[#23252B]/70 px-3 text-left text-sm font-medium text-zinc-200 hover:bg-[#23252B] hover:text-white"
                  >
                    Más Populares
                  </button>
                  <button
                    type="button"
                    onClick={() => handleModeSelect('novedades')}
                    className="min-h-[44px] rounded-lg bg-[#23252B]/70 px-3 text-left text-sm font-medium text-zinc-200 hover:bg-[#23252B] hover:text-white"
                  >
                    Noticias
                  </button>
                  <button
                    type="button"
                    onClick={() => handleModeSelect('votaciones')}
                    className="col-span-2 flex min-h-[44px] items-center gap-2 rounded-lg border border-[#7C3AED]/40 bg-[#7C3AED]/15 px-3 text-left text-sm font-semibold text-[#E9D5FF] hover:bg-[#7C3AED] hover:text-white"
                  >
                    <Vote className="h-4 w-4 shrink-0" />
                    <span>Votaciones de la Comunidad</span>
                  </button>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-2 border-t border-zinc-800 pt-4">
                <button
                  type="button"
                  role="switch"
                  aria-checked={spoilerFreeMode}
                  onClick={onToggleSpoilerFree}
                  className={`flex min-h-[44px] items-center justify-center gap-2 rounded-lg border px-3 text-xs font-semibold ${
                    spoilerFreeMode
                      ? 'border-[#9333EA] bg-[#7C3AED]/20 text-white'
                      : 'border-amber-500/60 bg-amber-500/10 text-amber-300'
                  }`}
                >
                  {spoilerFreeMode ? (
                    <EyeOff className="h-4 w-4 text-[#C084FC]" />
                  ) : (
                    <Eye className="h-4 w-4 text-amber-400" />
                  )}
                  <span>Sin Spoilers</span>
                </button>

                <button
                  type="button"
                  onClick={() => {
                    setMobileMenuOpen(false);
                    onSurpriseMe();
                  }}
                  className="flex min-h-[44px] items-center justify-center gap-2 rounded-lg border border-zinc-700 bg-[#23252B] px-3 text-xs font-semibold text-white"
                >
                  <Dices className="h-4 w-4 text-[#A855F7]" />
                  <span>Sorpréndeme</span>
                </button>
              </div>

              <div className="border-t border-zinc-800 pt-4">
                <p className="mb-2.5 text-xs font-semibold text-zinc-400">
                  Géneros
                </p>
                <div className="grid grid-cols-2 gap-2">
                  {CRUNCHYROLL_CATEGORIES.map((theme) => (
                    <button
                      key={theme.id}
                      type="button"
                      onClick={() => handleThemeClick(theme)}
                      className={`min-h-[42px] rounded-lg px-3 py-2 text-left text-xs font-medium transition-colors truncate ${
                        navMode === 'tema' && selectedTheme?.id === theme.id
                          ? 'bg-[#7C3AED] text-white font-semibold'
                          : 'bg-[#23252B] text-zinc-200 hover:text-white'
                      }`}
                    >
                      {theme.labelEs}
                    </button>
                  ))}
                </div>
              </div>
            </div>

            <div className="shrink-0 border-t border-zinc-800 p-4">
              <a
                href={TENKAI_VAULT_BASE_URL}
                target="_blank"
                rel="noopener noreferrer"
                onClick={() => setMobileMenuOpen(false)}
                className="flex min-h-[46px] items-center justify-between rounded-xl bg-[#7C3AED] px-4 text-sm font-semibold text-white hover:bg-[#9333EA]"
              >
                <span>Tenkai Vault (Tienda Manga)</span>
                <ExternalLink className="h-4 w-4 shrink-0" />
              </a>
            </div>
          </aside>
        </div>
      )}
    </>
  );
}
