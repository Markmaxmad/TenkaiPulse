import { useMemo, useState } from 'react';
import {
  ArrowLeft,
  Bell,
  BellRing,
  Calendar,
  CalendarPlus,
  CheckCircle2,
  Clock,
  Loader2,
  Rss,
  Share2,
} from 'lucide-react';
import { AiringScheduleEntry, AnimeSeries, EpisodeReminder } from '../types/series';
import { translateGenresToEs } from '../services/anilistApi';
import { buildGoogleCalendarUrl, downloadEpisodeIcs, downloadWeeklyRssXml } from '../utils/calendarAndShare';
import { formatLocalTimeOnly, getCountdownFromAiringAt } from '../utils/countdown';
import { CoverImage } from './CoverImage';

interface WeeklyCalendarViewProps {
  entries: AiringScheduleEntry[];
  loading: boolean;
  nowMs: number;
  reminders: EpisodeReminder[];
  onToggleReminder: (params: {
    series: AnimeSeries;
    episode: number;
    airingAt: number;
  }) => void;
  onShareWeek: () => void;
  onSelectSeries: (series: AnimeSeries) => void;
  onBackHome: () => void;
}

const WEEK_DAYS = [
  { jsDay: 1, label: 'Lunes' },
  { jsDay: 2, label: 'Martes' },
  { jsDay: 3, label: 'Miércoles' },
  { jsDay: 4, label: 'Jueves' },
  { jsDay: 5, label: 'Viernes' },
  { jsDay: 6, label: 'Sábado' },
  { jsDay: 0, label: 'Domingo' },
];

