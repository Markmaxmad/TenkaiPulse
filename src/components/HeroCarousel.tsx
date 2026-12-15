import { useCallback, useEffect, useRef, useState } from 'react';
import {
  Bookmark,
  BookOpen,
  Calendar,
  Check,
  ChevronLeft,
  ChevronRight,
  Star,
} from 'lucide-react';
import { AnimatePresence, motion, useReducedMotion } from 'motion/react';
import { translateGenresToEs } from '../services/anilistApi';
import { looksSpanish, translateTextToSpanish } from '../services/translateEs';
import { AnimeSeries } from '../types/series';
import { getCountdownFromAiringAt } from '../utils/countdown';
import { CoverImage } from './CoverImage';

interface HeroCarouselProps {
  slides: AnimeSeries[];
  nowMs: number;
  spoilerFreeMode: boolean;
  isInWatchlist: (series: AnimeSeries) => boolean;
  onToggleWatchlist: (series: AnimeSeries) => void;
  onOpenDetail: (series: AnimeSeries) => void;
  onOpenCalendar: () => void;
}

const SLIDE_DURATION_MS = 10000;
const FLUID_EASE: [number, number, number, number] = [0.22, 1, 0.36, 1];

type ViewportTier = 'mobile' | 'tablet' | 'desktop-lg' | 'desktop-xl';

function getCircularOffset(index: number, activeIndex: number, total: number): number {
  if (total <= 1) return 0;
  let diff = index - activeIndex;
  const half = total / 2;
  while (diff > half) diff -= total;
  while (diff < -half) diff += total;
  return diff;
}

