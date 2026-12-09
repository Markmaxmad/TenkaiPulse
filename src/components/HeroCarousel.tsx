import { useEffect, useRef, useState } from 'react';
import { BookOpen, ChevronLeft, ChevronRight, Volume2, VolumeX } from 'lucide-react';
import { AnimatePresence, motion } from 'motion/react';
import { AnimeSeries } from '../types/series';
import { getCountdownFromAiringAt } from '../utils/countdown';

interface HeroCarouselProps {
  slides: AnimeSeries[];
  nowMs: number;
  spoilerFreeMode: boolean;
  onOpenDetail: (series: AnimeSeries) => void;
}

const SLIDE_DURATION_MS = 10000;

interface YTPlayerInstance {
  mute: () => void;
  unMute: () => void;
  playVideo: () => void;
  seekTo: (seconds: number, allowSeekAhead?: boolean) => void;
  getPlayerState?: () => number;
  getIframe?: () => HTMLIFrameElement | null;
  destroy: () => void;
}

interface YTNamespace {
  Player: new (
    el: HTMLElement,
    options: {
      videoId: string;
      playerVars?: Record<string, string | number>;
      events?: {
        onReady?: (e: { target: YTPlayerInstance }) => void;
        onStateChange?: (e: { data: number; target: YTPlayerInstance }) => void;
        onError?: () => void;
      };
    }
  ) => YTPlayerInstance;
}

declare global {
  interface Window {
    YT?: YTNamespace;
    onYouTubeIframeAPIReady?: () => void;
  }
}

let ytApiPromise: Promise<YTNamespace> | null = null;

function loadYouTubeIframeApi(): Promise<YTNamespace> {
  if (typeof window === 'undefined') {
    return Promise.reject(new Error('No window'));
  }
  if (window.YT && window.YT.Player) {
    return Promise.resolve(window.YT);
  }
  if (ytApiPromise) return ytApiPromise;

  ytApiPromise = new Promise((resolve) => {
    const prevReady = window.onYouTubeIframeAPIReady;
    window.onYouTubeIframeAPIReady = () => {
      if (prevReady) prevReady();
      if (window.YT) resolve(window.YT);
    };

    const existingScript = document.querySelector(
      'script[src="https://www.youtube.com/iframe_api"]'
    );
    if (!existingScript) {
      const script = document.createElement('script');
      script.src = 'https://www.youtube.com/iframe_api';
      script.async = true;
      document.head.appendChild(script);
    }
  });

  return ytApiPromise;
}

