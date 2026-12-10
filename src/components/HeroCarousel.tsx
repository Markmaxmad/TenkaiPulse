import { useEffect, useState } from 'react';
import { BookOpen, ChevronLeft, ChevronRight } from 'lucide-react';
import { AnimatePresence, motion } from 'motion/react';
import { AnimeSeries } from '../types/series';
import { looksSpanish, translateTextToSpanish } from '../services/translateEs';
import { getCountdownFromAiringAt } from '../utils/countdown';

interface HeroCarouselProps {
  slides: AnimeSeries[];
  nowMs: number;
  spoilerFreeMode: boolean;
  onOpenDetail: (series: AnimeSeries) => void;
}

const SLIDE_DURATION_MS = 10000;

export function HeroCarousel({
  slides,
  nowMs,
  spoilerFreeMode,
  onOpenDetail,
}: HeroCarouselProps) {
  const [activeIndex, setActiveIndex] = useState(0);
  const [translatedSynopses, setTranslatedSynopses] = useState<Record<string, string>>({});

  useEffect(() => {
    if (slides.length <= 1) return;
    const timer = window.setInterval(() => {
      setActiveIndex((prev) => (prev + 1) % slides.length);
    }, SLIDE_DURATION_MS);
    return () => window.clearInterval(timer);
  }, [slides.length, activeIndex]);

  const active = slides[activeIndex % Math.max(1, slides.length)];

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

  const changeSlide = (targetIndex: number) => {
    setActiveIndex(targetIndex);
  };

  const goPrev = () => changeSlide((activeIndex - 1 + slides.length) % slides.length);
  const goNext = () => changeSlide((activeIndex + 1) % slides.length);

  return (
    <section
      aria-label="Animes destacados"
      className="relative mt-[60px] h-[55vh] min-h-[420px] md:h-[72vh] md:max-h-[780px] w-full overflow-hidden bg-[#08080A]"
    >
      {/* Fondo estático con imagen de alta resolución y paneo sutil */}
      <AnimatePresence mode="sync">
        <motion.div
          key={`bg-${active.id}`}
          initial={{ opacity: 0, scale: 1.04 }}
          animate={{ opacity: 1, scale: 1 }}
          exit={{ opacity: 0 }}
          transition={{
            opacity: { duration: 0.7 },
            scale: { duration: 10, ease: 'easeOut' },
          }}
          className="absolute inset-0 z-0 overflow-hidden"
        >
          {bgImage ? (
            <img
              src={bgImage}
              alt={active.title}
              referrerPolicy="no-referrer"
              className="h-full w-full object-cover object-center brightness-[0.72]"
            />
          ) : (
            <div className="h-full w-full bg-gradient-to-br from-[#121216] via-[#08080A] to-[#1f1135]" />
          )}
        </motion.div>
      </AnimatePresence>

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
        aria-label="Diapositiva anterior"
        className="hidden md:inline-flex absolute left-4 top-1/2 z-30 -translate-y-1/2 h-11 w-11 items-center justify-center rounded-full bg-black/45 text-white/80 backdrop-blur-sm transition-colors hover:bg-black/75 hover:text-white"
      >
        <ChevronLeft className="h-6 w-6" />
      </button>

      <button
        type="button"
        onClick={goNext}
        aria-label="Siguiente diapositiva"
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
              const isSelected = idx === activeIndex % slides.length;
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
    </section>
  );
}
