import { ChevronRight, Vote } from 'lucide-react';
import { COMMUNITY_POLLS } from '../data/pollsCatalog';
import { AnimeSeries, PollVoteSummary } from '../types/series';
import { PollCard } from './PollCard';

interface HomePollsSectionProps {
  allPool: AnimeSeries[];
  extraCoversByMalId: Record<number, string>;
  pollSummaries: Record<string, PollVoteSummary>;
  votingPollId: string | null;
  votingOptionId: string | null;
  pollError: string | null;
  onVote: (pollId: string, optionId: string) => void;
  onExploreMorePolls: () => void;
}

export function HomePollsSection({
  allPool,
  extraCoversByMalId,
  pollSummaries,
  votingPollId,
  votingOptionId,
  pollError,
  onVote,
  onExploreMorePolls,
}: HomePollsSectionProps) {
  const featuredPolls = COMMUNITY_POLLS.filter((poll) => poll.featuredOnHome).slice(0, 2);

  if (featuredPolls.length === 0) return null;

  return (
    <section
      aria-labelledby="home-polls-heading"
      className="mx-auto max-w-[1440px] px-4 sm:px-6 lg:px-10"
    >
      <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2.5 min-w-0">
          <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-[#7C3AED]/15 text-[#C084FC]">
            <Vote className="h-4 w-4" />
          </span>
          <h2
            id="home-polls-heading"
            className="font-display text-lg sm:text-xl lg:text-2xl font-bold tracking-tight text-white"
          >
            Votaciones de la Comunidad • ¡Elige a los mejores!
          </h2>
        </div>

        <button
          type="button"
          onClick={onExploreMorePolls}
          className="inline-flex min-h-[38px] shrink-0 items-center gap-1.5 rounded-lg border border-[#7C3AED]/60 bg-[#7C3AED]/15 px-3.5 text-xs font-semibold text-[#E9D5FF] transition-colors hover:bg-[#7C3AED] hover:text-white whitespace-nowrap"
        >
          <span>Explorar más encuestas</span>
          <ChevronRight className="h-3.5 w-3.5 shrink-0" />
        </button>
      </div>

      {pollError && (
        <div className="mb-4 rounded-xl border border-rose-500/40 bg-rose-500/10 p-3 text-xs text-rose-200">
          {pollError}
        </div>
      )}

      {/* 2 encuestas lado a lado en escritorio, deslizables horizontalmente en móvil */}
      <div className="flex gap-4 overflow-x-auto snap-x snap-mandatory pb-2 no-scrollbar lg:grid lg:grid-cols-2 lg:gap-5 lg:overflow-visible lg:pb-0">
        {featuredPolls.map((poll) => (
          <div key={poll.id} className="w-[88vw] max-w-[460px] shrink-0 snap-start lg:w-auto lg:max-w-none">
            <PollCard
              poll={poll}
              summary={pollSummaries[poll.id]}
              allPool={allPool}
              extraCoversByMalId={extraCoversByMalId}
              variant="home"
              votingPollId={votingPollId}
              votingOptionId={votingOptionId}
              onVote={onVote}
            />
          </div>
        ))}
      </div>
    </section>
  );
}
