import { ExternalLink, Loader2, Tv } from 'lucide-react';
import { ExternalStreamingLink, StreamingPlatform } from '../types/series';

interface PlatformBadgesProps {
  platforms: StreamingPlatform[];
  externalLinks?: ExternalStreamingLink[];
  loading?: boolean;
  titleLabel?: string;
  seasonsSummary?: string;
  variant?: 'card' | 'inline';
}

function PlatformLogo({
  platform,
  className = 'h-4 w-4 shrink-0',
}: {
  platform: StreamingPlatform;
  className?: string;
}) {
  switch (platform) {
    case 'Crunchyroll':
      return (
        <svg viewBox="0 0 24 24" className={className} aria-hidden="true">
          <circle cx="12" cy="12" r="10" fill="#F47521" />
          <circle cx="13.5" cy="11.5" r="5" fill="#08080A" />
          <circle cx="14.7" cy="10.3" r="1.8" fill="#F47521" />
        </svg>
      );
    case 'Netflix':
      return (
        <svg viewBox="0 0 24 24" className={className} aria-hidden="true">
          <rect x="2" y="2" width="20" height="20" rx="4" fill="#141414" />
          <path d="M7 19V5h2.6l4.8 9.2V5H17v14h-2.5L9.6 9.6V19H7Z" fill="#E50914" />
        </svg>
      );
    case 'Prime Video':
      return (
        <svg viewBox="0 0 24 24" className={className} aria-hidden="true">
          <rect x="2" y="2" width="20" height="20" rx="4" fill="#00A8E1" />
          <path
            d="M6.5 13.5c3.2 2.4 7.8 2.4 11 0"
            stroke="#FFFFFF"
            strokeWidth="2"
            strokeLinecap="round"
            fill="none"
          />
          <path d="M16.2 12.2l2.1.6-.6 2.1" stroke="#FFFFFF" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" fill="none" />
        </svg>
      );
    case 'Disney+':
      return (
        <svg viewBox="0 0 24 24" className={className} aria-hidden="true">
          <rect x="2" y="2" width="20" height="20" rx="4" fill="#06224A" />
          <path
            d="M5.5 11.5C8 7 15.5 6.5 18.5 11"
            stroke="#38BDF8"
            strokeWidth="1.8"
            strokeLinecap="round"
            fill="none"
          />
          <path d="M12 11.5v5M9.5 14h5" stroke="#FFFFFF" strokeWidth="2" strokeLinecap="round" />
        </svg>
      );
    case 'Max':
      return (
        <svg viewBox="0 0 24 24" className={className} aria-hidden="true">
          <rect x="2" y="2" width="20" height="20" rx="4" fill="#002BE7" />
          <circle cx="12" cy="12" r="4.5" stroke="#FFFFFF" strokeWidth="2.2" fill="none" />
          <circle cx="12" cy="12" r="1.4" fill="#FFFFFF" />
        </svg>
      );
    case 'HIDIVE':
      return (
        <svg viewBox="0 0 24 24" className={className} aria-hidden="true">
          <rect x="2" y="2" width="20" height="20" rx="4" fill="#00AEF0" />
          <path d="M8 7v10M16 7v10M8 12h8" stroke="#08080A" strokeWidth="2.4" strokeLinecap="round" />
        </svg>
      );
    case 'Hulu':
      return (
        <svg viewBox="0 0 24 24" className={className} aria-hidden="true">
          <rect x="2" y="2" width="20" height="20" rx="4" fill="#1CE783" />
          <path
            d="M8.5 6.5v11M8.5 12.5c0-1.4 1.2-2.2 2.8-2.2 1.7 0 2.7 1 2.7 2.5v4.7"
            stroke="#08080A"
            strokeWidth="2.3"
            strokeLinecap="round"
            fill="none"
          />
        </svg>
      );
  }
}

