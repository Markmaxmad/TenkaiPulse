import { createClient, SupabaseClient, User } from '@supabase/supabase-js';
import {
  AnimeSeries,
  ContributionPayload,
  RatingEntry,
  WatchlistEntry,
} from '../types/series';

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
  if (!supabase) throw new Error('Supabase no configurado.');
  const animeId = getSeriesNumericKey(series);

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
  if (!supabase) throw new Error('Supabase no configurado.');
  const { error } = await supabase
    .from('radar_watchlist')
    .delete()
    .eq('user_id', user.id)
    .eq('anime_id', animeId);

  if (error) throw error;
}

export async function fetchUserRatings(userId: string): Promise<RatingEntry[]> {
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
  if (!supabase) throw new Error('Supabase no configurado.');
  const clampedScore = Math.max(1, Math.min(10, Math.round(score)));
  const animeId = getSeriesNumericKey(series);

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
  if (!supabase) throw new Error('Supabase no configurado.');
  const notes = payload.notes.trim().slice(0, 1000);
  if (notes.length < 5) {
    throw new Error('Describe tu aporte con al menos 5 caracteres.');
  }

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
