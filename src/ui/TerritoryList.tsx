import { AlertCircle, SearchX } from 'lucide-react';
import type { TerritoryView } from '../domain/types';
import { TerritoryCard } from './TerritoryCard';

interface TerritoryListProps {
  territories: TerritoryView[];
  isLoading: boolean;
  error: string | null;
  hasActiveFilters: boolean;
  onRetry: () => void;
  onResetFilters: () => void;
  onSelectTerritory: (territory: TerritoryView) => void;
}

export function TerritoryList({
  territories,
  isLoading,
  error,
  hasActiveFilters,
  onRetry,
  onResetFilters,
  onSelectTerritory,
}: TerritoryListProps) {
  if (isLoading) {
    return (
      <div className="space-y-2.5" aria-busy="true" aria-label="Se încarcă teritoriile">
        {Array.from({ length: 8 }).map((_, index) => (
          <div
            key={index}
            className="flex h-[72px] animate-pulse items-center gap-3.5 rounded-2xl border border-slate-200/70 bg-white px-3.5 py-3 dark:border-zinc-800/70 dark:bg-zinc-900/60"
          >
            <div className="h-11 w-12 rounded-xl bg-slate-200/70 dark:bg-zinc-800" />
            <div className="flex-1 space-y-2">
              <div className="h-3.5 w-36 rounded bg-slate-200/70 dark:bg-zinc-800" />
              <div className="h-3 w-52 rounded bg-slate-100 dark:bg-zinc-800/60" />
            </div>
          </div>
        ))}
      </div>
    );
  }

  if (error) {
    return (
      <div className="rounded-2xl border border-rose-500/25 bg-rose-500/8 p-5 text-center dark:bg-rose-500/10">
        <AlertCircle className="mx-auto h-6 w-6 text-rose-500 dark:text-rose-400" />
        <p className="mt-2 text-sm font-medium text-rose-800 dark:text-rose-200">{error}</p>
        <button
          type="button"
          onClick={onRetry}
          className="mt-4 inline-flex h-11 items-center justify-center rounded-xl bg-slate-900 px-4 text-sm font-medium text-white transition-colors hover:bg-slate-800 dark:bg-zinc-100 dark:text-zinc-950 dark:hover:bg-white"
        >
          Reîncearcă
        </button>
      </div>
    );
  }

  if (territories.length === 0) {
    return (
      <div className="rounded-2xl border border-dashed border-slate-300/80 bg-white/60 px-6 py-12 text-center dark:border-zinc-800 dark:bg-zinc-900/40">
        <SearchX className="mx-auto h-7 w-7 text-slate-400 dark:text-zinc-500" />
        <p className="mt-3 text-sm font-medium text-slate-700 dark:text-zinc-200">
          Niciun teritoriu găsit
        </p>
        <p className="mt-1 text-xs text-slate-500 dark:text-zinc-400">
          {hasActiveFilters
            ? 'Încearcă un alt termen de căutare sau schimbă filtrul activ.'
            : 'Nu există teritorii înregistrate în baza de date.'}
        </p>
        {hasActiveFilters && (
          <button
            type="button"
            onClick={onResetFilters}
            className="mt-4 inline-flex h-11 items-center justify-center rounded-xl border border-slate-200 bg-white px-4 text-xs font-medium text-slate-700 transition-colors hover:bg-slate-100 dark:border-zinc-700 dark:bg-zinc-800 dark:text-zinc-200 dark:hover:bg-zinc-700"
          >
            Resetează filtrele
          </button>
        )}
      </div>
    );
  }

  return (
    <div className="space-y-2">
      {territories.map((territory) => (
        <TerritoryCard
          key={territory.id}
          territory={territory}
          onSelect={onSelectTerritory}
        />
      ))}
    </div>
  );
}