export function PlatformBadges({
  platforms,
  externalLinks = [],
  loading = false,
  titleLabel = 'TRANSMISIÓN',
  seasonsSummary,
  variant = 'card',
}: PlatformBadgesProps) {
  const findUrlForPlatform = (platform: StreamingPlatform): string | undefined => {
    const match = externalLinks.find((l) => l.platform === platform);
    return match?.url;
  };

  if (variant === 'inline') {
    return (
      <div className="flex min-w-0 items-start gap-2 lg:shrink-0 lg:items-center lg:justify-end">
        <span className="flex h-6 w-[76px] shrink-0 items-center text-[9px] sm:text-[10px] font-bold uppercase tracking-wider text-zinc-400 whitespace-nowrap lg:w-auto">
          {titleLabel}
        </span>

        <div className="flex min-w-0 flex-wrap items-center gap-1 sm:gap-1.5 lg:flex-nowrap lg:overflow-x-auto lg:scrollbar-none">
          {loading && <Loader2 className="h-3 w-3 animate-spin text-[#9333EA] shrink-0" />}

          {platforms.length > 0 ? (
            platforms.map((platform) => {
              const url = findUrlForPlatform(platform);
              if (url) {
                return (
                  <a
                    key={platform}
                    href={url}
                    target="_blank"
                    rel="noopener noreferrer"
                    title={`Ver en ${platform}`}
                    className="inline-flex h-6 shrink-0 items-center gap-1 rounded-md border border-white/15 bg-[#141519] px-2 text-[10px] sm:text-[11px] font-semibold leading-none text-zinc-100 transition-colors hover:border-[#9333EA] hover:bg-[#1e1b29] hover:text-white whitespace-nowrap"
                  >
                    <PlatformLogo platform={platform} className="h-3 w-3 lg:h-3.5 lg:w-3.5 shrink-0" />
                    <span>{platform}</span>
                    <ExternalLink className="h-2.5 w-2.5 text-[#C084FC] opacity-80" />
                  </a>
                );
              }
              return (
                <div
                  key={platform}
                  className="inline-flex h-6 shrink-0 select-none items-center gap-1 rounded-md border border-white/10 bg-[#141519] px-2 text-[10px] sm:text-[11px] font-semibold leading-none text-zinc-100 whitespace-nowrap"
                >
                  <PlatformLogo platform={platform} className="h-3 w-3 lg:h-3.5 lg:w-3.5 shrink-0" />
                  <span>{platform}</span>
                </div>
              );
            })
          ) : loading ? (
            <span className="inline-flex h-6 shrink-0 items-center text-[10px] sm:text-[11px] text-zinc-400 whitespace-nowrap">
              Detectando...
            </span>
          ) : (
            <span className="inline-flex h-6 shrink-0 items-center rounded-md border border-white/[0.08] bg-[#141519] px-2 text-[10px] sm:text-[11px] font-medium leading-none text-zinc-400 whitespace-nowrap">
              Por confirmar
            </span>
          )}

          {seasonsSummary && (
            <span className="inline-flex h-6 shrink-0 items-center gap-1.5 font-mono text-[10px] sm:text-[11px] text-zinc-400 tabular-nums whitespace-nowrap">
              <span aria-hidden="true" className="text-zinc-600">•</span>
              <span>{seasonsSummary}</span>
            </span>
          )}
        </div>
      </div>
    );
  }

  return (
    <div className="rounded-xl border border-[#27272A] bg-[#141519] p-4 sm:p-5">
      <div className="mb-3 flex items-center justify-between gap-2">
        <h3 className="flex items-center gap-2 font-display text-xs font-bold tracking-wider text-zinc-400">
          <Tv className="h-4 w-4 text-[#9333EA]" />
          <span>{titleLabel}</span>
        </h3>
        {loading && <Loader2 className="h-3.5 w-3.5 animate-spin text-[#9333EA]" />}
      </div>

      {platforms.length > 0 ? (
        <div className="flex flex-wrap gap-2">
          {platforms.map((platform) => {
            const url = findUrlForPlatform(platform);
            if (url) {
              return (
                <a
                  key={platform}
                  href={url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-2 rounded-lg border border-white/15 bg-[#08080A] px-3 py-2 text-xs font-semibold text-zinc-100 transition-colors hover:border-[#9333EA] hover:text-white"
                >
                  <PlatformLogo platform={platform} />
                  <span>{platform}</span>
                  <ExternalLink className="h-3 w-3 text-[#C084FC]" />
                </a>
              );
            }
            return (
              <div
                key={platform}
                className="inline-flex select-none items-center gap-2 rounded-lg border border-white/[0.08] bg-[#08080A] px-3 py-2 text-xs font-semibold text-zinc-100"
              >
                <PlatformLogo platform={platform} />
                <span>{platform}</span>
              </div>
            );
          })}
        </div>
      ) : loading ? (
        <div className="inline-flex select-none items-center gap-2 rounded-lg border border-white/[0.06] bg-[#08080A] px-3 py-2 text-xs text-zinc-400">
          <span>Detectando plataformas oficiales...</span>
        </div>
      ) : (
        <div className="inline-flex select-none items-center gap-2 rounded-lg border border-white/[0.06] bg-[#08080A] px-3 py-2 text-xs font-medium text-zinc-400">
          <span>Por confirmar plataforma oficial</span>
        </div>
      )}

      {seasonsSummary && (
        <p className="mt-3 border-t border-white/[0.06] pt-2.5 font-mono text-xs text-zinc-300 tabular-nums">
          {seasonsSummary}
        </p>
      )}
    </div>
  );
}
