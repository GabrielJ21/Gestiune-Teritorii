import { LogOut, MapPin, Moon, RefreshCw, Search, Sun, X } from 'lucide-react';
import type { StatusCounts, TerritoryFilter } from '../domain/types';
import type { Theme } from './useTheme';

interface HeaderProps {
  searchQuery: string;
  onSearchChange: (value: string) => void;
  activeFilter: TerritoryFilter;
  onFilterChange: (filter: TerritoryFilter) => void;
  counts: StatusCounts;
  theme: Theme;
  onToggleTheme: () => void;
  onRefresh: () => void;
  isRefreshing: boolean;
  onSignOut: () => void;
}

const FILTER_OPTIONS: {
  id: TerritoryFilter;
  label: string;
  dotClass?: string;
}[] = [
  { id: 'ALL', label: 'Toate' },
  { id: 'OVERDUE', label: 'Depășite', dotClass: 'bg-rose-500 dark:bg-rose-400' },
  { id: 'DUE_SOON', label: 'Curând', dotClass: 'bg-amber-500 dark:bg-amber-400' },
  { id: 'ACTIVE', label: 'Active', dotClass: 'bg-emerald-500 dark:bg-emerald-400' },
  { id: 'AVAILABLE', label: 'Libere', dotClass: 'bg-slate-400 dark:bg-zinc-500' },
];

export function Header({
  searchQuery,
  onSearchChange,
  activeFilter,
  onFilterChange,
  counts,
  theme,
  onToggleTheme,
  onRefresh,
  isRefreshing,
  onSignOut,
}: HeaderProps) {
  return (
    <header className="sticky top-0 z-30 border-b border-slate-200/80 bg-slate-50/85 backdrop-blur-md dark:border-zinc-800/80 dark:bg-zinc-950/85">
      <div className="mx-auto max-w-2xl px-4 pb-3 pt-3">
        {/* Top bar */}
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2.5">
            <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-emerald-500/12 text-emerald-600 ring-1 ring-inset ring-emerald-500/20 dark:bg-emerald-500/15 dark:text-emerald-400 dark:ring-emerald-400/25">
              <MapPin className="h-4 w-4" />
            </div>
            <h1 className="text-base font-semibold tracking-tight text-slate-900 dark:text-zinc-50">
              Teritorii
            </h1>
          </div>

          <div className="flex items-center gap-1">
            <button
              type="button"
              onClick={onRefresh}
              disabled={isRefreshing}
              aria-label="Reîmprospătează lista"
              title="Reîmprospătează"
              className="inline-flex h-11 w-11 items-center justify-center rounded-xl text-slate-500 transition-colors hover:bg-slate-200/60 hover:text-slate-900 disabled:opacity-50 dark:text-zinc-400 dark:hover:bg-zinc-800/80 dark:hover:text-zinc-100"
            >
              <RefreshCw className={`h-4 w-4 ${isRefreshing ? 'animate-spin' : ''}`} />
            </button>

            <button
              type="button"
              onClick={onToggleTheme}
              aria-label={
                theme === 'dark' ? 'Comută la tema luminoasă' : 'Comută la tema întunecată'
              }
              title={theme === 'dark' ? 'Mod luminos' : 'Mod întunecat'}
              className="inline-flex h-11 w-11 items-center justify-center rounded-xl text-slate-500 transition-colors hover:bg-slate-200/60 hover:text-slate-900 dark:text-zinc-400 dark:hover:bg-zinc-800/80 dark:hover:text-zinc-100"
            >
              {theme === 'dark' ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
            </button>

            <button
              type="button"
              onClick={onSignOut}
              aria-label="Deconectare"
              title="Deconectare"
              className="inline-flex h-11 w-11 items-center justify-center rounded-xl text-slate-500 transition-colors hover:bg-slate-200/60 hover:text-slate-900 dark:text-zinc-400 dark:hover:bg-zinc-800/80 dark:hover:text-zinc-100"
            >
              <LogOut className="h-4 w-4" />
            </button>
          </div>
        </div>

        {/* Search input */}
        <div className="relative mt-2.5">
          <Search
            className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400 dark:text-zinc-500"
            aria-hidden="true"
          />
          <input
            type="search"
            value={searchQuery}
            onChange={(e) => onSearchChange(e.target.value)}
            placeholder="Caută nr. teritoriu, persoană sau localitate…"
            aria-label="Caută teritoriu"
            className="h-11 w-full rounded-xl border border-slate-200 bg-white pl-10 pr-11 text-sm text-slate-900 placeholder:text-slate-400 hover:border-slate-300 focus:border-slate-400 focus:bg-white focus:outline-none focus:ring-2 focus:ring-slate-900/10 dark:border-zinc-800 dark:bg-zinc-900 dark:text-zinc-100 dark:placeholder:text-zinc-500 dark:hover:border-zinc-700 dark:hover:bg-zinc-900 dark:focus:border-zinc-600 dark:focus:bg-zinc-900 dark:focus:text-zinc-100 dark:focus:ring-zinc-100/10 [&::-webkit-search-cancel-button]:hidden"
          />
          {searchQuery.length > 0 && (
            <button
              type="button"
              onClick={() => onSearchChange('')}
              aria-label="Șterge căutarea"
              className="absolute right-0.5 top-1/2 inline-flex h-10 w-10 -translate-y-1/2 items-center justify-center rounded-lg text-slate-400 transition-colors hover:text-slate-700 dark:text-zinc-500 dark:hover:text-zinc-200"
            >
              <X className="h-4 w-4" />
            </button>
          )}
        </div>

        {/* Quick filter chips */}
        <div
          role="tablist"
          aria-label="Filtrează după stare"
          className="no-scrollbar -mx-4 mt-2.5 flex items-center gap-1.5 overflow-x-auto px-4 pb-0.5"
        >
          {FILTER_OPTIONS.map((option) => {
            const isSelected = activeFilter === option.id;
            const count = counts[option.id];

            return (
              <button
                key={option.id}
                type="button"
                role="tab"
                aria-selected={isSelected}
                onClick={() => onFilterChange(option.id)}
                className={`inline-flex h-9 shrink-0 items-center gap-1.5 rounded-full px-3 text-xs font-medium transition-colors ${
                  isSelected
                    ? 'bg-slate-900 text-white shadow-2xs dark:bg-zinc-100 dark:text-zinc-950'
                    : 'border border-slate-200/90 bg-white text-slate-600 hover:border-slate-300 hover:text-slate-900 dark:border-zinc-800 dark:bg-zinc-900/90 dark:text-zinc-300 dark:hover:border-zinc-700 dark:hover:text-zinc-100'
                }`}
              >
                {option.dotClass && (
                  <span
                    className={`h-1.5 w-1.5 rounded-full ${
                      isSelected ? 'opacity-90 ' + option.dotClass : option.dotClass
                    }`}
                    aria-hidden="true"
                  />
                )}
                <span>{option.label}</span>
                <span
                  className={`tabular-nums ${
                    isSelected
                      ? 'text-slate-300 dark:text-zinc-600'
                      : 'text-slate-400 dark:text-zinc-500'
                  }`}
                >
                  {count}
                </span>
              </button>
            );
          })}
        </div>
      </div>
    </header>
  );
}
