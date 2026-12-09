import { useEffect, useState } from 'react';
import { ArrowLeft, ListOrdered, Loader2 } from 'lucide-react';
import { fetchAnimeDirectoryAZ } from '../services/anilistApi';
import { AnimeSeries } from '../types/series';
import { SeriesCard } from './SeriesCard';

interface DirectoryAZViewProps {
  baseCatalog: AnimeSeries[];
  nowMs: number;
  onSelectSeries: (series: AnimeSeries) => void;
  onBackHome: () => void;
}

const LETTERS = ['Todos', ...'ABCDEFGHIJKLMNOPQRSTUVWXYZ'.split('')];

export function DirectoryAZView({
  baseCatalog,
  nowMs,
  onSelectSeries,
  onBackHome,
}: DirectoryAZViewProps) {
  const [selectedLetter, setSelectedLetter] = useState('Todos');
  const [items, setItems] = useState<AnimeSeries[]>(() =>
    [...baseCatalog].sort((a, b) => a.title.localeCompare(b.title))
  );
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (selectedLetter === 'Todos') {
      setItems([...baseCatalog].sort((a, b) => a.title.localeCompare(b.title)));
      return;
    }

    const controller = new AbortController();
    setLoading(true);
    fetchAnimeDirectoryAZ(selectedLetter, controller.signal)
      .then((res) => {
        if (!controller.signal.aborted) {
          const filteredLocal = baseCatalog.filter((s) =>
            s.title.toUpperCase().startsWith(selectedLetter)
          );
          const localIds = new Set(filteredLocal.map((l) => l.animeMalId));
          const merged = [
            ...filteredLocal,
            ...res.filter((r) => !localIds.has(r.animeMalId) && r.title.toUpperCase().startsWith(selectedLetter)),
          ].sort((a, b) => a.title.localeCompare(b.title));
          setItems(merged);
          setLoading(false);
        }
      })
      .catch(() => {
        if (!controller.signal.aborted) {
          setItems(
            baseCatalog
              .filter((s) => s.title.toUpperCase().startsWith(selectedLetter))
              .sort((a, b) => a.title.localeCompare(b.title))
          );
          setLoading(false);
        }
      });

    return () => controller.abort();
  }, [selectedLetter, baseCatalog]);

  return (
    <section className="mx-auto max-w-[1440px] px-4 pt-24 pb-12 sm:px-6 lg:px-8">
      <div className="mb-6 flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-2.5">
          <ListOrdered className="h-5 w-5 text-[#9333EA]" />
          <h1 className="font-display text-2xl sm:text-3xl font-bold text-white">
            Directorio Completo (A-Z)
          </h1>
        </div>

        <button
          type="button"
          onClick={onBackHome}
          className="inline-flex min-h-[44px] items-center gap-2 rounded-lg bg-[#121216] px-3.5 py-2 text-xs font-medium text-zinc-200 transition-colors hover:bg-[#23252B] hover:text-white"
        >
          <ArrowLeft className="h-3.5 w-3.5" />
          <span>Volver al Inicio</span>
        </button>
      </div>

      {/* Barra A-Z */}
      <div className="mb-6 flex flex-wrap gap-1.5">
        {LETTERS.map((letter) => {
          const isSelected = selectedLetter === letter;
          return (
            <button
              key={letter}
              type="button"
              onClick={() => setSelectedLetter(letter)}
              className={`min-h-[36px] min-w-[36px] rounded px-2.5 py-1.5 font-mono text-xs font-semibold transition-colors ${
                isSelected
                  ? 'bg-[#9333EA] text-white'
                  : 'bg-[#121216] text-zinc-300 hover:bg-[#23252B] hover:text-white'
              }`}
            >
              {letter}
            </button>
          );
        })}
      </div>

      {loading ? (
        <div className="flex items-center gap-2.5 py-16 text-zinc-400">
          <Loader2 className="h-5 w-5 animate-spin text-[#9333EA]" />
          <span className="text-sm">Consultando directorio en AniList...</span>
        </div>
      ) : items.length === 0 ? (
        <p className="py-16 text-center text-sm text-zinc-400">
          No hay títulos registrados que inicien con “{selectedLetter}”.
        </p>
      ) : (
        <div className="grid grid-cols-2 gap-3.5 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 xl:grid-cols-6 sm:gap-5">
          {items.map((series) => (
            <SeriesCard
              key={series.id}
              series={series}
              nowMs={nowMs}
              variant="grid"
              showCountdown={series.status === 'RELEASING'}
              onOpenDetail={onSelectSeries}
            />
          ))}
        </div>
      )}
    </section>
  );
}
