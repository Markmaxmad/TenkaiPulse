export function SeriesCardSkeleton({
  variant = 'grid',
  count = 6,
}: {
  variant?: 'grid' | 'list' | 'carousel';
  count?: number;
}) {
  const items = Array.from({ length: count });

  if (variant === 'list') {
    return (
      <div className="space-y-2.5" aria-hidden="true">
        {items.map((_, idx) => (
          <div
            key={idx}
            className="flex items-center gap-3.5 sm:gap-4 rounded-2xl border border-white/[0.06] bg-[#13141A] p-3 sm:p-3.5 animate-pulse"
          >
            <div className="aspect-[2/3] w-14 sm:w-16 shrink-0 rounded-xl bg-[#23252B]" />
            <div className="flex-1 space-y-2">
              <div className="h-3 w-1/4 rounded bg-[#23252B]" />
              <div className="h-4 w-2/3 rounded bg-[#23252B]" />
              <div className="h-3 w-1/3 rounded bg-[#23252B]" />
            </div>
            <div className="h-9 w-9 rounded-xl bg-[#23252B]" />
          </div>
        ))}
      </div>
    );
  }

  return (
    <div
      aria-hidden="true"
      className={
        variant === 'carousel'
          ? 'flex gap-3.5 sm:gap-4 overflow-hidden'
          : 'grid grid-cols-2 gap-3.5 sm:grid-cols-3 sm:gap-4 md:grid-cols-4 lg:grid-cols-5 lg:gap-5 xl:grid-cols-6'
      }
    >
      {items.map((_, idx) => (
        <div
          key={idx}
          className={`flex flex-col overflow-hidden rounded-2xl border border-white/[0.06] bg-[#13141A] animate-pulse ${
            variant === 'carousel'
              ? 'w-[156px] sm:w-[186px] lg:w-[206px] shrink-0'
              : 'w-full'
          }`}
        >
          <div className="aspect-[2/3] w-full bg-[#23252B]" />
          <div className="p-3 sm:p-3.5 space-y-2">
            <div className="h-4 w-5/6 rounded bg-[#23252B]" />
            <div className="h-3 w-1/2 rounded bg-[#23252B]" />
          </div>
        </div>
      ))}
    </div>
  );
}