export function WeeklyCalendarView({
  entries,
  loading,
  nowMs,
  reminders,
  onToggleReminder,
  onShareWeek,
  onSelectSeries,
  onBackHome,
}: WeeklyCalendarViewProps) {
  const todayJsDay = new Date().getDay();
  const [selectedDay, setSelectedDay] = useState<number>(todayJsDay);

  const groupedByDay = useMemo(() => {
    const map: Record<number, AiringScheduleEntry[]> = {
      0: [],
      1: [],
      2: [],
      3: [],
      4: [],
      5: [],
      6: [],
    };
    for (const entry of entries) {
      const localDay = new Date(entry.airingAt * 1000).getDay();
      map[localDay].push(entry);
    }
    for (const key of Object.keys(map)) {
      map[Number(key)].sort((a, b) => a.airingAt - b.airingAt);
    }
    return map;
  }, [entries]);

  const dayEntries = groupedByDay[selectedDay] || [];
  const tzName = Intl.DateTimeFormat().resolvedOptions().timeZone;
  const reminderKeys = useMemo(() => new Set(reminders.map((r) => r.key)), [reminders]);

  return (
    <section className="mx-auto max-w-[1440px] px-4 pt-24 pb-12 sm:px-6 lg:px-8">
      <div className="mb-6 flex flex-wrap items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2.5">
            <Calendar className="h-5 w-5 text-[#9333EA]" />
            <h1 className="font-display text-2xl sm:text-3xl font-bold text-white">
              Calendario Semanal de Lanzamientos
            </h1>
          </div>
          <p className="mt-1 text-xs text-zinc-400">
            Horarios reales sincronizados desde AniList en tu zona horaria local ({tzName})
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={onShareWeek}
            className="inline-flex min-h-[40px] items-center gap-1.5 rounded-lg border border-[#9333EA]/50 bg-[#7C3AED]/15 px-3.5 text-xs font-semibold text-[#E9D5FF] transition-colors hover:bg-[#7C3AED] hover:text-white"
          >
            <Share2 className="h-3.5 w-3.5" />
            <span>Compartir mi semana</span>
          </button>

          <button
            type="button"
            onClick={() => downloadWeeklyRssXml(entries)}
            title="Descargar feed RSS de estrenos semanales"
            className="inline-flex min-h-[40px] items-center gap-1.5 rounded-lg border border-[#27272A] bg-[#121216] px-3.5 text-xs font-semibold text-zinc-200 transition-colors hover:border-amber-400/60 hover:text-amber-300"
          >
            <Rss className="h-3.5 w-3.5 text-amber-400" />
            <span>Feed RSS</span>
          </button>

          <button
            type="button"
            onClick={onBackHome}
            className="inline-flex min-h-[40px] items-center gap-2 rounded-lg bg-[#121216] px-3.5 py-2 text-xs font-medium text-zinc-200 transition-colors hover:bg-[#23252B] hover:text-white"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            <span>Volver al Inicio</span>
          </button>
        </div>
      </div>

      {/* Pestañas de Lunes a Domingo */}
      <div
        role="tablist"
        aria-label="Días de la semana"
        className="mb-6 flex gap-2 overflow-x-auto pb-1 no-scrollbar"
      >
        {WEEK_DAYS.map((day) => {
          const isSelected = selectedDay === day.jsDay;
          const isToday = todayJsDay === day.jsDay;
          const count = groupedByDay[day.jsDay]?.length || 0;

          return (
            <button
              key={day.jsDay}
              type="button"
              role="tab"
              aria-selected={isSelected}
              onClick={() => setSelectedDay(day.jsDay)}
              className={`inline-flex items-center gap-2 rounded-lg px-4 py-2.5 text-xs sm:text-sm font-semibold transition-colors whitespace-nowrap shrink-0 ${
                isSelected
                  ? 'bg-[#9333EA] text-white'
                  : 'bg-[#121216] text-zinc-300 hover:bg-[#23252B] hover:text-white'
              }`}
            >
              <span>{day.label}</span>
              {isToday && (
                <span className="rounded bg-emerald-500/20 px-1.5 py-0.5 text-[10px] font-bold text-emerald-300">
                  Hoy
                </span>
              )}
              <span className="font-mono text-[11px] opacity-75 tabular-nums">({count})</span>
            </button>
          );
        })}
      </div>

      {loading ? (
        <div className="flex items-center justify-center py-20 text-zinc-400 gap-2.5">
          <Loader2 className="h-5 w-5 animate-spin text-[#9333EA]" />
          <span className="text-sm">Cargando programación real de AniList...</span>
        </div>
      ) : dayEntries.length === 0 ? (
        <div className="rounded-xl bg-[#121216] p-12 text-center">
          <p className="text-sm text-zinc-400">
            No hay emisiones programadas registradas para este día.
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2 lg:grid-cols-3">
          {dayEntries.map((entry) => {
            const released = entry.airingAt * 1000 <= nowMs;
            const countdown = released ? null : getCountdownFromAiringAt(entry.airingAt, nowMs);
            const localHour = formatLocalTimeOnly(entry.airingAt);
            const animeId = entry.series.aniListId || entry.series.animeMalId;
            const reminderKey = `${animeId}-ep${entry.episode}`;
            const hasReminder = reminderKeys.has(reminderKey);

            return (
              <div
                key={entry.id}
                className="group flex flex-col justify-between gap-2.5 rounded-xl border border-[#27272A]/80 bg-[#121216] p-3 transition-colors hover:border-[#9333EA]/60 hover:bg-[#1a1a22]"
              >
                <button
                  type="button"
                  onClick={() => onSelectSeries(entry.series)}
                  className="flex items-center gap-3.5 text-left focus-visible:outline-none"
                >
                  <div className="h-24 w-16 shrink-0 overflow-hidden rounded-lg bg-zinc-900">
                    <CoverImage
                      src={entry.series.coverUrl}
                      alt={entry.series.title}
                      title={entry.series.title}
                      className="h-full w-full"
                    />
                  </div>

                  <div className="min-w-0 flex-1">
                    <div className="flex items-center justify-between gap-2 text-xs">
                      <span className="font-mono font-bold text-[#C084FC] tabular-nums">
                        Ep. {entry.episode} · {localHour}
                      </span>

                      {released ? (
                        <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-emerald-400 whitespace-nowrap">
                          <CheckCircle2 className="h-3.5 w-3.5" />
                          Ya salió hoy
                        </span>
                      ) : countdown ? (
                        <span className="inline-flex items-center gap-1 font-mono text-[11px] text-amber-300 tabular-nums whitespace-nowrap">
                          <Clock className="h-3 w-3" />
                          {countdown.compact}
                        </span>
                      ) : null}
                    </div>

                    <h3 className="mt-1 font-display text-sm sm:text-base font-bold text-white group-hover:text-[#C084FC] transition-colors truncate">
                      {entry.series.title}
                    </h3>

                    <p className="mt-0.5 text-xs text-zinc-400 truncate">
                      {translateGenresToEs(entry.series.genres).slice(0, 2).join(' · ') || 'Anime en emisión'}
                    </p>
                  </div>
                </button>

                {!released && (
                  <div className="flex flex-wrap items-center justify-between gap-1.5 border-t border-white/[0.06] pt-2">
                    <button
                      type="button"
                      onClick={() =>
                        onToggleReminder({
                          series: entry.series,
                          episode: entry.episode,
                          airingAt: entry.airingAt,
                        })
                      }
                      className={`inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-[11px] font-semibold transition-colors ${
                        hasReminder
                          ? 'bg-[#7C3AED] text-white'
                          : 'border border-[#27272A] bg-[#08080A] text-zinc-300 hover:border-[#9333EA] hover:text-white'
                      }`}
                    >
                      {hasReminder ? (
                        <BellRing className="h-3 w-3" />
                      ) : (
                        <Bell className="h-3 w-3 text-[#C084FC]" />
                      )}
                      <span>{hasReminder ? 'Aviso activo' : 'Avisarme'}</span>
                    </button>

                    <div className="flex items-center gap-1.5">
                      <button
                        type="button"
                        onClick={() =>
                          downloadEpisodeIcs({
                            title: entry.series.title,
                            episode: entry.episode,
                            airingAt: entry.airingAt,
                          })
                        }
                        title="Descargar archivo de calendario (.ics)"
                        className="inline-flex items-center gap-1 rounded-lg border border-[#27272A] bg-[#08080A] px-2.5 py-1.5 text-[11px] font-semibold text-zinc-300 transition-colors hover:border-[#9333EA] hover:text-white"
                      >
                        <CalendarPlus className="h-3 w-3 text-emerald-400" />
                        <span>.ICS</span>
                      </button>

                      <a
                        href={buildGoogleCalendarUrl({
                          title: entry.series.title,
                          episode: entry.episode,
                          airingAt: entry.airingAt,
                        })}
                        target="_blank"
                        rel="noopener noreferrer"
                        title="Añadir a Google Calendar"
                        className="inline-flex items-center gap-1 rounded-lg border border-[#27272A] bg-[#08080A] px-2.5 py-1.5 text-[11px] font-semibold text-zinc-300 transition-colors hover:border-[#9333EA] hover:text-white"
                      >
                        <span>Google Cal</span>
                      </a>
                    </div>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}
    </section>
  );
}
