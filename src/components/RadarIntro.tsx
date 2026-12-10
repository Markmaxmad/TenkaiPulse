import { motion } from 'motion/react';
import { CUSTOM_LOGO_URL } from './Header';

interface RadarSignalVisualProps {
  size?: 'lg' | 'sm';
  label?: string;
}

export function RadarSignalVisual({
  size = 'lg',
  label = 'Buscando señal de estrenos...',
}: RadarSignalVisualProps) {
  const isLarge = size === 'lg';

  return (
    <div className="flex flex-col items-center justify-center text-center select-none">
      <div
        className={`relative flex items-center justify-center ${
          isLarge ? 'h-56 w-56 sm:h-64 sm:w-64' : 'h-32 w-32 sm:h-36 sm:w-36'
        }`}
      >
        {/* Ondas expansivas de señal */}
        <span
          aria-hidden="true"
          className="animate-radar-ring pointer-events-none absolute inset-4 rounded-full border border-[#9333EA]/45"
        />
        <span
          aria-hidden="true"
          className="animate-radar-ring-delayed pointer-events-none absolute inset-4 rounded-full border border-[#A855F7]/35"
        />
        <span
          aria-hidden="true"
          className="animate-radar-ring-slow pointer-events-none absolute inset-4 rounded-full border border-[#7C3AED]/25"
        />

        {/* Anillos concéntricos del radar */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-3 rounded-full border border-[#9333EA]/20 bg-[#141519]/45"
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-[22%] rounded-full border border-white/[0.06]"
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-[36%] rounded-full border border-[#9333EA]/25"
        />

        {/* Ejes sutiles del radar */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-x-4 top-1/2 h-px -translate-y-1/2 bg-gradient-to-r from-transparent via-white/[0.08] to-transparent"
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-y-4 left-1/2 w-px -translate-x-1/2 bg-gradient-to-b from-transparent via-white/[0.08] to-transparent"
        />

        {/* Haz giratorio de barrido radar */}
        <div
          aria-hidden="true"
          className="animate-radar-sweep pointer-events-none absolute inset-3 rounded-full"
          style={{
            background:
              'conic-gradient(from 0deg, rgba(168, 85, 247, 0.42) 0deg, rgba(147, 51, 234, 0.14) 48deg, rgba(147, 51, 234, 0) 92deg, transparent 360deg)',
          }}
        />

        {/* Logotipo centrado */}
        <motion.div
          initial={{ scale: 0.9, opacity: 0 }}
          animate={{ scale: [0.96, 1.03, 0.96], opacity: 1 }}
          transition={{
            opacity: { duration: 0.3, ease: [0.16, 1, 0.3, 1] },
            scale: { duration: 2.2, repeat: Infinity, ease: 'easeInOut' },
          }}
          className={`relative z-10 flex items-center justify-center rounded-full border border-[#9333EA]/35 bg-[#08080A]/90 shadow-lg shadow-black/80 ${
            isLarge ? 'h-24 w-24 sm:h-28 sm:w-28 p-4' : 'h-14 w-14 sm:h-16 sm:w-16 p-2.5'
          }`}
        >
          <img
            src={CUSTOM_LOGO_URL}
            alt="Logotipo de Tenkai Radar"
            referrerPolicy="no-referrer"
            className="h-full w-full object-contain"
          />
        </motion.div>
      </div>

      {isLarge ? (
        <div className="mt-5 space-y-1.5">
          <p className="font-display text-2xl sm:text-3xl font-extrabold tracking-tight text-white">
            Tenkai <span className="text-[#9333EA]">Radar</span>
          </p>
          <p className="text-xs sm:text-sm font-medium text-zinc-400">{label}</p>
        </div>
      ) : (
        <p className="mt-3 text-xs sm:text-sm font-medium text-zinc-300">{label}</p>
      )}
    </div>
  );
}

interface RadarIntroStageProps {
  label?: string;
}

export function RadarIntroStage({ label }: RadarIntroStageProps) {
  return (
    <motion.section
      aria-label="Iniciando señal de Tenkai Radar"
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0, scale: 1.03 }}
      transition={{ duration: 0.36, ease: [0.16, 1, 0.3, 1] }}
      className="flex min-h-[calc(100vh-60px)] w-full items-center justify-center bg-[#08080A] px-4 pt-[60px]"
    >
      <RadarSignalVisual size="lg" label={label} />
    </motion.section>
  );
}

export function RadarLoaderInline({ label = 'Buscando señal en el catálogo...' }: { label?: string }) {
  return (
    <div className="flex min-h-[42vh] w-full items-center justify-center py-12 px-4">
      <RadarSignalVisual size="sm" label={label} />
    </div>
  );
}
