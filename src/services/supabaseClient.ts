import { createClient, SupabaseClient, User } from '@supabase/supabase-js';
import {
  AnimeReviewEntry,
  AnimeSeries,
  ContributionPayload,
  RatingEntry,
  ReviewPayload,
  WatchlistEntry,
} from '../types/series';
import {
  addDemoReview,
  addDemoWatchlist,
  deleteDemoRatingByAnimeId,
  DEMO_USER_ID,
  getDemoRatings,
  getDemoReviewsByAnime,
  getDemoWatchlist,
  isDemoUser,
  removeDemoReview,
  removeDemoWatchlist,
  upsertDemoRating,
} from './demoAccount';

const supabaseUrl = (import.meta.env.VITE_SUPABASE_URL || '').trim();
const supabaseAnonKey = (import.meta.env.VITE_SUPABASE_ANON_KEY || '').trim();

export const isSupabaseConfigured =
  Boolean(supabaseUrl) &&
  Boolean(supabaseAnonKey) &&
  supabaseUrl.startsWith('https://') &&
  !supabaseUrl.includes('YOUR-PROJECT');

export const supabase: SupabaseClient | null = isSupabaseConfigured
  ? createClient(supabaseUrl, supabaseAnonKey, {
      auth: {
        persistSession: true,
        autoRefreshToken: true,
        detectSessionInUrl: true,
      },
    })
  : null;

export function getSeriesNumericKey(series: AnimeSeries): number {
  return series.aniListId || series.animeMalId;
}

export async function fetchUserWatchlist(userId: string): Promise<WatchlistEntry[]> {
  if (userId === DEMO_USER_ID) {
    return getDemoWatchlist();
  }
  if (!supabase) return [];
  const { data, error } = await supabase
    .from('radar_watchlist')
    .select('id, user_id, anime_id, anime_title, cover_url, genres, added_at')
    .eq('user_id', userId)
    .order('added_at', { ascending: false });

  if (error) throw error;
  return (data || []) as WatchlistEntry[];
}

export async function addToWatchlist(
  user: User,
  series: AnimeSeries
): Promise<WatchlistEntry> {
  const animeId = getSeriesNumericKey(series);
  if (isDemoUser(user)) {
    return addDemoWatchlist(series, animeId);
  }
  if (!supabase) throw new Error('Supabase no configurado.');

  const { data, error } = await supabase
    .from('radar_watchlist')
    .upsert(
      {
        user_id: user.id,
        anime_id: animeId,
        anime_title: series.title,
        cover_url: series.coverUrl || null,
        genres: series.genres || [],
      },
      { onConflict: 'user_id,anime_id' }
    )
    .select('id, user_id, anime_id, anime_title, cover_url, genres, added_at')
    .single();

  if (error) throw error;
  return data as WatchlistEntry;
}

export async function removeFromWatchlist(user: User, animeId: number): Promise<void> {
  if (isDemoUser(user)) {
    removeDemoWatchlist(animeId);
    return;
  }
  if (!supabase) throw new Error('Supabase no configurado.');
  const { error } = await supabase
    .from('radar_watchlist')
    .delete()
    .eq('user_id', user.id)
    .eq('anime_id', animeId);

  if (error) throw error;
}

export async function fetchUserRatings(userId: string): Promise<RatingEntry[]> {
  if (userId === DEMO_USER_ID) {
    return getDemoRatings();
  }
  if (!supabase) return [];
  const { data, error } = await supabase
    .from('radar_ratings')
    .select('id, user_id, anime_id, anime_title, cover_url, genres, score, updated_at')
    .eq('user_id', userId)
    .order('updated_at', { ascending: false });

  if (error) throw error;
  return (data || []) as RatingEntry[];
}

export async function upsertUserRating(
  user: User,
  series: AnimeSeries,
  score: number
): Promise<RatingEntry> {
  const clampedScore = Math.max(1, Math.min(10, Math.round(score)));
  const animeId = getSeriesNumericKey(series);

  if (isDemoUser(user)) {
    return upsertDemoRating(series, animeId, clampedScore);
  }
  if (!supabase) throw new Error('Supabase no configurado.');

  const { data, error } = await supabase
    .from('radar_ratings')
    .upsert(
      {
        user_id: user.id,
        anime_id: animeId,
        anime_title: series.title,
        cover_url: series.coverUrl || null,
        genres: series.genres || [],
        score: clampedScore,
        updated_at: new Date().toISOString(),
      },
      { onConflict: 'user_id,anime_id' }
    )
    .select('id, user_id, anime_id, anime_title, cover_url, genres, score, updated_at')
    .single();

  if (error) throw error;
  return data as RatingEntry;
}

