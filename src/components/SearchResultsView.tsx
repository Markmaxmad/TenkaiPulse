import { FormEvent, useEffect, useMemo, useState } from 'react';
import { ArrowLeft, Search, X } from 'lucide-react';
import { AnimeSeries } from '../types/series';
import { RadarLoaderInline } from './RadarIntro';
import { SeriesCard } from './SeriesCard';

interface SearchResultsViewProps {
  query: string;
  results: AnimeSeries[];
  isSearching: boolean;
  nowMs: number;
  onSubmitQuery: (nextQuery: string) => void;
  onSelectSeries: (series: AnimeSeries) => void;
  onBackHome: () => void;
}

type SearchResultFilter = 'all' | 'releasing' | 'finished' | 'curated';

const QUICK_SUGGESTIONS = ['One', 'Solo Leveling', 'Jujutsu', 'Frieren', 'Dandadan', 'Dragon Ball'];

export function SearchResultsView({
  query,
  results,
  isSearching,
  nowMs,
  onSubmitQuery,
  onSelectSeries,
  onBackHome,
}: SearchResultsViewProps) {
  const [draftQuery, setDraftQuery] = useState(query);
  const [statusFilter, setStatusFilter] = useState<SearchResultFilter>('all');

  useEffect(() => {
    setDraftQuery(query);
  }, [query]);

  const filteredResults = useMemo(() => {
    switch (statusFilter) {
      case 'releasing':
        return results.filter((s) => s.status === 'RELEASING');
      case 'finished':
        return results.filter((s) => s.status === 'FINISHED');
      case 'curated':
        return results.filter((s) => s.isCurated);
      default:
        return results;
    }
  }, [results, statusFilter]);

  const handleFormSubmit = (e: FormEvent) => {
    e.preventDefault();
    const cleaned = draftQuery.trim();
    if (!cleaned) return;
    onSubmitQuery(cleaned);
  };

  const trimmed = query.trim();

  return (
    <section className="mx-auto max-w-[1440px] px-4 pt-24 pb-12 sm:px-6 lg:px-8">
      {/* Cabecera de la página de resultados */}
      <div className="mb-6 flex flex-wrap items-start justify-between gap-4 border-b border-white/[0.07] pb-6">
        <div className="space-y-1.5">
          <h1 className="font-display text-2xl sm:text-3xl font-bold tracking-tight text-white [text-wrap:balance]">
            {trimmed ? (
              <>
                Resultados para <span className="text-[#C084FC]">«{trimmed}»</span>
              </>
            ) : (
              'Buscador de Anime y Manga'
            )}
          </h1>
          <p className="font-mono text-xs text-zinc-400 tabular-nums">
            {isSearching && results.length === 0
              ? 'Escaneando catálogo en vivo...'
              : `${filteredResults.length} ${
                  filteredResults.length === 1 ? 'obra encontrada' : 'obras encontradas'
                }`}
          </p>
        </div>

        <button
          type="button"
          onClick={onBackHome}
          className="inline-flex min-h-[42px] items-center gap-2 rounded-lg border border-white/[0.08] bg-[#141519] px-3.5 py-2 text-xs font-medium text-zinc-200 transition-colors hover:border-[#9333EA]/60 hover:bg-[#23252B] hover:text-white whitespace-nowrap shrink-0"
        >
          <ArrowLeft className="h-3.5 w-3.5" />
          <span>Volver al Inicio</span>
        </button>
      </div>

      {/* Buscador refinado dentro de la página de resultados */}
      <form
        onSubmit={handleFormSubmit}
        className="mb-6 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between"
      >
        <div className="flex flex-1 items-center gap-2 rounded-xl border border-zinc-700/80 bg-[#141519] px-3.5 py-1.5 focus-within:border-[#9333EA]">
          <Search className="h-4 w-4 shrink-0 text-zinc-400" />
          <input
            type="text"
            value={draftQuery}
            onChange={(e) => setDraftQuery(e.target.value)}
            placeholder="Escribe un título o palabra clave (ej. One, Naruto, Titán)..."
            aria-label="Refinar búsqueda de anime"
            className="min-h-[40px] w-full bg-transparent text-sm sm:text-base text-white placeholder:text-zinc-500 focus:outline-none"
          />
          {draftQuery.length > 0 && (
            <button
              type="button"
              onClick={() => setDraftQuery('')}
              aria-label="Limpiar término"
              className="flex h-8 w-8 shrink-0 items-center justify-center rounded-md text-zinc-400 hover:bg-[#23252B] hover:text-white"
            >
              <X className="h-4 w-4" />
            </button>
          )}
          <button
            type="submit"
            className="inline-flex min-h-[38px] shrink-0 items-center gap-1.5 rounded-lg bg-[#7C3AED] px-4 text-xs sm:text-sm font-semibold text-white transition-colors hover:bg-[#9333EA] whitespace-nowrap"
          >
            <Search className="h-3.5 w-3.5" />
            <span>Buscar</span>
          </button>
        </div>

        {/* Filtros interactivos por estado */}
        {results.length > 0 && (
          <div
            role="group"
            aria-label="Filtrar resultados"
            className="flex flex-wrap items-center gap-1 rounded-xl border border-white/[0.07] bg-[#141519] p-1"
          >
            {(
              [
                { id: 'all', label: 'Todos' },
                { id: 'releasing', label: 'En Emisión' },
                { id: 'finished', label: 'Finalizados' },
                { id: 'curated', label: 'Guía Manga' },
              ] as const
            ).map((tab) => {
              const active = statusFilter === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setStatusFilter(tab.id)}
                  className={`min-h-[34px] rounded-lg px-3 text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
                    active
                      ? 'bg-[#7C3AED] text-white'
                      : 'text-zinc-400 hover:bg-[#23252B] hover:text-white'
                  }`}
                >
                  {tab.label}
                </button>
              );
            })}
          </div>
        )}
      </form>

      {/* Estado de carga radar centrado o grilla de resultados */}
      {isSearching && results.length === 0 ? (
        <RadarLoaderInline label={`Buscando obras relacionadas con «${trimmed}»...`} />
      ) : filteredResults.length === 0 ? (
        <div className="rounded-2xl border border-[#27272A] bg-[#141519] px-6 py-12 text-center">
          <p className="font-display text-lg font-bold text-white">
            {trimmed
              ? `No encontramos obras para «${trimmed}» con este filtro`
              : 'Escribe una palabra clave para explorar el catálogo'}
          </p>
          <p className="mx-auto mt-1.5 max-w-md text-xs sm:text-sm text-zinc-400">
            Prueba con palabras clave cortas como «One», el título en japonés o el nombre del manga.
          </p>

          <div className="mt-5 flex flex-wrap items-center justify-center gap-2">
            {QUICK_SUGGESTIONS.map((term) => (
              <button
                key={term}
                type="button"
                onClick={() => {
                  setStatusFilter('all');
                  setDraftQuery(term);
                  onSubmitQuery(term);
                }}
                className="min-h-[36px] rounded-lg border border-zinc-700 bg-[#08080A] px-3 text-xs font-medium text-zinc-200 transition-colors hover:border-[#9333EA] hover:text-white"
              >
                {term}
              </button>
            ))}
          </div>
        </div>
      ) : (
        <div className="grid grid-cols-2 gap-3.5 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 xl:grid-cols-6 sm:gap-5">
          {filteredResults.map((series) => (
            <SeriesCard
              key={series.id}
              series={series}
              nowMs={nowMs}
              variant="grid"
              showCountdown
              onOpenDetail={onSelectSeries}
            />
          ))}
        </div>
      )}
    </section>
  );
}
