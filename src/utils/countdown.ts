export interface RealCountdownResult {
  days: number;
  hours: number;
  minutes: number;
  seconds: number;
  compact: string; // e.g. "2d 14h"
  medium: string; // e.g. "2d 14h 08m"
  detailed: string; // e.g. "02d 14h 08m 45s"
  localTimeLabel: string; // e.g. "sáb, 18:30"
  localFullDateLabel: string;
}

/**
 * Calcula la cuenta regresiva REAL a partir del timestamp Unix (en segundos) de AniList,
 * convertido automáticamente a la zona horaria local del navegador del usuario.
 */
export function getCountdownFromAiringAt(
  airingAtSec: number,
  nowMs: number = Date.now()
): RealCountdownResult | null {
  const targetMs = airingAtSec * 1000;
  const diffMs = targetMs - nowMs;

  if (diffMs <= 0) return null;

  const totalSeconds = Math.floor(diffMs / 1000);
  const days = Math.floor(totalSeconds / 86400);
  const hours = Math.floor((totalSeconds % 86400) / 3600);
  const minutes = Math.floor((totalSeconds % 3600) / 60);
  const seconds = totalSeconds % 60;

  const pad = (n: number) => String(n).padStart(2, '0');
  const targetDate = new Date(targetMs);

  const localTimeLabel = new Intl.DateTimeFormat('es-ES', {
    weekday: 'short',
    hour: '2-digit',
    minute: '2-digit',
  }).format(targetDate);

  const localFullDateLabel = new Intl.DateTimeFormat('es-ES', {
    weekday: 'long',
    day: 'numeric',
    month: 'short',
    hour: '2-digit',
    minute: '2-digit',
  }).format(targetDate);

  return {
    days,
    hours,
    minutes,
    seconds,
    compact: `${days}d ${hours}h`,
    medium: `${days}d ${hours}h ${pad(minutes)}m`,
    detailed: `${pad(days)}d ${pad(hours)}h ${pad(minutes)}m ${pad(seconds)}s`,
    localTimeLabel,
    localFullDateLabel,
  };
}

export function formatLocalTimeOnly(airingAtSec: number): string {
  return new Intl.DateTimeFormat('es-ES', {
    hour: '2-digit',
    minute: '2-digit',
  }).format(new Date(airingAtSec * 1000));
}