export async function deleteUserRating(user: User, animeId: number): Promise<void> {
  if (isDemoUser(user)) {
    deleteDemoRatingByAnimeId(animeId);
    return;
  }
  if (!supabase) throw new Error('Supabase no configurado.');
  const { error } = await supabase
    .from('radar_ratings')
    .delete()
    .eq('user_id', user.id)
    .eq('anime_id', animeId);

  if (error) throw error;
}

export async function submitCommunityContribution(
  user: User,
  payload: ContributionPayload
): Promise<void> {
  const notes = payload.notes.trim().slice(0, 1000);
  if (notes.length < 5) {
    throw new Error('Describe tu aporte con al menos 5 caracteres.');
  }
  if (isDemoUser(user)) {
    return;
  }
  if (!supabase) throw new Error('Supabase no configurado.');

  const { error } = await supabase.from('radar_contributions').insert({
    user_id: user.id,
    anime_id: payload.animeId,
    anime_title: payload.animeTitle.trim().slice(0, 200),
    contribution_type: payload.contributionType,
    suggested_volume: payload.suggestedVolume?.trim().slice(0, 80) || null,
    suggested_chapter: payload.suggestedChapter?.trim().slice(0, 80) || null,
    notes,
  });

  if (error) throw error;
}

export async function fetchAnimeReviews(animeId: number): Promise<AnimeReviewEntry[]> {
  const demoReviews = getDemoReviewsByAnime(animeId);
  if (!supabase) return demoReviews;
  const { data, error } = await supabase
    .from('radar_reviews')
    .select(
      'id, user_id, author_name, anime_id, anime_title, rating, headline, body, contains_spoilers, created_at'
    )
    .eq('anime_id', animeId)
    .order('created_at', { ascending: false })
    .limit(20);

  if (error) {
    return demoReviews;
  }
  return [...demoReviews, ...((data || []) as AnimeReviewEntry[])];
}

export async function submitAnimeReview(
  user: User,
  payload: ReviewPayload
): Promise<AnimeReviewEntry> {
  const headline = payload.headline.trim().slice(0, 120);
  const body = payload.body.trim().slice(0, 1200);
  const clampedRating = Math.max(1, Math.min(10, Math.round(payload.rating)));

  if (headline.length < 3) {
    throw new Error('Escribe un título de al menos 3 caracteres.');
  }
  if (body.length < 10) {
    throw new Error('Tu reseña debe tener al menos 10 caracteres.');
  }

  if (isDemoUser(user)) {
    return addDemoReview({
      ...payload,
      rating: clampedRating,
      headline,
      body,
    });
  }

  if (!supabase) throw new Error('Supabase no configurado.');

  const rawMetaName =
    (user.user_metadata?.full_name as string | undefined) ||
    (user.user_metadata?.name as string | undefined) ||
    user.email?.split('@')[0] ||
    'Fan de Tenkai';
  const authorName = rawMetaName.trim().slice(0, 48) || 'Fan de Tenkai';

  const { data, error } = await supabase
    .from('radar_reviews')
    .insert({
      user_id: user.id,
      author_name: authorName,
      anime_id: payload.animeId,
      anime_title: payload.animeTitle.trim().slice(0, 200),
      rating: clampedRating,
      headline,
      body,
      contains_spoilers: Boolean(payload.containsSpoilers),
    })
    .select(
      'id, user_id, author_name, anime_id, anime_title, rating, headline, body, contains_spoilers, created_at'
    )
    .single();

  if (error) {
    throw new Error(
      'No se pudo publicar la reseña todavía. Verifica que la tabla radar_reviews esté creada en Supabase.'
    );
  }
  return data as AnimeReviewEntry;
}

export async function deleteAnimeReview(user: User, reviewId: string): Promise<void> {
  if (isDemoUser(user)) {
    removeDemoReview(reviewId);
    return;
  }
  if (!supabase) throw new Error('Supabase no configurado.');
  const { error } = await supabase
    .from('radar_reviews')
    .delete()
    .eq('id', reviewId)
    .eq('user_id', user.id);

  if (error) throw error;
}
