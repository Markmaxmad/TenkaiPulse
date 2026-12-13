import { Bookmark, PencilLine, Sparkles, Star } from 'lucide-react';
import { motion, useReducedMotion } from 'motion/react';

interface LoginBenefitsBlockProps {
  variant?: 'section' | 'modal';
  onOpenAuth?: (mode: 'login' | 'register') => void;
}

const BENEFITS = [
  {
    icon: Sparkles,
    title: 'Recomendaciones personalizadas',
    subtitle: 'Títulos adaptados a tus gustos y géneros favoritos.',
  },
  {
    icon: Bookmark,
    title: 'Tu lista de seguimiento',
    subtitle: 'Controla tus futuras visualizaciones y no te pierdas ningún estreno.',
  },
  {
    icon: Star,
    title: 'Tus valoraciones y reseñas',
    subtitle: 'Califica cada anime, participa en encuestas y recuerda lo que ves.',
  },
  {
    icon: PencilLine,
    title: 'Contribuye a Tenkai Radar',
    subtitle: 'Aporta datos de tomos y guías sin relleno para toda la comunidad.',
  },
];

export function LoginBenefitsBlock({
  variant = 'section',
  onOpenAuth,
}: LoginBenefitsBlockProps) {
  const shouldReduceMotion = useReducedMotion();

  if (variant === 'modal') {
    return (
      <div className="space-y-6">
        <motion.div
          initial={shouldReduceMotion ? false : { opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.4, ease: [0.16, 1, 0.3, 1] }}
          className="space-y-2"
        >
          <p className="text-xs font-semibold tracking-wide text-[#C084FC]">
            Ecosistema Tenkai Radar
          </p>
          <h2 className="font-display text-2xl sm:text-3xl font-extrabold tracking-tight text-white [text-wrap:balance]">
            Es mucho mejor cuando inicias sesión
          </h2>
          <p className="text-xs sm:text-sm text-zinc-400 leading-relaxed">
            Sincroniza tu radar semanal, vota con la comunidad y sigue cada anime hasta su tomo exacto en el manga.
          </p>
        </motion.div>

        <ul className="divide-y divide-white/[0.07]">
          {BENEFITS.map((item, idx) => {
            const Icon = item.icon;
            return (
              <motion.li
                key={item.title}
                initial={shouldReduceMotion ? false : { opacity: 0, x: 16, y: 6 }}
                animate={{ opacity: 1, x: 0, y: 0 }}
                transition={{
                  duration: 0.44,
                  delay: 0.1 + idx * 0.1,
                  ease: [0.16, 1, 0.3, 1],
                }}
                className="flex items-start gap-4 py-4 first:pt-1 last:pb-1"
              >
                <motion.span
                  initial={shouldReduceMotion ? false : { scale: 0.82, opacity: 0 }}
                  animate={{ scale: 1, opacity: 1 }}
                  transition={{
                    duration: 0.38,
                    delay: 0.14 + idx * 0.1,
                    ease: [0.16, 1, 0.3, 1],
                  }}
                  className="mt-0.5 flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#7C3AED]/15 text-[#C084FC]"
                >
                  <Icon className="h-5 w-5" />
                </motion.span>
                <div className="min-w-0">
                  <h3 className="font-display text-sm sm:text-base font-bold text-white">
                    {item.title}
                  </h3>
                  <p className="mt-0.5 text-xs sm:text-sm text-zinc-400 leading-relaxed">
                    {item.subtitle}
                  </p>
                </div>
              </motion.li>
            );
          })}
        </ul>
      </div>
    );
  }

  return (
    <section
      aria-labelledby="login-benefits-heading"
      className="mx-auto max-w-[1440px] px-4 sm:px-6 lg:px-10"
    >
      <div className="relative overflow-hidden border-t border-white/[0.08] pt-10 pb-4">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -top-24 left-1/2 h-56 w-[640px] -translate-x-1/2 rounded-full bg-[#7C3AED]/10 blur-3xl"
        />

        <motion.div
          initial={shouldReduceMotion ? false : { opacity: 0, y: 14 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, amount: 0.2 }}
          transition={{ duration: 0.45, ease: [0.16, 1, 0.3, 1] }}
          className="relative flex flex-col gap-5 lg:flex-row lg:items-end lg:justify-between"
        >
          <div className="max-w-2xl space-y-1.5">
            <p className="text-xs font-semibold tracking-wide text-[#C084FC]">
              Tu cuenta gratuita en Tenkai Radar
            </p>
            <h2
              id="login-benefits-heading"
              className="font-display text-2xl sm:text-3xl font-extrabold tracking-tight text-white [text-wrap:balance]"
            >
              Es mucho mejor cuando inicias sesión
            </h2>
          </div>

          {onOpenAuth && (
            <div className="flex flex-wrap items-center gap-3">
              <button
                type="button"
                onClick={() => onOpenAuth('login')}
                className="inline-flex min-h-[44px] items-center justify-center rounded-xl bg-[#7C3AED] px-5 text-xs sm:text-sm font-semibold text-white shadow-lg shadow-[#7C3AED]/20 transition-colors hover:bg-[#9333EA]"
              >
                Iniciar sesión
              </button>
              <button
                type="button"
                onClick={() => onOpenAuth('register')}
                className="inline-flex min-h-[44px] items-center justify-center rounded-xl border border-white/[0.1] bg-white/[0.03] px-5 text-xs sm:text-sm font-semibold text-zinc-200 transition-colors hover:border-[#9333EA]/70 hover:bg-white/[0.06] hover:text-white"
              >
                Crear cuenta gratis
              </button>
            </div>
          )}
        </motion.div>

        <div className="relative mt-8 grid grid-cols-1 gap-7 sm:grid-cols-2 lg:grid-cols-4">
          {BENEFITS.map((item, idx) => {
            const Icon = item.icon;
            return (
              <motion.div
                key={item.title}
                initial={shouldReduceMotion ? false : { opacity: 0, y: 18 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true, amount: 0.15 }}
                transition={{
                  duration: 0.44,
                  delay: idx * 0.09,
                  ease: [0.16, 1, 0.3, 1],
                }}
                className="flex flex-col gap-3 border-t border-white/[0.07] pt-5"
              >
                <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#7C3AED]/15 text-[#C084FC]">
                  <Icon className="h-5 w-5" />
                </span>
                <div>
                  <h3 className="font-display text-sm sm:text-base font-bold text-white">
                    {item.title}
                  </h3>
                  <p className="mt-1 text-xs sm:text-sm leading-relaxed text-zinc-400">
                    {item.subtitle}
                  </p>
                </div>
              </motion.div>
            );
          })}
        </div>
      </div>
    </section>
  );
}
