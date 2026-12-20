import { ChevronRight, MapPin, User } from 'lucide-react';
import { formatDisplayDate } from '../domain/territoryRules';
import type { TerritoryView } from '../domain/types';
import { formatDaysRomanian } from './formatters';
import { StatusBadge } from './StatusBadge';

interface TerritoryCardProps {
  territory: TerritoryView;
  onSelect: (territory: TerritoryView) => void;
}

const NUMBER_ACCENT_CLASS: Record<TerritoryView['status'], string> = {
  OVERDUE:
    'border-rose-500/30 bg-rose-500/10 text-rose-700 dark:border-rose-400/25 dark:bg-rose-500/12 dark:text-rose-300',
  DUE_SOON:
    'border-amber-500/30 bg-amber-500/10 text-amber-800 dark:border-amber-400/25 dark:bg-amber-500/12 dark:text-amber-300',
  ACTIVE:
    'border-emerald-500/25 bg-emerald-500/10 text-emerald-700 dark:border-emerald-400/20 dark:bg-emerald-500/12 dark:text-emerald-300',
  AVAILABLE:
    'border-slate-200 bg-slate-100/80 text-slate-700 dark:border-zinc-800 dark:bg-zinc-800/80 dark:text-zinc-200',
};

export function TerritoryCard({ territory, onSelect }: TerritoryCardProps) {
  const { id, locality, status, activeAssignment, daysOverdue, daysUntilDue, daysAvailable } =
    territory;

  let timingText = '';
  let timingClass = 'text-slate-500 dark:text-zinc-400';

  if (status === 'OVERDUE' && daysOverdue !== null) {
    timingText = `Depășit cu ${formatDaysRomanian(daysOverdue)}`;
    timingClass = 'font-medium text-rose-600 dark:text-rose-400';
  } else if (status === 'DUE_SOON' && daysUntilDue !== null) {
    timingText =
      daysUntilDue === 0
        ? 'Scadent azi'
        : daysUntilDue === 1
          ? 'Mai este 1 zi'
          : `Mai sunt ${formatDaysRomanian(daysUntilDue)}`;
    timingClass = 'font-medium text-amber-700 dark:text-amber-300';
  } else if (status === 'ACTIVE' && activeAssignment && daysUntilDue !== null) {
    timingText = `din ${formatDisplayDate(activeAssignment.assignedAt)} · ${formatDaysRomanian(daysUntilDue)} rămase`;
    timingClass = 'text-slate-500 dark:text-zinc-400';
  } else if (status === 'AVAILABLE') {
    if (daysAvailable === null) {
      timingText = 'Fără istoric';
    } else if (daysAvailable === 0) {
      timingText = 'Returnat azi';
    } else {
      timingText = `Liber de ${formatDaysRomanian(daysAvailable)}`;
    }
  }

  return (
    <button
      type="button"
      onClick={() => onSelect(territory)}
      className="group flex min-h-[72px] w-full items-center gap-3.5 rounded-2xl border border-slate-200/90 bg-white px-3.5 py-3 text-left transition-all hover:border-slate-300 hover:bg-slate-50/60 active:scale-[0.992] dark:border-zinc-800/90 dark:bg-zinc-900/85 dark:hover:border-zinc-700 dark:hover:bg-zinc-900"
    >
      {/* Territory number */}
      <div
        className={`flex h-11 w-12 shrink-0 items-center justify-center rounded-xl border text-base font-bold tabular-nums ${NUMBER_ACCENT_CLASS[status]}`}
      >
        {id}
      </div>

      {/* Main details */}
      <div className="min-w-0 flex-1">
        <div className="flex items-center justify-between gap-2">
          <div className="flex min-w-0 items-center gap-1.5">
            {activeAssignment ? (
              <span className="inline-flex min-w-0 items-center gap-1.5 text-sm font-semibold text-slate-900 dark:text-zinc-100">
                <User className="h-3.5 w-3.5 shrink-0 text-slate-400 dark:text-zinc-500" />
                <span className="truncate">{activeAssignment.assigneeName}</span>
              </span>
            ) : (
              <span className="truncate text-sm font-medium text-slate-600 dark:text-zinc-300">
                {locality ?? 'Nerepartizat'}
              </span>
            )}
          </div>
          <StatusBadge status={status} />
        </div>

        <div className="mt-1 flex flex-wrap items-center justify-between gap-x-3 gap-y-0.5 text-xs">
          {activeAssignment && locality ? (
            <span className="inline-flex min-w-0 items-center gap-1 text-slate-500 dark:text-zinc-400">
              <MapPin className="h-3 w-3 shrink-0 opacity-75" />
              <span className="truncate">{locality}</span>
            </span>
          ) : !activeAssignment && locality ? (
            <span className="text-slate-400 dark:text-zinc-500">Nerepartizat</span>
          ) : (
            <span className="text-slate-400 dark:text-zinc-500">Fără localitate</span>
          )}

          <span className={`shrink-0 tabular-nums ${timingClass}`}>{timingText}</span>
        </div>
      </div>

      <ChevronRight
        className="h-4 w-4 shrink-0 text-slate-300 transition-transform group-hover:translate-x-0.5 group-hover:text-slate-400 dark:text-zinc-700 dark:group-hover:text-zinc-500"
        aria-hidden="true"
      />
    </button>
  );
}
