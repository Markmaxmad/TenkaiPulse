import { BellRing, ChevronRight, X } from 'lucide-react';
import { AnimatePresence, motion } from 'motion/react';
import { AnimeSeries } from '../types/series';
import { formatLocalTimeOnly } from '../utils/countdown';
import { CoverImage } from './CoverImage';

export interface ImminentReleaseAlert {
  key: string;
  kind?: 'imminent' | 'new-episode' | 'sequel';
  customTitle?: string;
  series: AnimeSeries;
  episode: number;
  airingAt: number;
  remainingSec: number;
  isInWatchlist: boolean;
}

interface ReleaseAlertsFloatingProps {
  alerts: ImminentReleaseAlert[];
  onOpenSeries: (series: AnimeSeries) => void;
  onDismissAlert: (key: string) => void;
  onDismissAll: () => void;
}

function formatMinSec(totalSeconds: number): string {
  const clamped = Math.max(0, Math.floor(totalSeconds));
  const mins = Math.floor(clamped / 60);
  const secs = clamped % 60;
  return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
}

export function ReleaseAlertsFloating({
  alerts,
  onOpenSeries,
  onDismissAlert,
  onDismissAll,
}: ReleaseAlertsFloatingProps) {
  if (alerts.length === 0) return null;

  const visibleAlerts = alerts.slice(0, 2);
  const extraCount = alerts.length - visibleAlerts.length;

  return (
    <aside
      aria-label="Alertas de estrenos inminentes"
      aria-live="polite"
      className="pointer-events-none fixed bottom-3 left-3 right-3 z-50 flex flex-col gap-2 sm:bottom-5 sm:left-auto sm:right-5 sm:w-[376px]"
    >
      {alerts.length > 1 && (
        <div className="pointer-events-auto flex items-center justify-between px-1">
          <span className="text-[11px] font-semibold text-zinc-300 drop-shadow">
            {alerts.length} estrenos en menos de 10 min
          </span>
          <button
            type="button"
            onClick={onDismissAll}
            className="rounded-md bg-[#141519]/90 px-2 py-1 text-[11px] font-semibold text-zinc-300 border border-[#27272A] transition-colors hover:border-[#9333EA] hover:text-white"
          >
            Ocultar todas
          </button>
        </div>
      )}

      <AnimatePresence initial={false}>
        {visibleAlerts.map((alert) => {
          const progressRatio = Math.min(
            1,
            Math.max(0.04, (600 - alert.remainingSec) / 600)
          );

          return (
            <motion.div
              key={alert.key}
              layout
              initial={{ opacity: 0, y: 18, scale: 0.97 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: 14, scale: 0.96 }}
              transition={{ duration: 0.22, ease: [0.16, 1, 0.3, 1] }}
              className="pointer-events-auto relative overflow-hidden rounded-2xl border border-[#9333EA]/60 bg-[#111217]/95 p-3 shadow-2xl shadow-black/80 backdrop-blur-md"
            >
              {/* Barra superior de progreso hacia el estreno */}
              <div className="pointer-events-none absolute inset-x-0 top-0 h-0.5 bg-zinc-800">
                <div
                  style={{ transform: `scaleX(${progressRatio})` }}
                  className="h-full w-full origin-left bg-gradient-to-r from-[#7C3AED] to-[#C084FC] transition-transform duration-500"
                />
              </div>

              <div className="flex items-center gap-3">
                <button
                  type="button"
                  onClick={() => onOpenSeries(alert.series)}
                  aria-label={`Abrir ficha de ${alert.series.title}`}
                  className="aspect-[2/3] w-11 shrink-0 overflow-hidden rounded-lg border border-white/10 bg-[#141519] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#9333EA]"
                >
                  <CoverImage
                    src={alert.series.coverUrl}
                    alt={alert.series.title}
                    title={alert.series.title}
                    eager
                    className="h-full w-full"
                  />
                </button>

                <div className="min-w-0 flex-1">
                  <div className="flex items-center gap-1.5 text-[11px] font-semibold text-[#C084FC]">
                    <BellRing className="h-3.5 w-3.5 shrink-0" />
                    <span className="truncate">
                      {alert.kind === 'new-episode'
                        ? 'Nuevo episodio disponible'
                        : alert.kind === 'sequel'
                        ? '¡Secuela confirmada!'
                        : `Estreno en menos de 10 min${alert.isInWatchlist ? ' · En Mi Lista' : ''}`}
                    </span>
                  </div>

                  <button
                    type="button"
                    onClick={() => onOpenSeries(alert.series)}
                    className="mt-0.5 block w-full text-left focus-visible:outline-none"
                  >
                    <h3 className="font-display text-sm font-bold text-white transition-colors hover:text-[#E9D5FF] line-clamp-1">
                      {alert.series.title}
                    </h3>
                  </button>

                  <div className="mt-1 flex items-center justify-between gap-2">
                    {alert.kind === 'new-episode' ? (
                      <p className="text-xs text-emerald-300 font-semibold">
                        Ya salió el Ep. {alert.episode}
                      </p>
                    ) : alert.kind === 'sequel' ? (
                      <p className="text-xs text-emerald-300 truncate">
                        {alert.customTitle || 'Nueva temporada anunciada'}
                      </p>
                    ) : (
                      <p className="text-xs text-zinc-300 tabular-nums">
                        Ep. {alert.episode} ·{' '}
                        <span className="font-mono font-bold text-emerald-400">
                          {formatMinSec(alert.remainingSec)}
                        </span>{' '}
                        <span className="text-zinc-500">
                          ({formatLocalTimeOnly(alert.airingAt)})
                        </span>
                      </p>
                    )}

                    <button
                      type="button"
                      onClick={() => onOpenSeries(alert.series)}
                      className="inline-flex shrink-0 items-center gap-0.5 rounded-lg bg-[#7C3AED] px-2.5 py-1 text-[11px] font-semibold text-white transition-colors hover:bg-[#9333EA] whitespace-nowrap"
                    >
                      <span>Abrir</span>
                      <ChevronRight className="h-3 w-3" />
                    </button>
                  </div>
                </div>

                <button
                  type="button"
                  onClick={() => onDismissAlert(alert.key)}
                  aria-label={`Cerrar aviso de ${alert.series.title}`}
                  title="Cerrar aviso"
                  className="self-start rounded-lg p-1 text-zinc-400 transition-colors hover:bg-zinc-800 hover:text-white"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>
            </motion.div>
          );
        })}
      </AnimatePresence>

      {extraCount > 0 && (
        <p className="pointer-events-auto text-right text-[11px] font-medium text-zinc-400 pr-1">
          +{extraCount} estreno{extraCount > 1 ? 's' : ''} adicional{extraCount > 1 ? 'es' : ''}
        </p>
      )}
    </aside>
  );
}
