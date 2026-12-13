import { User } from '@supabase/supabase-js';
import { COMMUNITY_POLLS } from '../data/pollsCatalog';
import { CommunityPoll, PollOptionTally, PollVoteSummary } from '../types/series';
import {
  DEMO_USER_ID,
  getDemoPollVotes,
  isDemoUser,
  setDemoPollVote,
} from './demoAccount';
import { supabase } from './supabaseClient';

interface RawPollVoteRow {
  poll_id: string;
  option_id: string;
  user_id: string;
}

export function buildEmptyPollSummaries(
  polls: CommunityPoll[] = COMMUNITY_POLLS
): Record<string, PollVoteSummary> {
  const summaries: Record<string, PollVoteSummary> = {};
  for (const poll of polls) {
    const tallies: Record<string, PollOptionTally> = {};
    for (const opt of poll.options) {
      tallies[opt.id] = { optionId: opt.id, votes: 0, percentage: 0 };
    }
    summaries[poll.id] = {
      pollId: poll.id,
      totalVotes: 0,
      userVoteOptionId: null,
      tallies,
    };
  }
  return summaries;
}

export function aggregatePollVotes(
  rows: RawPollVoteRow[],
  currentUserId: string | null,
  polls: CommunityPoll[] = COMMUNITY_POLLS
): Record<string, PollVoteSummary> {
  const countsMap = new Map<string, Map<string, number>>();
  const userVotes = new Map<string, string>();

  for (const row of rows) {
    if (!countsMap.has(row.poll_id)) {
      countsMap.set(row.poll_id, new Map());
    }
    const pollCounts = countsMap.get(row.poll_id)!;
    pollCounts.set(row.option_id, (pollCounts.get(row.option_id) || 0) + 1);

    if (currentUserId && row.user_id === currentUserId) {
      userVotes.set(row.poll_id, row.option_id);
    }
  }

  const summaries: Record<string, PollVoteSummary> = {};
  for (const poll of polls) {
    const pollCounts = countsMap.get(poll.id);
    let totalVotes = 0;
    for (const opt of poll.options) {
      totalVotes += pollCounts?.get(opt.id) || 0;
    }

    const tallies: Record<string, PollOptionTally> = {};
    for (const opt of poll.options) {
      const votes = pollCounts?.get(opt.id) || 0;
      const percentage = totalVotes > 0 ? Math.round((votes / totalVotes) * 100) : 0;
      tallies[opt.id] = { optionId: opt.id, votes, percentage };
    }

    summaries[poll.id] = {
      pollId: poll.id,
      totalVotes,
      userVoteOptionId: userVotes.get(poll.id) ?? null,
      tallies,
    };
  }

  return summaries;
}

function getDemoVoteRows(): RawPollVoteRow[] {
  const votes = getDemoPollVotes();
  return Object.entries(votes).map(([poll_id, option_id]) => ({
    poll_id,
    option_id,
    user_id: DEMO_USER_ID,
  }));
}

/**
 * Lee los votos reales de todos los usuarios en `radar_poll_votes` y calcula
 * los porcentajes exactos en tiempo real por encuesta y opción.
 */
export async function fetchAllPollsSummary(
  currentUserId: string | null
): Promise<Record<string, PollVoteSummary>> {
  let baseRows: RawPollVoteRow[] = [];

  if (supabase) {
    const { data, error } = await supabase
      .from('radar_poll_votes')
      .select('poll_id, option_id, user_id');

    if (!error && data) {
      baseRows = data as RawPollVoteRow[];
    }
  }

  if (currentUserId === DEMO_USER_ID) {
    baseRows = [...baseRows, ...getDemoVoteRows()];
  }

  return aggregatePollVotes(baseRows, currentUserId);
}

/**
 * Registra o actualiza el voto del usuario autenticado (1 voto por encuesta,
 * con posibilidad de cambiar de opción al hacer clic en otro nominado).
 */
export async function castPollVote(
  user: User,
  pollId: string,
  optionId: string
): Promise<Record<string, PollVoteSummary>> {
  const pollExists = COMMUNITY_POLLS.find(
    (poll) => poll.id === pollId && poll.options.some((opt) => opt.id === optionId)
  );
  if (!pollExists) {
    throw new Error('Encuesta u opción no válida.');
  }

  if (isDemoUser(user)) {
    setDemoPollVote(pollId, optionId);
    return fetchAllPollsSummary(user.id);
  }

  if (!supabase) {
    throw new Error('Supabase no configurado.');
  }

  const { error } = await supabase.from('radar_poll_votes').upsert(
    {
      user_id: user.id,
      poll_id: pollId,
      option_id: optionId,
      updated_at: new Date().toISOString(),
    },
    { onConflict: 'user_id,poll_id' }
  );

  if (error) {
    throw new Error(
      'No se pudo registrar tu voto todavía. Verifica que la tabla radar_poll_votes esté creada en Supabase.'
    );
  }

  return fetchAllPollsSummary(user.id);
}
