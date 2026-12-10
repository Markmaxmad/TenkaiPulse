import { useMemo, useState } from 'react';
import { User } from '@supabase/supabase-js';
import { ArrowLeft, LogIn, Vote } from 'lucide-react';
import { COMMUNITY_POLLS, POLL_CATEGORIES } from '../data/pollsCatalog';
import { AnimeSeries, CommunityPoll, PollVoteSummary } from '../types/series';
import { PollCard } from './PollCard';
import { RadarLoaderInline } from './RadarIntro';

interface PollsPageViewProps {
  user: User | null;
  allPool: AnimeSeries[];
  extraCoversByMalId: Record<number, string>;
  pollSummaries: Record<string, PollVoteSummary>;
  loadingPolls: boolean;
  votingPollId: string | null;
  votingOptionId: string | null;
  pollError: string | null;
  onVote: (pollId: string, optionId: string) => void;
  onRequireAuth: (message: string) => void;
  onBackHome: () => void;
}

export function PollsPageView({
  user,
  allPool,
  extraCoversByMalId,
  pollSummaries,
  loadingPolls,
  votingPollId,
  votingOptionId,
  pollError,
  onVote,
  onRequireAuth,
  onBackHome,
}: PollsPageViewProps) {
  const [selectedCategory, setSelectedCategory] = useState<'Todas' | CommunityPoll['category']>('Todas');

  const filteredPolls = useMemo(() => {
    if (selectedCategory === 'Todas') return COMMUNITY_POLLS;
    return COMMUNITY_POLLS.filter((poll) => poll.category === selectedCategory);
  }, [selectedCategory]);

  const totalCommunityVotes = useMemo(() => {
    return Object.values(pollSummaries).reduce((acc, s) => acc + s.totalVotes, 0);
  }, [pollSummaries]);

  return (
    <section className="mx-auto max-w-[1440px] px-4 pt-24 pb-10 sm:px-6 lg:px-8">
      {/* Cabecera de página */}
      <div className="mb-6 flex flex-col gap-4 border-b border-zinc-800 pb-6 sm:flex-row sm:items-end sm:justify-between">
        <div className="space-y-1.5">
          <div className="flex items-center gap-2 text-xs text-zinc-400">
            <Vote className="h-3.5 w-3.5 text-[#9333EA]" />
            <span className="font-semibold text-[#C084FC]">Encuestas de la Comunidad</span>
            <span aria-hidden="true">·</span>
            <span className="font-mono tabular-nums">
              {COMMUNITY_POLLS.length} categorías activas
            </span>
            <span aria-hidden="true">·</span>
            <span className="font-mono tabular-nums">
              {totalCommunityVotes.toLocaleString('es-ES')} votos totales
            </span>
          </div>

          <h1 className="font-display text-2xl sm:text-3xl font-extrabold tracking-tight text-white">
            Votaciones de la Comunidad
          </h1>
          <p className="max-w-2xl text-xs sm:text-sm text-zinc-400 leading-relaxed">
            Elige a los mejores exponentes de cada género, personaje y apartado técnico. Un voto por encuesta con resultados calculados en vivo.
          </p>
        </div>

        <button
          type="button"
          onClick={onBackHome}
          className="inline-flex min-h-[44px] shrink-0 items-center gap-2 self-start rounded-lg bg-[#141519] border border-[#27272A] px-4 py-2 text-xs font-medium text-zinc-200 transition-colors hover:bg-[#23252B] hover:text-white sm:self-auto"
        >
          <ArrowLeft className="h-3.5 w-3.5" />
          <span>Volver al Inicio</span>
        </button>
      </div>

      {/* Aviso discreto si el usuario no ha iniciado sesión */}
      {!user && (
        <div className="mb-6 flex flex-col gap-3 rounded-xl border border-[#7C3AED]/40 bg-[#141519] p-4 sm:flex-row sm:items-center sm:justify-between">
          <p className="text-xs sm:text-sm text-zinc-300">
            Inicia sesión para registrar tu voto oficial en cada encuesta y desbloquear los resultados en vivo.
          </p>
          <button
            type="button"
            onClick={() =>
              onRequireAuth('Inicia sesión para registrar tu voto en las encuestas de la comunidad.')
            }
            className="inline-flex min-h-[40px] shrink-0 items-center gap-2 rounded-lg bg-[#7C3AED] px-4 text-xs font-semibold text-white transition-colors hover:bg-[#9333EA] whitespace-nowrap"
          >
            <LogIn className="h-3.5 w-3.5" />
            <span>Iniciar sesión para votar</span>
          </button>
        </div>
      )}

      {/* Mensaje de error si la tabla aún no está lista o falla el voto */}
      {pollError && (
        <div className="mb-6 rounded-xl border border-rose-500/40 bg-rose-500/10 p-4 text-xs sm:text-sm text-rose-200">
          {pollError}
        </div>
      )}

      {/* Pestañas interactivas de categoría */}
      <div
        role="tablist"
        aria-label="Filtrar encuestas por categoría"
        className="mb-6 flex items-center gap-1.5 overflow-x-auto pb-1 no-scrollbar"
      >
        {POLL_CATEGORIES.map((category) => {
          const active = selectedCategory === category;
          return (
            <button
              key={category}
              type="button"
              role="tab"
              aria-selected={active}
              onClick={() => setSelectedCategory(category)}
              className={`min-h-[38px] shrink-0 rounded-lg px-3.5 text-xs font-semibold transition-colors whitespace-nowrap ${
                active
                  ? 'bg-[#7C3AED] text-white'
                  : 'border border-zinc-800 bg-[#141519] text-zinc-300 hover:bg-[#23252B] hover:text-white'
              }`}
            >
              {category}
            </button>
          );
        })}
      </div>

      {/* Catálogo de encuestas */}
      {loadingPolls ? (
        <RadarLoaderInline label="Cargando resultados de la comunidad..." />
      ) : (
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
          {filteredPolls.map((poll) => (
            <PollCard
              key={poll.id}
              poll={poll}
              summary={pollSummaries[poll.id]}
              allPool={allPool}
              extraCoversByMalId={extraCoversByMalId}
              variant="full"
              votingPollId={votingPollId}
              votingOptionId={votingOptionId}
              onVote={onVote}
            />
          ))}
        </div>
      )}
    </section>
  );
}
