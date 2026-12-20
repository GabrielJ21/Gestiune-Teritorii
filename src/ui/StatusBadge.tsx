import type { TerritoryStatus } from '../domain/types';

interface StatusBadgeProps {
  status: TerritoryStatus;
}

const STATUS_META: Record<
  TerritoryStatus,
  { label: string; containerClass: string; dotClass: string }
> = {
  OVERDUE: {
    label: 'Depășit',
    containerClass:
      'bg-rose-500/12 text-rose-700 ring-rose-500/25 dark:bg-rose-500/15 dark:text-rose-300 dark:ring-rose-400/25',
    dotClass: 'bg-rose-500 dark:bg-rose-400',
  },
  DUE_SOON: {
    label: 'Curând',
    containerClass:
      'bg-amber-500/12 text-amber-800 ring-amber-500/25 dark:bg-amber-500/15 dark:text-amber-300 dark:ring-amber-400/25',
    dotClass: 'bg-amber-500 dark:bg-amber-400',
  },
  ACTIVE: {
    label: 'Activ',
    containerClass:
      'bg-emerald-500/12 text-emerald-700 ring-emerald-500/25 dark:bg-emerald-500/15 dark:text-emerald-300 dark:ring-emerald-400/25',
    dotClass: 'bg-emerald-500 dark:bg-emerald-400',
  },
  AVAILABLE: {
    label: 'Liber',
    containerClass:
      'bg-slate-200/75 text-slate-600 ring-slate-300/80 dark:bg-zinc-800 dark:text-zinc-300 dark:ring-zinc-700',
    dotClass: 'bg-slate-400 dark:bg-zinc-500',
  },
};

export function StatusBadge({ status }: StatusBadgeProps) {
  const { label, containerClass, dotClass } = STATUS_META[status];

  return (
    <span
      className={`inline-flex shrink-0 items-center gap-1.5 rounded-full px-2.5 py-1 text-xs font-medium ring-1 ring-inset ${containerClass}`}
    >
      <span className={`h-1.5 w-1.5 rounded-full ${dotClass}`} aria-hidden="true" />
      {label}
    </span>
  );
}
