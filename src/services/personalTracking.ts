import {
  AnimeSeries,
  EpisodeReminder,
  PersonalTrackerItem,
  StreamingPlatform,
  WatchStatus,
} from '../types/series';
import { getSeriesNumericKey } from './supabaseClient';

const TRACKER_STORAGE_KEY = 'tenkai_personal_tracker_v1';
const REMINDERS_STORAGE_KEY = 'tenkai_episode_reminders_v1';
const SUBSCRIBED_PLATFORMS_KEY = 'tenkai_subscribed_platforms_v1';
const THEME_PREF_KEY = 'tenkai_theme_preference_v1';
const DISMISSED_NEWS_BADGE_KEY = 'tenkai_dismissed_ep_updates_v1';

export type ThemePreference = 'auto' | 'dark' | 'light';

export const WATCH_STATUS_META: Record<
  WatchStatus,
  { label: string; badgeClass: string; shortLabel: string }
> = {
  watching: {
    label: 'Viendo',
    shortLabel: 'Viendo',
    badgeClass: 'border-emerald-500/40 bg-emerald-500/15 text-emerald-300',
  },
  plan: {
    label: 'Pendiente',
    shortLabel: 'Pendiente',
    badgeClass: 'border-amber-500/40 bg-amber-500/15 text-amber-300',
  },
  completed: {
    label: 'Completado',
    shortLabel: 'Completado',
    badgeClass: 'border-[#9333EA]/50 bg-[#7C3AED]/20 text-[#E9D5FF]',
  },
  dropped: {
    label: 'Abandonado',
    shortLabel: 'Abandonado',
    badgeClass: 'border-rose-500/40 bg-rose-500/15 text-rose-300',
  },
};

export function readPersonalTracker(): Record<number, PersonalTrackerItem> {
  try {
    const raw = localStorage.getItem(TRACKER_STORAGE_KEY);
    if (!raw) return {};
    const parsed = JSON.parse(raw) as Record<string, PersonalTrackerItem>;
    if (!parsed || typeof parsed !== 'object') return {};
    const result: Record<number, PersonalTrackerItem> = {};
    for (const [k, v] of Object.entries(parsed)) {
      const id = Number(k);
      if (Number.isFinite(id) && id > 0 && v && typeof v.title === 'string') {
        result[id] = {
          ...v,
          animeId: v.animeId || id,
          animeMalId: v.animeMalId || id,
          episodesWatched: Math.max(0, Number(v.episodesWatched) || 0),
          totalEpisodes:
            typeof v.totalEpisodes === 'number' && v.totalEpisodes > 0
              ? v.totalEpisodes
              : null,
          rating:
            typeof v.rating === 'number' && v.rating >= 1 && v.rating <= 10
              ? v.rating
              : null,
          genres: Array.isArray(v.genres) ? v.genres : [],
          status:
            v.status === 'watching' ||
            v.status === 'plan' ||
            v.status === 'completed' ||
            v.status === 'dropped'
              ? v.status
              : 'watching',
        };
      }
    }
    return result;
  } catch {
    return {};
  }
}

export function writePersonalTracker(map: Record<number, PersonalTrackerItem>) {
  try {
    localStorage.setItem(TRACKER_STORAGE_KEY, JSON.stringify(map));
  } catch {
    // Ignore storage quota errors
  }
}

export function findTrackerEntryForSeries(
  map: Record<number, PersonalTrackerItem>,
  series: AnimeSeries | null
): PersonalTrackerItem | null {
  if (!series) return null;
  const primary = getSeriesNumericKey(series);
  return (
    map[primary] ||
    map[series.animeMalId] ||
    (series.aniListId ? map[series.aniListId] : undefined) ||
    null
  );
}