export function HeroCarousel({
  slides,
  nowMs,
  spoilerFreeMode,
  isInWatchlist,
  onToggleWatchlist,
  onOpenDetail,
  onOpenCalendar,
}: HeroCarouselProps) {
  const [activeIndex, setActiveIndex] = useState(0);
  const [direction, setDirection] = useState<1 | -1>(1);
  const [isPaused, setIsPaused] = useState(false);
  const [viewportTier, setViewportTier] = useState<ViewportTier>(() => {
    if (typeof window === 'undefined') return 'desktop-xl';
    if (window.innerWidth < 640) return 'mobile';
    if (window.innerWidth < 1024) return 'tablet';
    if (window.innerWidth < 1280) return 'desktop-lg';
    return 'desktop-xl';
  });
  const [translatedSynopses, setTranslatedSynopses] = useState<Record<string, string>>({});

  const prefersReducedMotion = useReducedMotion();
  const pointerStartXRef = useRef<number | null>(null);
  const didSwipeRef = useRef(false);

  useEffect(() => {
    const updateTier = () => {
      if (window.innerWidth < 640) setViewportTier('mobile');
      else if (window.innerWidth < 1024) setViewportTier('tablet');
      else if (window.innerWidth < 1280) setViewportTier('desktop-lg');
      else setViewportTier('desktop-xl');
    };
    window.addEventListener('resize', updateTier);
    return () => window.removeEventListener('resize', updateTier);
  }, []);

  useEffect(() => {
    if (slides.length <= 1 || isPaused) return;
    const timer = window.setInterval(() => {
      setDirection(1);
      setActiveIndex((prev) => (prev + 1) % slides.length);
    }, SLIDE_DURATION_MS);
    return () => window.clearInterval(timer);
  }, [slides.length, activeIndex, isPaused]);

  const safeIndex = activeIndex % Math.max(1, slides.length);
  const active = slides[safeIndex];

  // Precarga silenciosa de las imágenes de fondo vecinas para que el crossfade sea instantáneo
  useEffect(() => {
    if (slides.length <= 1 || typeof Image === 'undefined') return;
    const neighborOffsets = [-1, 1, 2];
    for (const offset of neighborOffsets) {
      const idx = (safeIndex + offset + slides.length) % slides.length;
      const neighbor = slides[idx];
      const url = neighbor?.backdropUrl || neighbor?.coverUrl;
      if (url) {
        const img = new Image();
        img.referrerPolicy = 'no-referrer';
        img.src = url;
      }
    }
  }, [slides, safeIndex]);

  useEffect(() => {
    const controller = new AbortController();
    for (const slide of slides) {
      const candidate =
        spoilerFreeMode || !slide.shortSynopsisSpoiler
          ? slide.shortSynopsisSafe
          : slide.shortSynopsisSpoiler;
      if (candidate && !looksSpanish(candidate) && !translatedSynopses[slide.id]) {
        translateTextToSpanish(candidate, controller.signal)
          .then((es) => {
            if (!controller.signal.aborted && es) {
              setTranslatedSynopses((prev) =>
                prev[slide.id] === es ? prev : { ...prev, [slide.id]: es }
              );
            }
          })
          .catch(() => {});
      }
    }
    return () => controller.abort();
  }, [slides, spoilerFreeMode, translatedSynopses]);

  const changeSlide = useCallback(
    (targetIndex: number) => {
      if (slides.length === 0) return;
      const diff = getCircularOffset(targetIndex, safeIndex, slides.length);
      setDirection(diff < 0 ? -1 : 1);
      setActiveIndex(targetIndex);
    },
    [slides.length, safeIndex]
  );

  const goPrev = useCallback(() => {
    if (slides.length === 0) return;
    setDirection(-1);
    setActiveIndex((prev) => (prev - 1 + slides.length) % slides.length);
  }, [slides.length]);

  const goNext = useCallback(() => {
    if (slides.length === 0) return;
    setDirection(1);
    setActiveIndex((prev) => (prev + 1) % slides.length);
  }, [slides.length]);

  if (slides.length === 0 || !active) return null;

  const isReleasing = active.status === 'RELEASING';
  const countdown =
    isReleasing && active.nextAiringEpisode?.airingAt
      ? getCountdownFromAiringAt(active.nextAiringEpisode.airingAt, nowMs)
      : null;

  const bgImage = active.backdropUrl || active.coverUrl;
  const rawSynopsis =
    spoilerFreeMode || !active.shortSynopsisSpoiler
      ? active.shortSynopsisSafe
      : active.shortSynopsisSpoiler;

  const synopsis =
    translatedSynopses[active.id] ||
    (looksSpanish(rawSynopsis)
      ? rawSynopsis
      : 'Estreno destacado sincronizado en vivo en Tenkai Radar.');

  const activeSaved = isInWatchlist(active);
  const activeGenresEs = translateGenresToEs(active.genres).slice(0, 3);

  const maxVisibleOffset = viewportTier === 'mobile' ? 1 : 2;
  const stepOneX =
    viewportTier === 'mobile'
      ? 68
      : viewportTier === 'tablet'
      ? 76
      : viewportTier === 'desktop-lg'
      ? 74
      : 82;
  const stepTwoX =
    viewportTier === 'tablet' ? 132 : viewportTier === 'desktop-lg' ? 128 : 142;

  const handlePointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    pointerStartXRef.current = e.clientX;
    didSwipeRef.current = false;
  };

  const handlePointerUp = (e: React.PointerEvent<HTMLDivElement>) => {
    if (pointerStartXRef.current === null) return;
    const deltaX = e.clientX - pointerStartXRef.current;
    pointerStartXRef.current = null;
    if (Math.abs(deltaX) > 42) {
      didSwipeRef.current = true;
      if (deltaX < 0) goNext();
      else goPrev();
      window.setTimeout(() => {
        didSwipeRef.current = false;
      }, 150);
    }
  };

  return (
    <section
      aria-label="Mural panorámico de animes en emisión con abanico 3D"
      onMouseEnter={() => setIsPaused(true)}
      onMouseLeave={() => setIsPaused(false)}
      tabIndex={0}
      onKeyDown={(e) => {
        if (e.key === 'ArrowLeft') goPrev();
        if (e.key === 'ArrowRight') goNext();
      }}
      className="relative flex min-h-[540px] sm:min-h-[580px] lg:min-h-[600px] w-full flex-col justify-end overflow-x-clip overflow-y-hidden pt-[84px] pb-7 focus-visible:outline-none"
    >
      {/* Fondo panorámico con crossfade cinematográfico y paralaje direccional suave */}
      <div className="pointer-events-none absolute inset-0 z-0 overflow-hidden bg-[#08080A]">
        <AnimatePresence mode="sync" custom={direction} initial={false}>
          <motion.div
            key={`mural-bg-${active.id}`}
            custom={direction}
            variants={{
              enter: (dir: 1 | -1) =>
                prefersReducedMotion
                  ? { opacity: 0 }
                  : {
                      opacity: 0,
                      scale: 1.09,
                      x: dir * 28,
                      filter: 'blur(8px)',
                    },
              center: {
                opacity: 1,
                scale: 1.01,
                x: 0,
                filter: 'blur(0px)',
              },
              exit: (dir: 1 | -1) =>
                prefersReducedMotion
                  ? { opacity: 0 }
                  : {
                      opacity: 0,
                      scale: 0.99,
                      x: -dir * 22,
                      filter: 'blur(6px)',
                    },
            }}
            initial="enter"
            animate="center"
            exit="exit"
            transition={{
              opacity: { duration: 0.85, ease: FLUID_EASE },
              x: { duration: 0.95, ease: FLUID_EASE },
              filter: { duration: 0.72, ease: 'easeOut' },
              scale: { duration: prefersReducedMotion ? 0.01 : 11, ease: 'linear' },
            }}
            className="absolute inset-0 will-change-transform"
          >
            {bgImage ? (
              <img
                src={bgImage}
                alt={active.title}
                referrerPolicy="no-referrer"
                className="h-full w-full object-cover object-center brightness-[0.72]"
              />
            ) : (
              <div className="h-full w-full bg-gradient-to-br from-[#1b1033] via-[#08080A] to-[#121216]" />
            )}
          </motion.div>
        </AnimatePresence>

        {/* Degradados oscuros sin costuras hacia la izquierda y parte inferior */}
        <div
          aria-hidden="true"
          className="absolute inset-0 bg-gradient-to-r from-[#08080A] via-[#08080A]/75 to-[#08080A]/30"
        />
        <div
          aria-hidden="true"
          className="absolute inset-0 bg-gradient-to-t from-[#08080A] via-[#08080A]/45 to-[#08080A]/30"
        />
        <div
          aria-hidden="true"
          className="absolute -bottom-24 right-8 h-72 w-72 rounded-full bg-[#7C3AED]/18 blur-3xl"
        />
      </div>

      {/* Contenido Split: Info Editorial Izquierda + Abanico 3D compacto en esquina derecha */}
      <div className="relative z-10 mx-auto w-full max-w-[1440px] px-4 sm:px-6 lg:px-10">
        <div className="flex flex-col-reverse gap-6 lg:flex-row lg:items-end lg:justify-between lg:gap-8">
          {/* Bloque Editorial Izquierdo con transición fluida superpuesta (sin saltos ni pausas) */}
          <div className="min-w-0 max-w-xl flex-1 pb-1">
            <div className="relative">
              <AnimatePresence mode="popLayout" custom={direction} initial={false}>
                <motion.div
                  key={`info-${active.id}`}
                  custom={direction}
                  variants={{
                    enter: (dir: 1 | -1) =>
                      prefersReducedMotion
                        ? { opacity: 0 }
                        : {
                            opacity: 0,
                            x: dir * 24,
                            y: 6,
                            filter: 'blur(4px)',
                          },
                    center: {
                      opacity: 1,
                      x: 0,
                      y: 0,
                      filter: 'blur(0px)',
                    },
                    exit: (dir: 1 | -1) =>
                      prefersReducedMotion
                        ? { opacity: 0 }
                        : {
                            opacity: 0,
                            x: -dir * 18,
                            y: -4,
                            filter: 'blur(4px)',
                          },
                  }}
                  initial="enter"
                  animate="center"
                  exit="exit"
                  transition={{
                    duration: prefersReducedMotion ? 0.15 : 0.44,
                    ease: FLUID_EASE,
                  }}
                  className="space-y-3 will-change-transform"
                >
                  {/* Metadatos limpios sin cápsulas */}
                  <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1 text-xs sm:text-sm font-medium text-zinc-200 tabular-nums">
                    <span className="inline-flex items-center gap-1 font-mono font-bold text-amber-400">
                      <Star className="h-4 w-4 fill-amber-400 text-amber-400" />
                      {active.malScore.toFixed(1)}
                    </span>
                    <span aria-hidden="true" className="text-zinc-500">·</span>
                    {countdown ? (
                      <span className="font-semibold text-emerald-400">
                        En Emisión · Ep. {active.nextAiringEpisode?.episode} en {countdown.compact}
                      </span>
                    ) : active.isCurated ? (
                      <span className="font-semibold text-[#C084FC]">
                        En Emisión · {active.mangaBridge.volumeLabel} ({active.mangaBridge.chapterLabel})
                      </span>
                    ) : (
                      <span className="font-semibold text-emerald-400">En Emisión</span>
                    )}
                    {activeGenresEs.length > 0 && (
                      <>
                        <span aria-hidden="true" className="text-zinc-500 hidden sm:inline">·</span>
                        <span className="hidden sm:inline text-zinc-300">
                          {activeGenresEs.join(' / ')}
                        </span>
                      </>
                    )}
                  </div>

                  <h1 className="font-display text-3xl sm:text-4xl lg:text-5xl font-extrabold tracking-tight text-white [text-wrap:balance] line-clamp-2 drop-shadow-sm">
                    {active.title}
                  </h1>

                  <p className="max-w-lg text-sm sm:text-base leading-relaxed text-zinc-200/95 line-clamp-3">
                    {synopsis}
                  </p>

                  <div className="flex flex-wrap items-center gap-2.5 pt-2">
                    <button
                      type="button"
                      onClick={() => onOpenDetail(active)}
                      className="inline-flex min-h-[44px] items-center gap-2 rounded-xl bg-[#7C3AED] px-5 text-xs sm:text-sm font-semibold text-white shadow-lg shadow-[#7C3AED]/30 transition-colors hover:bg-[#9333EA] whitespace-nowrap"
                    >
                      <BookOpen className="h-4 w-4 shrink-0" />
                      <span>Explorar Guía y Tomos</span>
                    </button>

                    <button
                      type="button"
                      onClick={() => onToggleWatchlist(active)}
                      className={`inline-flex min-h-[44px] items-center gap-1.5 rounded-xl border px-4 text-xs sm:text-sm font-semibold backdrop-blur-md transition-colors whitespace-nowrap ${
                        activeSaved
                          ? 'border-[#9333EA] bg-[#9333EA]/25 text-white'
                          : 'border-white/20 bg-black/45 text-zinc-100 hover:border-[#9333EA]/80 hover:bg-black/65'
                      }`}
                    >
                      {activeSaved ? (
                        <Check className="h-4 w-4 text-[#C084FC]" />
                      ) : (
                        <Bookmark className="h-4 w-4" />
                      )}
                      <span>{activeSaved ? 'En Mi Lista' : 'Mi Lista'}</span>
                    </button>

                    <button
                      type="button"
                      onClick={onOpenCalendar}
                      className="hidden sm:inline-flex min-h-[44px] items-center gap-1.5 rounded-xl border border-white/15 bg-black/35 px-4 text-xs sm:text-sm font-medium text-zinc-200 backdrop-blur-md transition-colors hover:border-white/35 hover:text-white whitespace-nowrap"
                    >
                      <Calendar className="h-4 w-4 text-[#C084FC]" />
                      <span>Calendario</span>
                    </button>
                  </div>
                </motion.div>
              </AnimatePresence>
            </div>

            {/* Indicadores fijos y fluidos fuera de AnimatePresence para evitar parpadeos */}
            <div
              className="flex items-center gap-2 pt-4"
              role="tablist"
              aria-label="Seleccionar anime en emisión destacado"
            >
              {slides.map((slide, idx) => {
                const isSelected = idx === safeIndex;
                return (
                  <button
                    key={slide.id}
                    type="button"
                    role="tab"
                    aria-selected={isSelected}
                    aria-label={`Ver ${slide.title}`}
                    onClick={() => changeSlide(idx)}
                    className={`relative h-1.5 overflow-hidden rounded-full transition-all duration-300 ease-out ${
                      isSelected
                        ? 'w-11 sm:w-12 bg-white/25'
                        : 'w-6 sm:w-7 bg-white/20 hover:bg-white/40'
                    }`}
                  >
                    {isSelected && (
                      <span
                        key={`prog-${active.id}`}
                        style={{
                          animationPlayState: isPaused ? 'paused' : 'running',
                        }}
                        className="animate-hero-progress absolute inset-0 rounded-full bg-[#9333EA]"
                      />
                    )}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Esquina Inferior Derecha: Abanico 3D compacto con resorte orgánico */}
          <div className="relative ml-auto w-full max-w-[330px] sm:max-w-[370px] lg:w-[345px] xl:w-[385px] shrink-0 self-end">
            <div className="mb-1.5 flex items-center justify-between px-1">
              <span className="text-[11px] font-semibold tracking-wide text-zinc-300 tabular-nums">
                En emisión · {safeIndex + 1} / {slides.length}
              </span>
              <div className="flex items-center gap-1">
                <button
                  type="button"
                  onClick={goPrev}
                  aria-label="Portada anterior"
                  className="inline-flex h-7 w-7 items-center justify-center rounded-full border border-white/15 bg-black/55 text-zinc-200 backdrop-blur-md transition-colors hover:border-[#9333EA] hover:bg-[#7C3AED] hover:text-white"
                >
                  <ChevronLeft className="h-3.5 w-3.5" />
                </button>
                <button
                  type="button"
                  onClick={goNext}
                  aria-label="Siguiente portada"
                  className="inline-flex h-7 w-7 items-center justify-center rounded-full border border-white/15 bg-black/55 text-zinc-200 backdrop-blur-md transition-colors hover:border-[#9333EA] hover:bg-[#7C3AED] hover:text-white"
                >
                  <ChevronRight className="h-3.5 w-3.5" />
                </button>
              </div>
            </div>

            <div
              role="region"
              aria-roledescription="abanico 3D de portadas en la esquina"
              onPointerDown={handlePointerDown}
              onPointerUp={handlePointerUp}
              onPointerCancel={() => {
                pointerStartXRef.current = null;
              }}
              style={{ perspective: '1100px' }}
              className="relative flex h-[175px] sm:h-[195px] lg:h-[200px] xl:h-[220px] w-full touch-pan-y select-none items-center justify-center"
            >
              <div
                style={{ transformStyle: 'preserve-3d' }}
                className="relative flex h-full w-full items-center justify-center"
              >
                {slides.map((slide, idx) => {
                  const offset = getCircularOffset(idx, safeIndex, slides.length);
                  const absOffset = Math.abs(offset);
                  const isVisible = absOffset <= maxVisibleOffset;
                  const isCenter = offset === 0;

                  let translateX = 0;
                  let translateY = -3;
                  let translateZ = 24;
                  let rotateY = 0;
                  let scale = 1;
                  let opacity = 1;
                  let zIndex = 30;

                  if (absOffset === 1) {
                    translateX = offset * stepOneX;
                    translateY = 4;
                    translateZ = -20;
                    rotateY = offset < 0 ? 22 : -22;
                    scale = 0.83;
                    opacity = 0.88;
                    zIndex = 20;
                  } else if (absOffset === 2) {
                    translateX = (offset > 0 ? 1 : -1) * stepTwoX;
                    translateY = 10;
                    translateZ = -60;
                    rotateY = offset < 0 ? 34 : -34;
                    scale = 0.66;
                    opacity = 0.52;
                    zIndex = 10;
                  } else if (absOffset > 2) {
                    translateX = (offset > 0 ? 1 : -1) * (stepTwoX + 44);
                    translateY = 14;
                    translateZ = -90;
                    rotateY = offset < 0 ? 40 : -40;
                    scale = 0.54;
                    opacity = 0;
                    zIndex = 0;
                  }

                  const slideSaved = isInWatchlist(slide);

                  return (
                    <motion.div
                      key={`fan-right-${slide.id}`}
                      initial={false}
                      animate={{
                        x: translateX,
                        y: translateY,
                        z: translateZ,
                        scale,
                        rotateY,
                        opacity: isVisible ? opacity : 0,
                      }}
                      transition={
                        prefersReducedMotion
                          ? { duration: 0.15 }
                          : {
                              type: 'spring',
                              stiffness: 195,
                              damping: 25,
                              mass: 0.85,
                              opacity: { duration: 0.36, ease: FLUID_EASE },
                            }
                      }
                      style={{
                        zIndex,
                        pointerEvents: isVisible ? 'auto' : 'none',
                      }}
                      className="absolute w-[98px] sm:w-[110px] lg:w-[112px] xl:w-[124px] aspect-[2/3] will-change-transform"
                    >
                      <div
                        className={`group relative h-full w-full overflow-hidden rounded-xl bg-[#141519] transition-all duration-300 ${
                          isCenter
                            ? 'ring-2 ring-[#9333EA] shadow-[0_18px_44px_-8px_rgba(147,51,234,0.68)]'
                            : 'border border-white/15 shadow-xl hover:border-[#9333EA]/65'
                        }`}
                      >
                        <button
                          type="button"
                          onClick={() => {
                            if (didSwipeRef.current) return;
                            if (isCenter) {
                              onOpenDetail(slide);
                            } else {
                              changeSlide(idx);
                            }
                          }}
                          aria-label={
                            isCenter
                              ? `Abrir guía completa de ${slide.title}`
                              : `Centrar ${slide.title}`
                          }
                          className="block h-full w-full text-left focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white"
                        >
                          <CoverImage
                            src={slide.coverUrl}
                            alt={slide.title}
                            title={slide.title}
                            eager
                            className="h-full w-full transition-transform duration-500 ease-out group-hover:scale-[1.04]"
                          />

                          <div
                            aria-hidden="true"
                            className={`pointer-events-none absolute inset-0 transition-opacity duration-300 ${
                              isCenter
                                ? 'bg-gradient-to-t from-black/80 via-transparent to-transparent opacity-65'
                                : 'bg-black/30 group-hover:bg-black/10'
                            }`}
                          />
                        </button>

                        {isCenter && (
                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              onToggleWatchlist(slide);
                            }}
                            aria-label={
                              slideSaved
                                ? `Quitar ${slide.title} de Mi Lista`
                                : `Agregar ${slide.title} a Mi Lista`
                            }
                            title={slideSaved ? 'En Mi Lista' : 'Agregar a Mi Lista'}
                            className={`absolute left-0 top-0 z-20 flex h-7 w-7 items-center justify-center rounded-br-lg border-b border-r transition-colors ${
                              slideSaved
                                ? 'border-[#9333EA] bg-[#7C3AED] text-white'
                                : 'border-white/15 bg-[#08080A]/85 text-zinc-200 hover:border-[#9333EA] hover:bg-[#7C3AED] hover:text-white'
                            }`}
                          >
                            {slideSaved ? (
                              <Check className="h-3.5 w-3.5" />
                            ) : (
                              <Bookmark className="h-3.5 w-3.5" />
                            )}
                          </button>
                        )}

                        <div className="pointer-events-none absolute bottom-1.5 right-1.5 z-10 inline-flex items-center gap-0.5 rounded bg-[#08080A]/88 px-1.5 py-0.5 font-mono text-[10px] font-bold text-amber-400 backdrop-blur-sm tabular-nums">
                          <Star className="h-2.5 w-2.5 fill-amber-400 text-amber-400" />
                          {slide.malScore.toFixed(1)}
                        </div>

                        {!isCenter && (
                          <div className="pointer-events-none absolute inset-x-0 bottom-0 z-10 bg-gradient-to-t from-black/90 via-black/45 to-transparent p-2 pt-5 opacity-0 transition-opacity duration-200 group-hover:opacity-100">
                            <p className="font-display text-[10px] font-bold text-white line-clamp-2">
                              {slide.title}
                            </p>
                          </div>
                        )}
                      </div>
                    </motion.div>
                  );
                })}
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
