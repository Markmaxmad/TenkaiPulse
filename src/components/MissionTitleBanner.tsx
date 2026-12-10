import { useEffect, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';

const ROTATING_CAPABILITIES = [
  'Horarios reales en vivo',
  'Capítulos 0% relleno',
  'Tomo exacto del manga',
];

const ROTATION_INTERVAL_MS = 4800;

export function MissionTitleBanner() {
  const [activeIndex, setActiveIndex] = useState(0);
  const [prefersReducedMotion, setPrefersReducedMotion] = useState(false);

  useEffect(() => {
    if (typeof window === 'undefined' || !window.matchMedia) return;
    const media = window.matchMedia('(prefers-reduced-motion: reduce)');
    const updatePreference = () => setPrefersReducedMotion(media.matches);
    updatePreference();
    media.addEventListener?.('change', updatePreference);
    return () => media.removeEventListener?.('change', updatePreference);
  }, []);

  useEffect(() => {
    if (prefersReducedMotion) return;
    const timer = window.setInterval(() => {
      setActiveIndex((prev) => (prev + 1) % ROTATING_CAPABILITIES.length);
    }, ROTATION_INTERVAL_MS);
    return () => window.clearInterval(timer);
  }, [prefersReducedMotion]);

  const currentPhrase = ROTATING_CAPABILITIES[activeIndex];

  return (
    <div className="mb-6 sm:mb-8 text-center">
      <div
        aria-live="polite"
        className="relative flex min-h-[44px] sm:min-h-[52px] lg:min-h-[58px] w-full items-center justify-center overflow-hidden px-2"
      >
        <AnimatePresence mode="wait" initial={false}>
          <motion.h2
            key={currentPhrase}
            initial={
              prefersReducedMotion
                ? { opacity: 0 }
                : { opacity: 0, y: 18, filter: 'blur(4px)' }
            }
            animate={
              prefersReducedMotion
                ? { opacity: 1 }
                : { opacity: 1, y: 0, filter: 'blur(0px)' }
            }
            exit={
              prefersReducedMotion
                ? { opacity: 0 }
                : { opacity: 0, y: -18, filter: 'blur(4px)' }
            }
            transition={{ duration: 0.42, ease: [0.16, 1, 0.3, 1] }}
            className="font-display text-2xl sm:text-4xl lg:text-[42px] font-extrabold tracking-tight text-white drop-shadow-[0_0_18px_rgba(168,85,247,0.4)]"
          >
            <span className="bg-gradient-to-r from-white via-[#E9D5FF] to-[#C084FC] bg-clip-text text-transparent">
              {currentPhrase}
            </span>
          </motion.h2>
        </AnimatePresence>
      </div>

      <div
        aria-hidden="true"
        className="mx-auto mt-3 h-px w-48 sm:w-80 bg-gradient-to-r from-transparent via-[#9333EA]/80 to-transparent"
      />
    </div>
  );
}