export function upsertSeriesTracker(
  prev: Record<number, PersonalTrackerItem>,
  series: AnimeSeries,
  patch: Partial<PersonalTrackerItem>
): Record<number, PersonalTrackerItem> {
  const existing = findTrackerEntryForSeries(prev, series);
  const key = existing?.animeId || getSeriesNumericKey(series);
  const totalEpisodes =
    patch.totalEpisodes !== undefined
      ? patch.totalEpisodes
      : series.mangaBridge.totalEpisodes ?? existing?.totalEpisodes ?? null;

  let episodesWatched =
    patch.episodesWatched !== undefined
      ? Math.max(0, patch.episodesWatched)
      : existing?.episodesWatched ?? 0;

  if (totalEpisodes && episodesWatched > totalEpisodes) {
    episodesWatched = totalEpisodes;
  }

  let status: WatchStatus = patch.status ?? existing?.status ?? 'watching';
  if (totalEpisodes && episodesWatched >= totalEpisodes && patch.status === undefined) {
    status = 'completed';
  }

  const nextItem: PersonalTrackerItem = {
    animeId: key,
    aniListId: series.aniListId ?? existing?.aniListId,
    animeMalId: series.animeMalId,
    title: series.title,
    coverUrl: series.coverUrl || existing?.coverUrl,
    genres: series.genres.length > 0 ? series.genres : existing?.genres || [],
    status,
    episodesWatched,
    totalEpisodes,
    rating: patch.rating !== undefined ? patch.rating : existing?.rating ?? null,
    reviewHeadline:
      patch.reviewHeadline !== undefined ? patch.reviewHeadline : existing?.reviewHeadline,
    reviewBody: patch.reviewBody !== undefined ? patch.reviewBody : existing?.reviewBody,
    updatedAt: new Date().toISOString(),
  };

  const next = { ...prev, [key]: nextItem };
  writePersonalTracker(next);
  return next;
}

export function removeSeriesTracker(
  prev: Record<number, PersonalTrackerItem>,
  series: AnimeSeries
): Record<number, PersonalTrackerItem> {
  const existing = findTrackerEntryForSeries(prev, series);
  const next = { ...prev };
  if (existing) delete next[existing.animeId];
  delete next[getSeriesNumericKey(series)];
  delete next[series.animeMalId];
  if (series.aniListId) delete next[series.aniListId];
  writePersonalTracker(next);
  return next;
}

export function exportPersonalBackupJson(tracker: Record<number, PersonalTrackerItem>): string {
  const payload = {
    app: 'Tenkai Radar',
    version: 1,
    exportedAt: new Date().toISOString(),
    subscribedPlatforms: readSubscribedPlatforms(),
    items: Object.values(tracker),
  };
  return JSON.stringify(payload, null, 2);
}

export function parsePersonalBackupJson(rawText: string): {
  items: PersonalTrackerItem[];
  subscribedPlatforms?: StreamingPlatform[];
} {
  const parsed = JSON.parse(rawText) as {
    items?: unknown;
    subscribedPlatforms?: unknown;
  };
  const rawList = Array.isArray(parsed)
    ? parsed
    : Array.isArray(parsed?.items)
    ? parsed.items
    : null;

  if (!rawList) {
    throw new Error('El archivo JSON no contiene una lista válida de Tenkai Radar.');
  }

  const items: PersonalTrackerItem[] = [];
  for (const row of rawList) {
    if (!row || typeof row !== 'object') continue;
    const item = row as Partial<PersonalTrackerItem>;
    const animeId = Number(item.animeId || item.aniListId || item.animeMalId);
    if (!Number.isFinite(animeId) || animeId <= 0 || typeof item.title !== 'string') {
      continue;
    }
    items.push({
      animeId,
      aniListId: typeof item.aniListId === 'number' ? item.aniListId : undefined,
      animeMalId: Number(item.animeMalId) || animeId,
      title: item.title,
      coverUrl: typeof item.coverUrl === 'string' ? item.coverUrl : undefined,
      genres: Array.isArray(item.genres) ? item.genres.map(String) : [],
      status:
        item.status === 'watching' ||
        item.status === 'plan' ||
        item.status === 'completed' ||
        item.status === 'dropped'
          ? item.status
          : 'watching',
      episodesWatched: Math.max(0, Number(item.episodesWatched) || 0),
      totalEpisodes:
        typeof item.totalEpisodes === 'number' && item.totalEpisodes > 0
          ? item.totalEpisodes
          : null,
      rating:
        typeof item.rating === 'number' && item.rating >= 1 && item.rating <= 10
          ? Math.round(item.rating)
          : null,
      reviewHeadline:
        typeof item.reviewHeadline === 'string' ? item.reviewHeadline : undefined,
      reviewBody: typeof item.reviewBody === 'string' ? item.reviewBody : undefined,
      updatedAt:
        typeof item.updatedAt === 'string' ? item.updatedAt : new Date().toISOString(),
    });
  }

  const subscribedPlatforms = Array.isArray(parsed?.subscribedPlatforms)
    ? (parsed.subscribedPlatforms as StreamingPlatform[])
    : undefined;

  return { items, subscribedPlatforms };
}