export function HeroCarousel({
  slides,
  nowMs,
  spoilerFreeMode,
  onOpenDetail,
}: HeroCarouselProps) {
  const [activeIndex, setActiveIndex] = useState(0);
  const [isMuted, setIsMuted] = useState(true);
  const [isVideoVisible, setIsVideoVisible] = useState(false);

  const playerHostRef = useRef<HTMLDivElement>(null);
  const playerRef = useRef<YTPlayerInstance | null>(null);
  const revealTimeoutRef = useRef<number | null>(null);
  const isMutedRef = useRef(isMuted);
  isMutedRef.current = isMuted;

  const clearRevealTimeout = () => {
    if (revealTimeoutRef.current !== null) {
      window.clearTimeout(revealTimeoutRef.current);
      revealTimeoutRef.current = null;
    }
  };

  useEffect(() => {
    if (slides.length <= 1) return;
    const timer = window.setInterval(() => {
      clearRevealTimeout();
      setIsVideoVisible(false);
      setActiveIndex((prev) => (prev + 1) % slides.length);
    }, SLIDE_DURATION_MS);
    return () => window.clearInterval(timer);
  }, [slides.length, activeIndex]);

  const active = slides[activeIndex % Math.max(1, slides.length)];
  const ytId = active?.trailerYoutubeId;
  const startSec = active?.trailerStartSec ?? 15;

  useEffect(() => {
    clearRevealTimeout();
    setIsVideoVisible(false);

    if (!ytId || !playerHostRef.current) return;

    let cancelled = false;
    const hostEl = playerHostRef.current;
    hostEl.innerHTML = '';
    const mountNode = document.createElement('div');
    mountNode.className = 'h-full w-full';
    hostEl.appendChild(mountNode);

    loadYouTubeIframeApi()
      .then((YT) => {
        if (cancelled || !hostEl.isConnected) return;

        const player = new YT.Player(mountNode, {
          videoId: ytId,
          playerVars: {
            autoplay: 1,
            mute: 1,
            controls: 0,
            disablekb: 1,
            fs: 0,
            iv_load_policy: 3,
            modestbranding: 1,
            playsinline: 1,
            rel: 0,
            showinfo: 0,
            start: startSec,
            origin: window.location.origin,
          },
          events: {
            onReady: (e) => {
              if (cancelled) return;
              const iframe = e.target.getIframe?.();
              if (iframe) {
                iframe.setAttribute('allow', 'autoplay; encrypted-media');
              }
              if (isMutedRef.current) {
                e.target.mute();
              } else {
                e.target.unMute();
              }
              if (e.target.getPlayerState?.() !== 1) {
                e.target.playVideo();
              }
            },
            onStateChange: (e) => {
              if (cancelled) return;
              clearRevealTimeout();

              if (e.data === 1) {
                revealTimeoutRef.current = window.setTimeout(() => {
                  if (!cancelled && e.target.getPlayerState?.() === 1) {
                    setIsVideoVisible(true);
                  }
                }, 650);
              } else if (e.data === 0) {
                setIsVideoVisible(false);
                e.target.seekTo(startSec, true);
                e.target.playVideo();
              } else {
                setIsVideoVisible(false);
              }
            },
            onError: () => {
              if (!cancelled) {
                clearRevealTimeout();
                setIsVideoVisible(false);
              }
            },
          },
        });

        playerRef.current = player;
      })
      .catch(() => {
        if (!cancelled) {
          clearRevealTimeout();
          setIsVideoVisible(false);
        }
      });

    return () => {
      cancelled = true;
      clearRevealTimeout();
      setIsVideoVisible(false);
      try {
        playerRef.current?.destroy();
      } catch {
        // Ignore
      }
      playerRef.current = null;
    };
  }, [ytId, startSec]);

  const toggleMute = () => {
    const nextMuted = !isMuted;
    setIsMuted(nextMuted);
    try {
      if (nextMuted) {
        playerRef.current?.mute();
      } else {
        playerRef.current?.unMute();
      }
    } catch {
      // Ignore
    }
  };

  if (slides.length === 0 || !active) return null;

  const isReleasing = active.status === 'RELEASING';
  const countdown =
    isReleasing && active.nextAiringEpisode?.airingAt
      ? getCountdownFromAiringAt(active.nextAiringEpisode.airingAt, nowMs)
      : null;

  const bgImage = active.backdropUrl || active.coverUrl;
  const synopsis =
    spoilerFreeMode || !active.shortSynopsisSpoiler
      ? active.shortSynopsisSafe
      : active.shortSynopsisSpoiler;

  const changeSlide = (targetIndex: number) => {
    clearRevealTimeout();
    setIsVideoVisible(false);
    setActiveIndex(targetIndex);
  };

  const goPrev = () => changeSlide((activeIndex - 1 + slides.length) % slides.length);
  const goNext = () => changeSlide((activeIndex + 1) % slides.length);

  return (
    <section
      aria-label="Estrenos en vivo destacados"
      className="relative mt-[60px] h-[55vh] min-h-[420px] md:h-[72vh] md:max-h-[780px] w-full overflow-hidden bg-[#08080A]"
    >
      {/* Fondo estático de alta resolución */}
      <AnimatePresence mode="sync">
        <motion.div
          key={`bg-${active.id}`}
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.6 }}
          className="absolute inset-0 z-0 overflow-hidden"
        >
          {bgImage ? (
            <img
              src={bgImage}
              alt={active.title}
              referrerPolicy="no-referrer"
              className="h-full w-full object-cover object-center brightness-[0.68]"
            />
          ) : (
            <div className="h-full w-full bg-gradient-to-br from-[#121216] via-[#08080A] to-[#1f1135]" />
          )}
        </motion.div>
      </AnimatePresence>

      {/* Video YouTube en vivo */}
      {ytId && (
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 z-[1] overflow-hidden"
        >
          <div
            className={`absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 w-[max(100%,177.78vh)] h-[max(100%,56.25vw)] scale-[1.12] ${
              isVideoVisible
                ? 'opacity-90 transition-opacity duration-500'
                : 'opacity-0 transition-none'
            }`}
          >
            <div ref={playerHostRef} className="h-full w-full" />
          </div>
        </div>
      )}

      {/* Degradados oscuros en bordes */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 z-10 bg-gradient-to-r from-[#08080A] via-[#08080A]/65 to-transparent"
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 z-10 bg-gradient-to-t from-[#08080A] via-[#08080A]/30 to-black/35"
      />

      {/* Flechas laterales (escritorio/tablet) */}
      <button
        type="button"
        onClick={goPrev}
        aria-label="Slide anterior"
        className="hidden md:inline-flex absolute left-4 top-1/2 z-30 -translate-y-1/2 h-11 w-11 items-center justify-center rounded-full bg-black/45 text-white/80 backdrop-blur-sm transition-colors hover:bg-black/75 hover:text-white"
      >
        <ChevronLeft className="h-6 w-6" />
      </button>

      <button
        type="button"
        onClick={goNext}
        aria-label="Siguiente slide"
        className="hidden md:inline-flex absolute right-4 top-1/2 z-30 -translate-y-1/2 h-11 w-11 items-center justify-center rounded-full bg-black/45 text-white/80 backdrop-blur-sm transition-colors hover:bg-black/75 hover:text-white"
      >
        <ChevronRight className="h-6 w-6" />
      </button>

      {/* Contenido animado del slide */}
      <div className="relative z-20 mx-auto flex h-full max-w-[1440px] flex-col justify-end px-4 pb-8 sm:px-8 sm:pb-12 md:px-16 lg:px-20">
        <AnimatePresence mode="wait">
          <motion.div
            key={active.id}
            initial={{ opacity: 0, y: 18 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -10 }}
            transition={{ duration: 0.45, ease: [0.16, 1, 0.3, 1] }}
            className="max-w-2xl"
          >
            <div className="mb-3 inline-flex items-center gap-2 rounded-md bg-[#121216]/85 px-3 py-1.5 text-xs font-semibold backdrop-blur-md">
              {countdown ? (
                <span className="text-emerald-400 tabular-nums">
                  🔥 EN EMISIÓN • Ep. {active.nextAiringEpisode?.episode} en {countdown.compact} ({countdown.localTimeLabel})
                </span>
              ) : active.status === 'NOT_YET_RELEASED' ? (
                <span className="text-amber-300">✨ PRÓXIMO ESTRENO DE TEMPORADA</span>
              ) : active.isCurated ? (
                <span className="text-[#C084FC] tabular-nums">
                  📖 FINALIZADO • CONTINÚA EN {active.mangaBridge.volumeLabel.toUpperCase()}
                </span>
              ) : (
                <span className="text-zinc-300">FINALIZADO</span>
              )}
            </div>

            <h1 className="font-display text-2xl sm:text-4xl lg:text-5xl font-extrabold tracking-tight text-white [text-wrap:balance]">
              {active.title}
            </h1>

            <p className="mt-2 max-w-xl text-xs sm:text-sm leading-relaxed text-zinc-200 line-clamp-2">
              {synopsis}
            </p>

            <div className="mt-4 sm:mt-5 flex flex-wrap items-center gap-3">
              <button
                type="button"
                onClick={() => onOpenDetail(active)}
                className="inline-flex min-h-[44px] items-center gap-2 rounded-lg bg-[#7C3AED] px-5 text-xs sm:text-sm font-semibold text-white transition-colors hover:bg-[#9333EA] whitespace-nowrap"
              >
                <BookOpen className="h-4 w-4 shrink-0" />
                <span>Explorar Guía y Tomos</span>
              </button>
            </div>
          </motion.div>
        </AnimatePresence>

        <div className="mt-7 flex items-center justify-between gap-4">
          <div className="flex items-center gap-2" role="tablist" aria-label="Diapositivas destacadas">
            {slides.map((slide, idx) => {
              const isSelected = idx === activeIndex;
              return (
                <button
                  key={slide.id}
                  type="button"
                  role="tab"
                  aria-selected={isSelected}
                  aria-label={`Ver ${slide.title}`}
                  onClick={() => changeSlide(idx)}
                  className="relative h-1.5 w-8 sm:w-12 overflow-hidden rounded-full bg-white/25 transition-all hover:bg-white/45"
                >
                  {isSelected && (
                    <span
                      key={`prog-${active.id}`}
                      className="animate-hero-progress absolute inset-0 rounded-full bg-[#9333EA]"
                    />
                  )}
                </button>
              );
            })}
          </div>
        </div>
      </div>

      {ytId && (
        <button
          type="button"
          onClick={toggleMute}
          aria-label={isMuted ? 'Activar sonido del tráiler' : 'Silenciar tráiler'}
          title={isMuted ? 'Activar sonido' : 'Silenciar'}
          className="absolute bottom-5 right-4 sm:right-8 z-30 inline-flex h-11 w-11 items-center justify-center rounded-full border border-white/15 bg-[#08080A]/75 text-zinc-200 backdrop-blur-md transition-colors hover:border-white/40 hover:text-white"
        >
          {isMuted ? <VolumeX className="h-4 w-4" /> : <Volume2 className="h-4 w-4 text-[#A855F7]" />}
        </button>
      )}
    </section>
  );
}
