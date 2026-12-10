import { useState } from 'react';
import { Check, Loader2 } from 'lucide-react';
import { motion } from 'motion/react';
import {
  AnimeSeries,
  CommunityPoll,
  PollVoteSummary,
} from '../types/series';
import { CoverImage } from './CoverImage';

interface PollCardProps {
  poll: CommunityPoll;
  summary?: PollVoteSummary;
  allPool: AnimeSeries[];
  extraCoversByMalId: Record<number, string>;
  variant?: 'full' | 'home' | 'sidebar';
  highlightMalId?: number;
  votingPollId: string | null;
  votingOptionId: string | null;
  onVote: (pollId: string, optionId: string) => void;
  footerAction?: React.ReactNode;
}

export function PollCard({
  poll,
  summary,
  allPool,
  extraCoversByMalId,
  variant = 'full',
  highlightMalId,
  votingPollId,
  votingOptionId,
  onVote,
  footerAction,
}: PollCardProps) {
  const [peekResults, setPeekResults] = useState(false);

  const totalVotes = summary?.totalVotes ?? 0;
  const userVoteOptionId = summary?.userVoteOptionId ?? null;
  const hasVoted = Boolean(userVoteOptionId);
  const showResults = hasVoted || peekResults;
  const isPollBusy = votingPollId === poll.id;

  const resolveCoverUrl = (animeMalId: number, seriesId?: string): string | undefined => {
    const matched = allPool.find(
      (item) =>
        item.animeMalId === animeMalId ||
        item.aniListId === animeMalId ||
        (seriesId && item.id === seriesId)
    );
    return matched?.coverUrl || extraCoversByMalId[animeMalId];
  };

  const isSidebar = variant === 'sidebar';
  const isHome = variant === 'home';

  return (
    <article
      aria-labelledby={`poll-title-${poll.id}`}
      className={`flex flex-col justify-between rounded-xl border border-[#27272A] bg-[#141519] ${
        isSidebar ? 'p-4' : 'p-5 sm:p-6'
      }`}
    >
      <div>
        {/* Cabecera limpia sin píldoras decorativas */}
        <div className="space-y-1.5 border-b border-zinc-800/90 pb-3.5">
          <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-zinc-400">
            <div className="flex items-center gap-2">
              <span className="font-semibold text-[#C084FC]">{poll.category}</span>
              <span aria-hidden="true">·</span>
              <span className="font-mono tabular-nums">
                {totalVotes === 1 ? '1 voto' : `${totalVotes.toLocaleString('es-ES')} votos`}
              </span>
            </div>

            {!hasVoted && totalVotes > 0 && !isSidebar && (
              <button
                type="button"
                onClick={() => setPeekResults((prev) => !prev)}
                className="text-[11px] font-medium text-zinc-400 transition-colors hover:text-white"
              >
                {peekResults ? 'Ocultar porcentajes' : 'Ver resultados'}
              </button>
            )}
          </div>

          <h3
            id={`poll-title-${poll.id}`}
            className={`font-display font-bold text-white leading-snug ${
              isSidebar ? 'text-sm sm:text-base' : 'text-lg sm:text-xl'
            }`}
          >
            {poll.title}
          </h3>

          {!isSidebar && (
            <p className="text-xs sm:text-sm text-zinc-400 leading-relaxed">
              {poll.description}
            </p>
          )}
        </div>

        {/* Lista de nominados */}
        <div className={`mt-3.5 ${isSidebar ? 'space-y-2' : 'space-y-2.5'}`}>
          {poll.options.map((option) => {
            const tally = summary?.tallies[option.id];
            const votes = tally?.votes ?? 0;
            const percentage = tally?.percentage ?? 0;
            const isSelected = userVoteOptionId === option.id;
            const isThisOptionBusy = isPollBusy && votingOptionId === option.id;
            const isHighlightedAnime =
              highlightMalId !== undefined && option.animeMalId === highlightMalId;
            const coverUrl = resolveCoverUrl(option.animeMalId, option.seriesId);

            return (
              <button
                key={option.id}
                type="button"
                disabled={isPollBusy}
                aria-pressed={isSelected}
                onClick={() => onVote(poll.id, option.id)}
                className={`group relative w-full overflow-hidden rounded-xl border text-left transition-colors duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#9333EA] disabled:cursor-wait ${
                  isSelected
                    ? 'border-[#9333EA] bg-[#1C1629]'
                    : isHighlightedAnime
                    ? 'border-[#7C3AED]/45 bg-[#191822] hover:border-[#9333EA] hover:bg-[#23252B]'
                    : 'border-zinc-800/90 bg-[#08080A]/75 hover:border-zinc-700 hover:bg-[#23252B]/70'
                }`}
              >
                {/* Barra animada de porcentaje en morado (#9333EA) */}
                {showResults && (
                  <motion.div
                    aria-hidden="true"
                    initial={{ scaleX: 0 }}
                    animate={{ scaleX: Math.max(0.02, percentage / 100) }}
                    transition={{ duration: 0.45, ease: [0.16, 1, 0.3, 1] }}
                    style={{ originX: 0 }}
                    className={`pointer-events-none absolute inset-y-0 left-0 w-full ${
                      isSelected ? 'bg-[#9333EA]/30' : 'bg-[#7C3AED]/15'
                    }`}
                  />
                )}

                <div
                  className={`relative z-10 flex items-center justify-between gap-2.5 ${
                    isSidebar ? 'px-2.5 py-2' : isHome ? 'px-3 py-2.5' : 'px-3 py-2.5 sm:px-3.5'
                  }`}
                >
                  <div className="flex min-w-0 flex-1 items-center gap-2.5 sm:gap-3">
                    <div
                      className={`aspect-[2/3] shrink-0 overflow-hidden rounded-md border border-white/10 bg-zinc-900 ${
                        isSidebar ? 'w-9' : isHome ? 'w-10' : 'w-11 sm:w-12'
                      }`}
                    >
                      <CoverImage
                        src={coverUrl}
                        alt={option.label}
                        title={option.label}
                        className="h-full w-full"
                      />
                    </div>

                    <div className="min-w-0 flex-1">
                      <p
                        className={`font-display font-bold text-white truncate ${
                          isSidebar ? 'text-xs' : 'text-sm'
                        }`}
                      >
                        {option.label}
                      </p>

                      {option.subtitle && !isSidebar && (
                        <p className="mt-0.5 text-[11px] text-zinc-400 truncate">
                          {option.subtitle}
                        </p>
                      )}

                      {showResults && (
                        <div className="mt-1 flex items-center gap-2 text-[11px] text-zinc-300 tabular-nums">
                          <span className="font-mono font-bold text-[#C084FC]">
                            {percentage}%
                          </span>
                          <span aria-hidden="true" className="text-zinc-600">
                            ·
                          </span>
                          <span className="font-mono text-zinc-400">
                            {votes === 1 ? '1 voto' : `${votes} votos`}
                          </span>
                        </div>
                      )}
                    </div>
                  </div>

                  {/* Acción Votar o Insignia ✓ Tu voto */}
                  <div className="shrink-0">
                    {isThisOptionBusy ? (
                      <span className="inline-flex min-h-[34px] items-center justify-center rounded-lg bg-[#7C3AED]/30 px-2.5 text-xs font-semibold text-white">
                        <Loader2 className="h-3.5 w-3.5 animate-spin" />
                      </span>
                    ) : isSelected ? (
                      <span className="inline-flex min-h-[32px] items-center gap-1 rounded-lg bg-[#9333EA] px-2.5 py-1 text-[11px] font-bold text-white whitespace-nowrap shadow-sm shadow-[#9333EA]/30">
                        <Check className="h-3 w-3 shrink-0" />
                        <span>Tu voto</span>
                      </span>
                    ) : (
                      <span
                        className={`inline-flex min-h-[32px] items-center justify-center rounded-lg border px-2.5 py-1 text-[11px] font-semibold transition-colors whitespace-nowrap ${
                          hasVoted
                            ? 'border-zinc-700/80 bg-[#141519]/90 text-zinc-300 group-hover:border-[#9333EA] group-hover:text-white'
                            : 'border-[#7C3AED]/70 bg-[#7C3AED]/15 text-[#E9D5FF] group-hover:bg-[#7C3AED] group-hover:text-white'
                        }`}
                      >
                        {hasVoted ? 'Cambiar' : 'Votar'}
                      </span>
                    )}
                  </div>
                </div>
              </button>
            );
          })}
        </div>
      </div>

      {/* Pie opcional de tarjeta */}
      {(footerAction || hasVoted) && (
        <div className="mt-4 flex flex-wrap items-center justify-between gap-2 border-t border-zinc-800/80 pt-3 text-[11px] text-zinc-400">
          <span>
            {hasVoted
              ? 'Puedes cambiar tu voto haciendo clic en otra opción.'
              : 'Haz clic en tu favorito para registrar tu voto.'}
          </span>
          {footerAction}
        </div>
      )}
    </article>
  );
}