export function readSubscribedPlatforms(): StreamingPlatform[] {
  try {
    const raw = localStorage.getItem(SUBSCRIBED_PLATFORMS_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export function writeSubscribedPlatforms(platforms: StreamingPlatform[]) {
  try {
    localStorage.setItem(SUBSCRIBED_PLATFORMS_KEY, JSON.stringify(platforms));
  } catch {
    // Ignore storage errors
  }
}

export function readEpisodeReminders(): EpisodeReminder[] {
  try {
    const raw = localStorage.getItem(REMINDERS_STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    const cutoff = Math.floor(Date.now() / 1000) - 6 * 3600;
    return parsed.filter(
      (r: EpisodeReminder) =>
        r && typeof r.key === 'string' && Number.isFinite(r.airingAt) && r.airingAt > cutoff
    );
  } catch {
    return [];
  }
}

export function writeEpisodeReminders(list: EpisodeReminder[]) {
  try {
    localStorage.setItem(REMINDERS_STORAGE_KEY, JSON.stringify(list));
  } catch {
    // Ignore storage errors
  }
}

export async function requestBrowserNotificationPermission(): Promise<NotificationPermission | 'unsupported'> {
  if (typeof window === 'undefined' || !('Notification' in window)) {
    return 'unsupported';
  }
  if (Notification.permission === 'granted') {
    return 'granted';
  }
  if (Notification.permission === 'denied') {
    return 'denied';
  }
  try {
    return await Notification.requestPermission();
  } catch {
    return Notification.permission;
  }
}

export function sendBrowserNotification(title: string, body: string, icon?: string) {
  if (typeof window === 'undefined' || !('Notification' in window)) return;
  if (Notification.permission !== 'granted') return;
  try {
    new Notification(title, {
      body,
      icon: icon || './pwa-192x192.png',
      badge: './pwa-192x192.png',
    });
  } catch {
    // Some mobile browsers require ServiceWorkerRegistration.showNotification
    if ('serviceWorker' in navigator) {
      navigator.serviceWorker.ready
        .then((reg) => {
          reg.showNotification(title, {
            body,
            icon: icon || './pwa-192x192.png',
          });
        })
        .catch(() => {});
    }
  }
}

export function readDismissedEpUpdates(): string[] {
  try {
    const raw = localStorage.getItem(DISMISSED_NEWS_BADGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed.map(String) : [];
  } catch {
    return [];
  }
}

export function writeDismissedEpUpdates(keys: string[]) {
  try {
    localStorage.setItem(DISMISSED_NEWS_BADGE_KEY, JSON.stringify(keys.slice(-60)));
  } catch {
    // Ignore storage errors
  }
}

export function readThemePreference(): ThemePreference {
  try {
    const raw = localStorage.getItem(THEME_PREF_KEY);
    if (raw === 'light' || raw === 'dark' || raw === 'auto') return raw;
    return 'dark';
  } catch {
    return 'dark';
  }
}

export function writeThemePreference(pref: ThemePreference) {
  try {
    localStorage.setItem(THEME_PREF_KEY, pref);
  } catch {
    // Ignore
  }
}

export function applyThemeToDocument(pref: ThemePreference): 'light' | 'dark' {
  const prefersLight =
    typeof window !== 'undefined' &&
    window.matchMedia?.('(prefers-color-scheme: light)').matches;
  const resolved: 'light' | 'dark' =
    pref === 'auto' ? (prefersLight ? 'light' : 'dark') : pref;

  if (typeof document !== 'undefined') {
    const root = document.documentElement;
    if (resolved === 'dark') {
      root.classList.add('dark');
      root.classList.remove('light');
      root.style.colorScheme = 'dark';
    } else {
      root.classList.remove('dark');
      root.classList.add('light');
      root.style.colorScheme = 'light';
    }
  }
  return resolved;
}
