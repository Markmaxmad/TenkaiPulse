import { Bookmark, PencilLine, Sparkles, Star } from 'lucide-react';

interface LoginBenefitsBlockProps {
  variant?: 'section' | 'modal';
  onOpenAuth?: (mode: 'login' | 'register') => void;
}

const BENEFITS = [
  {
    icon: Sparkles,
    title: 'Recomendaciones personalizadas',
    subtitle: 'Títulos adaptados a tus gustos.',
  },
  {
    icon: Bookmark,
    title: 'Tu lista de seguimiento',
    subtitle: 'Controla tus futuras visualizaciones y recibe recordatorios.',
  },
  {
    icon: Star,
    title: 'Tus valoraciones',
    subtitle: 'Valora y recuerda lo que ves.',
  },
  {
    icon: PencilLine,
    title: 'Contribuye a Tenkai Radar',
    subtitle: 'Añade datos que ayuden a millones de fans.',
  },
];

export function LoginBenefitsBlock({
  variant = 'section',
  onOpenAuth,
}: LoginBenefitsBlockProps) {
  if (variant === 'modal') {
    return (
      <div className="space-y-4">
        <div>
          <h2 className="font-display text-xl sm:text-2xl font-extrabold tracking-tight text-white [text-wrap:balance]">
            Es mucho mejor cuando inicias sesión
          </h2>
        </div>

        <div className="space-y-2.5">
          {BENEFITS.map((item) => {
            const Icon = item.icon;
            return (
              <div
                key={item.title}
                className="flex items-start gap-3 rounded-xl border border-[#27272A] bg-[#141519] p-3.5"
              >
                <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-[#9333EA]/15 text-[#9333EA]">
                  <Icon className="h-4 w-4" />
                </span>
                <div className="min-w-0">
                  <h3 className="font-display text-sm font-bold text-white">
                    {item.title}
                  </h3>
                  <p className="mt-0.5 text-xs text-zinc-400 leading-relaxed">
                    {item.subtitle}
                  </p>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    );
  }

  return (
    <section
      aria-labelledby="login-benefits-heading"
      className="mx-auto max-w-[1440px] px-4 sm:px-6 lg:px-10"
    >
      <div className="rounded-2xl border border-[#27272A] bg-[#141519] p-6 sm:p-8 lg:p-10">
        <div className="flex flex-col gap-5 lg:flex-row lg:items-end lg:justify-between">
          <div className="max-w-2xl">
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
                className="inline-flex min-h-[44px] items-center justify-center rounded-lg bg-[#7C3AED] px-5 text-xs sm:text-sm font-semibold text-white transition-colors hover:bg-[#9333EA]"
              >
                Iniciar sesión
              </button>
              <button
                type="button"
                onClick={() => onOpenAuth('register')}
                className="inline-flex min-h-[44px] items-center justify-center rounded-lg border border-[#27272A] bg-[#08080A] px-5 text-xs sm:text-sm font-semibold text-zinc-200 transition-colors hover:border-[#9333EA] hover:text-white"
              >
                Crear cuenta gratis
              </button>
            </div>
          )}
        </div>

        <div className="mt-7 grid grid-cols-1 gap-3.5 sm:grid-cols-2 lg:grid-cols-4">
          {BENEFITS.map((item) => {
            const Icon = item.icon;
            return (
              <div
                key={item.title}
                className="flex flex-col gap-3 rounded-xl border border-[#27272A] bg-[#08080A]/80 p-5"
              >
                <span className="flex h-10 w-10 items-center justify-center rounded-lg bg-[#9333EA]/15 text-[#9333EA]">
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
              </div>
            );
          })}
        </div>
      </div>
    </section>
  );
}
