import { User } from '@supabase/supabase-js';
import {
  AnimeReviewEntry,
  AnimeSeries,
  RatingEntry,
  ReviewPayload,
  WatchlistEntry,
} from '../types/series';

export const DEMO_USER_ID = 'demo-user-tenkai-radar';
export const DEMO_CREDENTIALS = {
  email: 'demo@tenkairadar.app',
  password: 'tenkaidemo',
};

const DEMO_SESSION_KEY = 'tenkai_demo_session_active';
const DEMO_STORE_KEY = 'tenkai_demo_account_store_v1';

export const DEMO_USER = {
  id: DEMO_USER_ID,
  aud: 'authenticated',
  role: 'authenticated',
  email: DEMO_CREDENTIALS.email,
  email_confirmed_at: '2026-01-01T00:00:00.000Z',
  phone: '',
  confirmed_at: '2026-01-01T00:00:00.000Z',
  last_sign_in_at: new Date().toISOString(),
  app_metadata: { provider: 'demo', providers: ['demo'] },
  user_metadata: {
    full_name: 'Fan Demo Tenkai',
    is_demo: true,
  },
  identities: [],
  created_at: '2026-01-01T00:00:00.000Z',
  updated_at: new Date().toISOString(),
} as unknown as User;

interface DemoAccountStore {
  watchlist: WatchlistEntry[];
  ratings: RatingEntry[];
  reviews: AnimeReviewEntry[];
  pollVotes: Record<string, string>;
}

function buildInitialDemoStore(): DemoAccountStore {
  const now = new Date().toISOString();
  return {
    watchlist: [
      {
        id: 'demo-wl-solo-leveling',
        user_id: DEMO_USER_ID,
        anime_id: 58567,
        anime_title: 'Solo Leveling',
        cover_url: null,
        genres: ['Acción', 'Fantasía'],
        added_at: now,
      },
      {
        id: 'demo-wl-dandadan',
        user_id: DEMO_USER_ID,
        anime_id: 57334,
        anime_title: 'Dandadan',
        cover_url: null,
        genres: ['Acción', 'Sobrenatural'],
        added_at: now,
      },
      {
        id: 'demo-wl-jujutsu-kaisen',
        user_id: DEMO_USER_ID,
        anime_id: 51009,
        anime_title: 'Jujutsu Kaisen',
        cover_url: null,
        genres: ['Acción', 'Sobrenatural'],
        added_at: now,
      },
      {
        id: 'demo-wl-hunter-x-hunter',
        user_id: DEMO_USER_ID,
        anime_id: 11061,
        anime_title: 'Hunter x Hunter',
        cover_url: null,
        genres: ['Aventura', 'Acción'],
        added_at: now,
      },
    ],
    ratings: [
      {
        id: 'demo-rt-solo-leveling',
        user_id: DEMO_USER_ID,
        anime_id: 58567,
        anime_title: 'Solo Leveling',
        cover_url: null,
        genres: ['Acción', 'Fantasía'],
        score: 10,
        updated_at: now,
      },
      {
        id: 'demo-rt-hunter-x-hunter',
        user_id: DEMO_USER_ID,
        anime_id: 11061,
        anime_title: 'Hunter x Hunter',
        cover_url: null,
        genres: ['Aventura', 'Acción'],
        score: 10,
        updated_at: now,
      },
      {
        id: 'demo-rt-vinland-saga',
        user_id: DEMO_USER_ID,
        anime_id: 49387,
        anime_title: 'Vinland Saga',
        cover_url: null,
        genres: ['Acción', 'Drama'],
        score: 9,
        updated_at: now,
      },
      {
        id: 'demo-rt-dandadan',
        user_id: DEMO_USER_ID,
        anime_id: 57334,
        anime_title: 'Dandadan',
        cover_url: null,
        genres: ['Acción', 'Sobrenatural'],
        score: 9,
        updated_at: now,
      },
    ],
    reviews: [
      {
        id: 'demo-rev-solo-leveling',
        user_id: DEMO_USER_ID,
        author_name: 'Fan Demo Tenkai',
        anime_id: 58567,
        anime_title: 'Solo Leveling',
        rating: 10,
        headline: 'Animación espectacular y ritmo directo al grano',
        body: 'Cada combate de la segunda temporada eleva el estándar técnico, y continuar en el Tomo 8 del manhwa mantiene exactamente la misma intensidad.',
        contains_spoilers: false,
        created_at: now,
      },
    ],
    pollVotes: {
      'mejor-shonen': 'one-piece',
      'mejor-animacion-combate': 'solo-leveling',
    },
  };
}

