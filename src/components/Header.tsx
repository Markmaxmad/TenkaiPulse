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
  Home,
  ListOrdered,
  Loader2,
  LogIn,
  LogOut,
  Menu,
  Search,
  Star,
  Vote,
  X,
} from 'lucide-react';
import { CRUNCHYROLL_CATEGORIES, translateGenresToEs } from '../services/anilistApi';
import { TENKAI_VAULT_BASE_URL } from '../data/seriesCatalog';
import { AnimeSeries, NavFilterMode, ThemeFilter } from '../types/series';
import { getCountdownFromAiringAt } from '../utils/countdown';
import { CoverImage } from './CoverImage';

// Espacio reservado para insertar el logo PNG transparente sin recorte circular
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
  const [searchOpen, setSearchOpen] = useState(false);
  const [categoriesOpen, setCategoriesOpen] = useState(false);
  const [vaultOpen, setVaultOpen] = useState(false);
  const [accountOpen, setAccountOpen] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const searchInputRef = useRef<HTMLInputElement>(null);
  const headerRef = useRef<HTMLElement>(null);

  useEffect(() => {
    if (searchOpen) {
      const id = window.setTimeout(() => searchInputRef.current?.focus(), 40);
      return () => window.clearTimeout(id);
    }
  }, [searchOpen]);

  useEffect(() => {
    function handleOutside(e: MouseEvent) {
      if (headerRef.current && !headerRef.current.contains(e.target as Node)) {
        setCategoriesOpen(false);
        setVaultOpen(false);
        setAccountOpen(false);
      }
    }
    function handleEsc(e: KeyboardEvent) {
      if (e.key === 'Escape') {
        setCategoriesOpen(false);
        setVaultOpen(false);
        setAccountOpen(false);
        setMobileMenuOpen(false);
        setSearchOpen(false);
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

  const handleModeSelect = (mode: NavFilterMode) => {
    onSelectNavMode(mode);
    setCategoriesOpen(false);
    setVaultOpen(false);
    setAccountOpen(false);
    setMobileMenuOpen(false);
    setSearchOpen(false);
  };

  const handleThemeClick = (theme: ThemeFilter) => {
    onSelectTheme(theme);
    setCategoriesOpen(false);
    setVaultOpen(false);
    setAccountOpen(false);
    setMobileMenuOpen(false);
    setSearchOpen(false);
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
    `relative flex h-[60px] items-center px-2.5 xl:px-3.5 text-[13px] xl:text-sm font-medium transition-colors duration-150 whitespace-nowrap shrink-0 after:absolute after:inset-x-2.5 after:bottom-0 after:h-[2px] after:rounded-full after:transition-opacity after:duration-150 ${
      active
        ? 'text-white after:bg-[#9333EA] after:opacity-100'
        : 'text-[#DADADA] hover:text-white after:bg-[#9333EA]/60 after:opacity-0 hover:after:opacity-100'
    }`;

  const isCategoriesMode =
    navMode === 'tema' ||
    navMode === 'calendario' ||
    navMode === 'directorio-az' ||
    navMode === 'votaciones';

  const trimmedQuery = searchQuery.trim();

  const handleSubmitSearchBar = (e?: FormEvent) => {
    e?.preventDefault();
    if (!trimmedQuery) {
      searchInputRef.current?.focus();
      return;
    }
    setSearchOpen(false);
    setCategoriesOpen(false);
    setVaultOpen(false);
    setAccountOpen(false);
    setMobileMenuOpen(false);
    onSubmitSearch(trimmedQuery);
  };

  return (
    <>
      <header
        ref={headerRef}
        className="fixed inset-x-0 top-0 z-40 h-[60px] border-b border-white/[0.07] bg-[#16171C]/95 text-[#DADADA] backdrop-blur-md shadow-lg shadow-black/40"
      >
        <div className="mx-auto flex h-full max-w-[1440px] items-center justify-between gap-2 sm:gap-4 px-3 sm:px-6 lg:px-8">
          {/* Izquierda: Marca + Navegación horizontal */}
          <div className="flex h-full min-w-0 items-center gap-1 lg:gap-3">
            <button
              type="button"
              onClick={() => {
                onSearchChange('');
                handleModeSelect('inicio');
                window.scrollTo({ top: 0, behavior: 'smooth' });
              }}
              className="mr-1 lg:mr-3 flex min-h-[42px] items-center gap-2 rounded-lg px-1 py-1 text-left focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#9333EA] shrink-0"
            >
              {CUSTOM_LOGO_URL.trim() !== '' && (
                <img
                  src={CUSTOM_LOGO_URL}
                  alt="Logo de Tenkai Radar"
                  referrerPolicy="no-referrer"
                  className="h-7 sm:h-8 w-auto max-w-[100px] shrink-0 object-contain rounded-none"
                />
              )}
              <span className="font-display text-base sm:text-xl font-extrabold tracking-tight text-white whitespace-nowrap shrink-0">
                Tenkai <span className="text-[#9333EA]">Radar</span>
              </span>
            </button>

            {/* Navegación principal horizontal en escritorio */}
            <nav aria-label="Navegación principal" className="hidden lg:flex h-full items-center">
              <button
                type="button"
                onClick={() => handleModeSelect('novedades')}
                className={navLinkClass(navMode === 'novedades')}
              >
                Novedades
              </button>

              <button
                type="button"
                onClick={() => handleModeSelect('popular')}
                className={navLinkClass(navMode === 'popular')}
              >
                Popular
              </button>

              <button
                type="button"
                onClick={() => handleModeSelect('en-emision')}
                className={navLinkClass(navMode === 'en-emision')}
              >
                En Emisión
              </button>

              {/* Mega-Menú Categorías ▾ */}
              <div className="relative h-full">
                <button
                  type="button"
                  aria-expanded={categoriesOpen}
                  aria-haspopup="menu"
                  onClick={() => {
                    setCategoriesOpen((prev) => !prev);
                    setVaultOpen(false);
                    setSearchOpen(false);
                  }}
                  className={`${navLinkClass(isCategoriesMode || categoriesOpen)} gap-1.5`}
                >
                  <span>Categorías</span>
                  <ChevronDown
                    className={`h-3.5 w-3.5 transition-transform duration-150 ${
                      categoriesOpen ? 'rotate-180' : ''
                    }`}
                  />
                </button>

                {categoriesOpen && (
                  <div
                    role="menu"
                    aria-label="Mega-menú de categorías"
                    className="fixed left-1/2 top-[60px] w-[min(92vw,840px)] -translate-x-1/2 lg:left-auto lg:translate-x-0 lg:absolute bg-[#141519] border border-[#27272A] shadow-2xl shadow-black/80"
                  >
                    <div className="grid grid-cols-1 md:grid-cols-[240px_1fr]">
                      {/* Zona Izquierda: Accesos especiales */}
                      <div className="border-b md:border-b-0 md:border-r border-zinc-800 p-4 space-y-1">
                        <button
                          type="button"
                          role="menuitem"
                          onClick={() => handleModeSelect('directorio-az')}
                          className={`flex w-full items-center gap-3 rounded px-3 py-2.5 text-left text-sm transition-colors ${
                            navMode === 'directorio-az'
                              ? 'bg-[#23252B] text-white font-semibold'
                              : 'text-[#DADADA] hover:bg-[#23252B]/80 hover:text-white'
                          }`}
                        >
                          <ListOrdered className="h-4 w-4 text-[#9333EA] shrink-0" />
                          <span>Ver todo (A-Z)</span>
                        </button>

                        <button
                          type="button"
                          role="menuitem"
                          onClick={() => handleModeSelect('calendario')}
                          className={`flex w-full items-center gap-3 rounded px-3 py-2.5 text-left text-sm transition-colors ${
                            navMode === 'calendario'
                              ? 'bg-[#23252B] text-white font-semibold'
                              : 'text-[#DADADA] hover:bg-[#23252B]/80 hover:text-white'
                          }`}
                        >
                          <Calendar className="h-4 w-4 text-emerald-400 shrink-0" />
                          <span>Calendario de lanzamientos</span>
                        </button>

                        <button
                          type="button"
                          role="menuitem"
                          onClick={() => handleModeSelect('votaciones')}
                          className={`flex w-full items-center gap-3 rounded px-3 py-2.5 text-left text-sm transition-colors ${
                            navMode === 'votaciones'
                              ? 'bg-[#23252B] text-white font-semibold'
                              : 'text-[#DADADA] hover:bg-[#23252B]/80 hover:text-white'
                          }`}
                        >
                          <Vote className="h-4 w-4 text-[#C084FC] shrink-0" />
                          <span>Votaciones de la Comunidad</span>
                        </button>
                      </div>

                      {/* Zona Derecha: Encabezado TEMAS + grilla de 3-4 columnas */}
                      <div className="p-5">
                        <p className="mb-3 px-2 text-[11px] font-bold tracking-wider text-zinc-500">
                          TEMAS
                        </p>
                        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-1">
                          {CRUNCHYROLL_CATEGORIES.map((theme) => {
                            const isSelected =
                              navMode === 'tema' && selectedTheme?.id === theme.id;
                            return (
                              <button
                                key={theme.id}
                                type="button"
                                role="menuitem"
                                onClick={() => handleThemeClick(theme)}
                                className={`rounded px-2.5 py-2 text-left text-xs sm:text-[13px] transition-colors whitespace-nowrap truncate ${
                                  isSelected
                                    ? 'bg-[#9333EA] text-white font-semibold'
                                    : 'text-[#DADADA] hover:bg-[#23252B] hover:text-white'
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

              {/* Separador vertical sutil */}
              <div aria-hidden="true" className="mx-2 h-5 border-l border-zinc-700" />

              <button
                type="button"
                onClick={() => handleModeSelect('guias-manga')}
                className={navLinkClass(navMode === 'guias-manga')}
              >
                Guías Manga
              </button>

              {/* Dropdown Tenkai Vault */}
              <div className="relative h-full">
                <button
                  type="button"
                  aria-expanded={vaultOpen}
                  aria-haspopup="menu"
                  onClick={() => {
                    setVaultOpen((prev) => !prev);
                    setCategoriesOpen(false);
                    setSearchOpen(false);
                  }}
                  className={`${navLinkClass(vaultOpen)} gap-1.5`}
                >
                  <span>Tenkai Vault</span>
                  <ChevronDown
                    className={`h-3.5 w-3.5 transition-transform duration-150 ${
                      vaultOpen ? 'rotate-180' : ''
                    }`}
                  />
                </button>

                {vaultOpen && (
                  <div
                    role="menu"
                    className="absolute left-0 top-[60px] w-60 bg-[#141519] py-2 shadow-2xl shadow-black/70 border border-[#27272A]"
                  >
                    <a
                      role="menuitem"
                      href={TENKAI_VAULT_BASE_URL}
                      target="_blank"
                      rel="noopener noreferrer"
                      onClick={() => setVaultOpen(false)}
                      className="flex items-center justify-between px-4 py-2.5 text-sm font-semibold text-white hover:bg-[#23252B]"
                    >
                      <span>Comprar Mangas</span>
                      <ExternalLink className="h-3.5 w-3.5 text-[#9333EA]" />
                    </a>
                    <a
                      role="menuitem"
                      href={`${TENKAI_VAULT_BASE_URL}?category=shonen`}
                      target="_blank"
                      rel="noopener noreferrer"
                      onClick={() => setVaultOpen(false)}
                      className="flex items-center justify-between px-4 py-2 text-sm text-[#DADADA] hover:bg-[#23252B] hover:text-white"
                    >
                      <span>Catálogo Shōnen</span>
                      <ExternalLink className="h-3.5 w-3.5 opacity-60" />
                    </a>
                    <a
                      role="menuitem"
                      href={`${TENKAI_VAULT_BASE_URL}?category=seinen`}
                      target="_blank"
                      rel="noopener noreferrer"
                      onClick={() => setVaultOpen(false)}
                      className="flex items-center justify-between px-4 py-2 text-sm text-[#DADADA] hover:bg-[#23252B] hover:text-white"
                    >
                      <span>Catálogo Seinen</span>
                      <ExternalLink className="h-3.5 w-3.5 opacity-60" />
                    </a>
                  </div>
                )}
              </div>
            </nav>
          </div>

          {/* Derecha: Lupa + Sorpréndeme (icono) + Sin Spoilers (icono) + Iniciar sesión / Cuenta a la derecha */}
          <div className="flex shrink-0 items-center gap-1.5 sm:gap-2">
            {/* Buscador (Icono compacto con tooltip) */}
            <div className="relative group">
              <button
                type="button"
                onClick={() => {
                  setSearchOpen((prev) => !prev);
                  setCategoriesOpen(false);
                  setVaultOpen(false);
                  setAccountOpen(false);
                  setMobileMenuOpen(false);
                }}
                aria-expanded={searchOpen}
                aria-label="Buscar anime o manga"
                className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border transition-colors ${
                  searchOpen
                    ? 'border-[#9333EA] bg-[#141519] text-[#A855F7]'
                    : 'border-white/[0.08] bg-[#141519]/80 text-[#DADADA] hover:border-[#9333EA]/60 hover:text-white'
                }`}
              >
                {searchOpen ? <X className="h-4 w-4" /> : <Search className="h-4 w-4" />}
              </button>
              <span
                role="tooltip"
                className="pointer-events-none absolute left-1/2 top-[calc(100%+9px)] z-50 -translate-x-1/2 translate-y-1 rounded-lg border border-zinc-700/80 bg-[#141519] px-2.5 py-1 text-[11px] font-medium text-white opacity-0 shadow-xl shadow-black/80 transition-all duration-150 group-hover:translate-y-0 group-hover:opacity-100 group-focus-within:translate-y-0 group-focus-within:opacity-100 whitespace-nowrap"
              >
                {searchOpen ? 'Cerrar buscador' : 'Buscar anime o manga'}
              </span>
            </div>

            {/* Sorpréndeme (Solo icono en botón pequeño + tooltip descriptivo al pasar el cursor) */}
            <div className="relative group hidden sm:block">
              <button
                type="button"
                onClick={() => {
                  setSearchOpen(false);
                  onSurpriseMe();
                }}
                aria-label="Sorpréndeme: abrir un anime popular al azar"
                className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-white/[0.08] bg-[#141519]/80 text-[#DADADA] transition-colors hover:border-[#9333EA]/70 hover:bg-[#1B1D24] hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#9333EA]"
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

            {/* Sin Spoilers (Solo icono en botón pequeño + tooltip dinámico al pasar el cursor) */}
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

            {/* Menú hamburguesa móvil */}
            <button
              type="button"
              onClick={() => {
                setMobileMenuOpen(true);
                setSearchOpen(false);
              }}
              aria-expanded={mobileMenuOpen}
              aria-label="Abrir menú"
              className="inline-flex lg:hidden h-9 w-9 items-center justify-center rounded-lg border border-white/[0.08] bg-[#141519] text-white"
            >
              <Menu className="h-4 w-4" />
            </button>

            {/* Iniciar sesión / Avatar de usuario al extremo derecho del encabezado */}
            {user ? (
              <div className="relative">
                <button
                  type="button"
                  aria-expanded={accountOpen}
                  aria-haspopup="menu"
                  aria-label="Menú de cuenta"
                  onClick={() => {
                    setAccountOpen((prev) => !prev);
                    setCategoriesOpen(false);
                    setVaultOpen(false);
                    setSearchOpen(false);
                  }}
                  className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-[#9333EA]/60 bg-[#141519] px-2 text-xs font-semibold text-white transition-colors hover:border-[#9333EA] hover:bg-[#1b1c22]"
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
                      <p className="text-[11px] font-medium text-zinc-400">Sesión iniciada</p>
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
                          : 'text-[#DADADA] hover:bg-[#23252B] hover:text-white'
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
                          : 'text-[#DADADA] hover:bg-[#23252B] hover:text-white'
                      }`}
                    >
                      <Star className="h-4 w-4 text-amber-400" />
                      <span>Mis Valoraciones</span>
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
                  setSearchOpen(false);
                  setCategoriesOpen(false);
                  setVaultOpen(false);
                  onOpenAuth('login');
                }}
                className="inline-flex h-9 items-center gap-1.5 rounded-lg bg-[#7C3AED] px-2.5 sm:px-3.5 text-xs font-semibold text-white transition-colors hover:bg-[#9333EA] whitespace-nowrap shrink-0"
              >
                <LogIn className="h-3.5 w-3.5 shrink-0" />
                <span className="hidden sm:inline">Iniciar sesión</span>
                <span className="sm:hidden">Entrar</span>
              </button>
            )}
          </div>
        </div>

        {/* Barra de Búsqueda Desplegable Dedicada Debajo del Header */}
        {searchOpen && (
          <div className="fixed inset-x-0 top-[60px] z-30 w-full border-b border-zinc-800 bg-[#141519]/98 backdrop-blur-md shadow-2xl shadow-black/90 animate-slide-down">
            <div className="mx-auto max-w-[1440px] px-3 py-3 sm:px-6 lg:px-8">
              <form
                onSubmit={handleSubmitSearchBar}
                className="flex items-center gap-2 rounded-xl border border-zinc-700 bg-[#08080A] px-3 py-1.5 focus-within:border-[#9333EA]"
              >
                <Search className="h-4 w-4 shrink-0 text-zinc-400" />
                <input
                  ref={searchInputRef}
                  type="text"
                  value={searchQuery}
                  onChange={(e) => onSearchChange(e.target.value)}
                  placeholder="Buscar anime, manga o palabra clave (ej. One, Solo, Naruto)..."
                  aria-label="Buscar anime en Tenkai Radar"
                  className="min-h-[38px] w-full bg-transparent text-sm sm:text-base text-white placeholder:text-zinc-500 focus:outline-none"
                />

                {searchQuery.length > 0 && (
                  <button
                    type="button"
                    onClick={() => {
                      onSearchChange('');
                      searchInputRef.current?.focus();
                    }}
                    aria-label="Limpiar búsqueda"
                    className="min-h-[34px] shrink-0 rounded-md bg-[#23252B] px-2.5 text-xs font-medium text-zinc-200 hover:bg-zinc-700 hover:text-white"
                  >
                    <span className="hidden sm:inline">Limpiar</span>
                    <X className="h-3.5 w-3.5 sm:hidden" />
                  </button>
                )}

                <button
                  type="submit"
                  className="inline-flex min-h-[36px] shrink-0 items-center gap-1.5 rounded-lg bg-[#7C3AED] px-3 sm:px-4 text-xs font-semibold text-white transition-colors hover:bg-[#9333EA] whitespace-nowrap"
                >
                  <Search className="h-3.5 w-3.5" />
                  <span>Buscar</span>
                </button>

                <button
                  type="button"
                  onClick={() => setSearchOpen(false)}
                  aria-label="Cerrar barra de búsqueda"
                  className="flex min-h-[36px] min-w-[36px] shrink-0 items-center justify-center rounded-md text-zinc-400 hover:bg-[#23252B] hover:text-white"
                >
                  <X className="h-4 w-4" />
                </button>
              </form>

              {/* Sugerencias rápidas en vivo y acceso a la página completa de resultados */}
              {trimmedQuery.length > 0 && (
                <div className="mt-3 max-h-[60vh] overflow-y-auto border-t border-zinc-800/80 pt-3">
                  <div className="mb-2.5 flex flex-wrap items-center justify-between gap-2 text-xs text-zinc-400">
                    <span>
                      Coincidencias rápidas para{' '}
                      <strong className="text-white">«{trimmedQuery}»</strong>
                    </span>

                    <div className="flex items-center gap-3">
                      {isSearchingLive && (
                        <span className="inline-flex items-center gap-1.5 text-[#C084FC]">
                          <Loader2 className="h-3.5 w-3.5 animate-spin" />
                          Buscando...
                        </span>
                      )}
                      <button
                        type="button"
                        onClick={() => handleSubmitSearchBar()}
                        className="font-semibold text-[#C084FC] transition-colors hover:text-white whitespace-nowrap"
                      >
                        Ver página completa ({searchResults.length}) →
                      </button>
                    </div>
                  </div>

                  {searchResults.length === 0 ? (
                    <p className="py-5 text-center text-sm text-zinc-500">
                      {isSearchingLive
                        ? 'Consultando catálogo en vivo...'
                        : 'Presiona Buscar o intenta con otra palabra clave.'}
                    </p>
                  ) : (
                    <div className="grid grid-cols-1 gap-2 sm:grid-cols-2 lg:grid-cols-3">
                      {searchResults.slice(0, 9).map((item) => {
                        const countdown =
                          item.status === 'RELEASING' && item.nextAiringEpisode?.airingAt
                            ? getCountdownFromAiringAt(item.nextAiringEpisode.airingAt, nowMs)
                            : null;

                        return (
                          <button
                            key={item.id}
                            type="button"
                            onClick={() => {
                              setSearchOpen(false);
                              onSelectSearchResult(item);
                            }}
                            className="flex min-h-[66px] items-center gap-3 rounded-xl bg-[#08080A] p-2.5 text-left transition-colors hover:bg-[#23252B] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#9333EA]"
                          >
                            <div className="aspect-[2/3] w-11 shrink-0 overflow-hidden rounded-md bg-zinc-900">
                              <CoverImage
                                src={item.coverUrl}
                                alt={item.title}
                                title={item.title}
                                className="h-full w-full"
                              />
                            </div>
                            <div className="min-w-0 flex-1">
                              <p className="font-display text-sm font-bold text-white line-clamp-1">
                                {item.title}
                              </p>
                              <p className="mt-0.5 text-[11px] font-medium text-[#C084FC] truncate">
                                {item.isCurated
                                  ? `${item.mangaBridge.volumeLabel} · ${item.mangaBridge.chapterLabel}`
                                  : translateGenresToEs(item.genres).slice(0, 2).join(' · ') || 'Anime'}
                              </p>
                              <p className="mt-0.5 font-mono text-[10px] text-zinc-400 tabular-nums">
                                {countdown
                                  ? `Ep. ${item.nextAiringEpisode?.episode} · ${countdown.compact}`
                                  : item.status === 'RELEASING'
                                  ? 'En Emisión'
                                  : item.status === 'NOT_YET_RELEASED'
                                  ? 'Próximo Estreno'
                                  : 'Finalizado'}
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
            <div className="flex h-[60px] shrink-0 items-center justify-between border-b border-zinc-800 px-4">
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
                className="flex h-11 w-11 items-center justify-center rounded-lg bg-[#23252B] text-white"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <div className="flex-1 overflow-y-auto px-4 py-4 space-y-5">
              {/* Enlaces principales */}
              <div className="space-y-1.5">
                <button
                  type="button"
                  onClick={() => handleModeSelect('inicio')}
                  className={`flex min-h-[44px] w-full items-center gap-3 rounded-lg px-3.5 text-left text-sm font-semibold ${
                    navMode === 'inicio'
                      ? 'bg-[#7C3AED] text-white'
                      : 'bg-[#23252B]/70 text-[#DADADA] hover:bg-[#23252B]'
                  }`}
                >
                  <Home className="h-4 w-4 shrink-0" />
                  <span>Inicio</span>
                </button>

                <div className="grid grid-cols-2 gap-2 pt-1">
                  <button
                    type="button"
                    onClick={() => handleModeSelect('novedades')}
                    className="min-h-[44px] rounded-lg bg-[#23252B]/70 px-3 text-left text-sm font-medium text-[#DADADA] hover:bg-[#23252B] hover:text-white"
                  >
                    Novedades
                  </button>
                  <button
                    type="button"
                    onClick={() => handleModeSelect('popular')}
                    className="min-h-[44px] rounded-lg bg-[#23252B]/70 px-3 text-left text-sm font-medium text-[#DADADA] hover:bg-[#23252B] hover:text-white"
                  >
                    Popular
                  </button>
                  <button
                    type="button"
                    onClick={() => handleModeSelect('en-emision')}
                    className="min-h-[44px] rounded-lg bg-[#23252B]/70 px-3 text-left text-sm font-medium text-[#DADADA] hover:bg-[#23252B] hover:text-white"
                  >
                    En Emisión
                  </button>
                  <button
                    type="button"
                    onClick={() => handleModeSelect('guias-manga')}
                    className="min-h-[44px] rounded-lg bg-[#23252B]/70 px-3 text-left text-sm font-medium text-[#DADADA] hover:bg-[#23252B] hover:text-white"
                  >
                    Guías Manga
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
                    onClick={() => handleModeSelect('directorio-az')}
                    className="min-h-[44px] rounded-lg bg-[#23252B]/70 px-3 text-left text-sm font-semibold text-[#C084FC] hover:bg-[#23252B]"
                  >
                    Ver todo A-Z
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

              {/* Cuenta en móvil */}
              <div className="border-t border-zinc-800 pt-4">
                {user ? (
                  <div className="space-y-2">
                    <div className="flex items-center gap-2.5 rounded-lg bg-[#23252B]/70 px-3 py-2.5">
                      <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-[#7C3AED] font-display text-xs font-extrabold text-white">
                        {userInitial}
                      </span>
                      <span className="truncate text-xs font-semibold text-white">
                        {user.email || 'Usuario Tenkai'}
                      </span>
                    </div>
                    <div className="grid grid-cols-2 gap-2">
                      <button
                        type="button"
                        onClick={() => handleModeSelect('mi-lista')}
                        className="flex min-h-[44px] items-center justify-center gap-1.5 rounded-lg bg-[#23252B] px-3 text-xs font-semibold text-white"
                      >
                        <Bookmark className="h-3.5 w-3.5 text-[#9333EA]" />
                        <span>Mi Lista</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => handleModeSelect('mis-valoraciones')}
                        className="flex min-h-[44px] items-center justify-center gap-1.5 rounded-lg bg-[#23252B] px-3 text-xs font-semibold text-white"
                      >
                        <Star className="h-3.5 w-3.5 text-amber-400" />
                        <span>Valoraciones</span>
                      </button>
                    </div>
                    <button
                      type="button"
                      onClick={() => {
                        setMobileMenuOpen(false);
                        onSignOut();
                      }}
                      className="flex min-h-[44px] w-full items-center justify-center gap-2 rounded-lg border border-rose-500/30 bg-rose-500/10 text-xs font-semibold text-rose-300"
                    >
                      <LogOut className="h-3.5 w-3.5" />
                      <span>Cerrar sesión</span>
                    </button>
                  </div>
                ) : (
                  <div className="grid grid-cols-2 gap-2">
                    <button
                      type="button"
                      onClick={() => {
                        setMobileMenuOpen(false);
                        onOpenAuth('login');
                      }}
                      className="flex min-h-[44px] items-center justify-center gap-1.5 rounded-lg bg-[#7C3AED] px-3 text-xs font-semibold text-white"
                    >
                      <LogIn className="h-3.5 w-3.5" />
                      <span>Iniciar sesión</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setMobileMenuOpen(false);
                        onOpenAuth('register');
                      }}
                      className="flex min-h-[44px] items-center justify-center rounded-lg border border-zinc-700 bg-[#23252B] px-3 text-xs font-semibold text-white"
                    >
                      <span>Crear cuenta</span>
                    </button>
                  </div>
                )}
              </div>

              {/* Controles rápidos: Sin Spoilers + Sorpréndeme */}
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

              {/* Categorías (Temas) en cuadrícula de 2 columnas */}
              <div className="border-t border-zinc-800 pt-4">
                <p className="mb-2.5 text-[11px] font-bold tracking-wider text-zinc-500">
                  CATEGORÍAS
                </p>
                <div className="grid grid-cols-2 gap-2">
                  {CRUNCHYROLL_CATEGORIES.map((theme) => (
                    <button
                      key={theme.id}
                      type="button"
                      onClick={() => handleThemeClick(theme)}
                      className={`min-h-[44px] rounded-lg px-3 py-2 text-left text-xs font-medium transition-colors truncate ${
                        navMode === 'tema' && selectedTheme?.id === theme.id
                          ? 'bg-[#9333EA] text-white font-semibold'
                          : 'bg-[#23252B] text-[#DADADA] hover:text-white'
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
                className="flex min-h-[48px] items-center justify-between rounded-xl bg-[#7C3AED] px-4 text-sm font-semibold text-white hover:bg-[#9333EA]"
              >
                <span>Tenkai Vault (Comprar Mangas)</span>
                <ExternalLink className="h-4 w-4 shrink-0" />
              </a>
            </div>
          </aside>
        </div>
      )}
    </>
  );
}