function readDemoStore(): DemoAccountStore {
  try {
    const raw = localStorage.getItem(DEMO_STORE_KEY);
    if (!raw) {
      const fresh = buildInitialDemoStore();
      localStorage.setItem(DEMO_STORE_KEY, JSON.stringify(fresh));
      return fresh;
    }
    const parsed = JSON.parse(raw) as Partial<DemoAccountStore>;
    return {
      watchlist: Array.isArray(parsed.watchlist) ? parsed.watchlist : [],
      ratings: Array.isArray(parsed.ratings) ? parsed.ratings : [],
      reviews: Array.isArray(parsed.reviews) ? parsed.reviews : [],
      pollVotes:
        parsed.pollVotes && typeof parsed.pollVotes === 'object' ? parsed.pollVotes : {},
    };
  } catch {
    return buildInitialDemoStore();
  }
}

function writeDemoStore(store: DemoAccountStore): void {
  try {
    localStorage.setItem(DEMO_STORE_KEY, JSON.stringify(store));
  } catch {
    // Ignore storage errors
  }
}

export function isDemoUser(user: User | null | undefined): boolean {
  return Boolean(user && user.id === DEMO_USER_ID);
}

export function isDemoSessionActive(): boolean {
  try {
    return localStorage.getItem(DEMO_SESSION_KEY) === 'true';
  } catch {
    return false;
  }
}

export function startDemoSession(): User {
  try {
    localStorage.setItem(DEMO_SESSION_KEY, 'true');
  } catch {
    // Ignore storage errors
  }
  readDemoStore();
  return DEMO_USER;
}

export function clearDemoSession(): void {
  try {
    localStorage.removeItem(DEMO_SESSION_KEY);
  } catch {
    // Ignore storage errors
  }
}

export function getDemoWatchlist(): WatchlistEntry[] {
  return readDemoStore().watchlist;
}

export function addDemoWatchlist(series: AnimeSeries, numericKey: number): WatchlistEntry {
  const store = readDemoStore();
  const entry: WatchlistEntry = {
    id: `demo-wl-${numericKey}`,
    user_id: DEMO_USER_ID,
    anime_id: numericKey,
    anime_title: series.title,
    cover_url: series.coverUrl || null,
    genres: series.genres || [],
    added_at: new Date().toISOString(),
  };
  store.watchlist = [entry, ...store.watchlist.filter((item) => item.anime_id !== numericKey)];
  writeDemoStore(store);
  return entry;
}

export function removeDemoWatchlist(animeId: number): void {
  const store = readDemoStore();
  store.watchlist = store.watchlist.filter((item) => item.anime_id !== animeId);
  writeDemoStore(store);
}

export function getDemoRatings(): RatingEntry[] {
  return readDemoStore().ratings;
}

export function upsertDemoRating(
  series: AnimeSeries,
  numericKey: number,
  score: number
): RatingEntry {
  const store = readDemoStore();
  const clamped = Math.max(1, Math.min(10, Math.round(score)));
  const entry: RatingEntry = {
    id: `demo-rt-${numericKey}`,
    user_id: DEMO_USER_ID,
    anime_id: numericKey,
    anime_title: series.title,
    cover_url: series.coverUrl || null,
    genres: series.genres || [],
    score: clamped,
    updated_at: new Date().toISOString(),
  };
  store.ratings = [entry, ...store.ratings.filter((item) => item.anime_id !== numericKey)];
  writeDemoStore(store);
  return entry;
}

export function deleteDemoRatingByAnimeId(animeId: number): void {
  const store = readDemoStore();
  store.ratings = store.ratings.filter((item) => item.anime_id !== animeId);
  writeDemoStore(store);
}

export function getDemoReviewsByAnime(animeId: number): AnimeReviewEntry[] {
  if (!isDemoSessionActive()) return [];
  return readDemoStore().reviews.filter((r) => r.anime_id === animeId);
}

export function addDemoReview(payload: ReviewPayload): AnimeReviewEntry {
  const store = readDemoStore();
  const entry: AnimeReviewEntry = {
    id: `demo-rev-${Date.now()}`,
    user_id: DEMO_USER_ID,
    author_name: 'Fan Demo Tenkai',
    anime_id: payload.animeId,
    anime_title: payload.animeTitle.trim().slice(0, 200),
    rating: Math.max(1, Math.min(10, Math.round(payload.rating))),
    headline: payload.headline.trim().slice(0, 120),
    body: payload.body.trim().slice(0, 1200),
    contains_spoilers: Boolean(payload.containsSpoilers),
    created_at: new Date().toISOString(),
  };
  store.reviews = [entry, ...store.reviews];
  writeDemoStore(store);
  return entry;
}

export function removeDemoReview(reviewId: string): void {
  const store = readDemoStore();
  store.reviews = store.reviews.filter((r) => r.id !== reviewId);
  writeDemoStore(store);
}

export function getDemoPollVotes(): Record<string, string> {
  return readDemoStore().pollVotes;
}

export function setDemoPollVote(pollId: string, optionId: string): void {
  const store = readDemoStore();
  store.pollVotes = {
    ...store.pollVotes,
    [pollId]: optionId,
  };
  writeDemoStore(store);
}
