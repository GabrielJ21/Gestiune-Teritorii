import { useEffect, useState, type FormEvent } from 'react';
import {
  AlertCircle,
  Calendar,
  Check,
  ChevronDown,
  Clock,
  History,
  Loader2,
  MapPin,
  User,
  X,
} from 'lucide-react';
import {
  formatDisplayDate,
  getTodayISODate,
  isValidReturnDate,
  normalizeLocality,
} from '../domain/territoryRules';
import type { ISODateString, TerritoryView } from '../domain/types';
import { formatDaysRomanian } from './formatters';
import { StatusBadge } from './StatusBadge';

interface TerritoryModalProps {
  territory: TerritoryView | null;
  assigneeSuggestions: string[];
  onClose: () => void;
  onAssign: (territoryId: number, assigneeName: string, assignedAt: ISODateString) => Promise<void>;
  onReturn: (
    territoryId: number,
    assignmentId: string,
    assignedAt: ISODateString,
    returnedAt: ISODateString,
  ) => Promise<void>;
  onUpdateLocality: (territoryId: number, locality: string) => Promise<void>;
}

export function TerritoryModal({
  territory,
  assigneeSuggestions,
  onClose,
  onAssign,
  onReturn,
  onUpdateLocality,
}: TerritoryModalProps) {
  const [assigneeName, setAssigneeName] = useState('');
  const [assignedAt, setAssignedAt] = useState<ISODateString>(getTodayISODate());
  const [returnedAt, setReturnedAt] = useState<ISODateString>(getTodayISODate());
  const [localityInput, setLocalityInput] = useState('');
  const [isHistoryOpen, setIsHistoryOpen] = useState(false);

  const [isActionSubmitting, setIsActionSubmitting] = useState(false);
  const [isLocalitySaving, setIsLocalitySaving] = useState(false);
  const [actionError, setActionError] = useState<string | null>(null);
  const [localityError, setLocalityError] = useState<string | null>(null);

  useEffect(() => {
    if (!territory) return;
    const today = getTodayISODate();
    setAssigneeName('');
    setAssignedAt(today);
    setReturnedAt(today);
    setLocalityInput(territory.locality ?? '');
    setIsHistoryOpen(false);
    setActionError(null);
    setLocalityError(null);
  }, [territory]);

  useEffect(() => {
    if (!territory) return;

    function handleKeyDown(event: KeyboardEvent) {
      if (event.key === 'Escape') {
        onClose();
      }
    }

    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    window.addEventListener('keydown', handleKeyDown);

    return () => {
      document.body.style.overflow = previousOverflow;
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, [territory, onClose]);

  if (!territory) {
    return null;
  }

  const activeTerritory = territory;
  const activeAssignment = activeTerritory.activeAssignment;
  const normalizedCurrentLocality = activeTerritory.locality ?? null;
  const normalizedDraftLocality = normalizeLocality(localityInput);
  const hasLocalityChanges = normalizedCurrentLocality !== normalizedDraftLocality;

  async function handleAssignSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!assigneeName.trim()) {
      setActionError('Introdu numele persoanei care preia teritoriul.');
      return;
    }

    setActionError(null);
    setIsActionSubmitting(true);
    try {
      await onAssign(activeTerritory.id, assigneeName, assignedAt);
      onClose();
    } catch (err) {
      setActionError(err instanceof Error ? err.message : 'Nu am putut atribui teritoriul.');
    } finally {
      setIsActionSubmitting(false);
    }
  }

  async function handleReturnSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!activeAssignment) return;

    if (!isValidReturnDate(activeAssignment.assignedAt, returnedAt)) {
      setActionError('Data returnării nu poate fi anterioară datei preluării.');
      return;
    }

    setActionError(null);
    setIsActionSubmitting(true);
    try {
      await onReturn(
        activeTerritory.id,
        activeAssignment.id,
        activeAssignment.assignedAt,
        returnedAt,
      );
      onClose();
    } catch (err) {
      setActionError(
        err instanceof Error ? err.message : 'Nu am putut marca teritoriul ca returnat.',
      );
    } finally {
      setIsActionSubmitting(false);
    }
  }

  async function handleLocalitySubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!hasLocalityChanges) return;

    setLocalityError(null);
    setIsLocalitySaving(true);
    try {
      await onUpdateLocality(activeTerritory.id, localityInput);
    } catch (err) {
      setLocalityError(err instanceof Error ? err.message : 'Nu am putut salva localitatea.');
    } finally {
      setIsLocalitySaving(false);
    }
  }

  return (
    <div
      className="fixed inset-0 z-50 flex items-end justify-center sm:items-center sm:p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="territory-modal-title"
    >
      {/* Backdrop */}
      <div
        className="animate-fade-in fixed inset-0 bg-black/60 backdrop-blur-[2px]"
        onClick={onClose}
        aria-hidden="true"
      />

      {/* Sheet / Modal Panel */}
      <div className="animate-sheet-up relative z-10 flex max-h-[90dvh] w-full flex-col overflow-hidden rounded-t-3xl border border-slate-200/90 bg-white shadow-2xl sm:max-w-md sm:rounded-2xl dark:border-zinc-800 dark:bg-zinc-900">
        {/* Mobile grab handle */}
        <div className="flex justify-center pt-2.5 sm:hidden" aria-hidden="true">
          <div className="h-1 w-10 rounded-full bg-slate-300 dark:bg-zinc-700" />
        </div>

        {/* Header */}
        <div className="flex items-center justify-between gap-3 border-b border-slate-200/80 px-5 pb-3.5 pt-3 sm:pt-4 dark:border-zinc-800/80">
          <div className="flex items-center gap-2.5">
            <h2
              id="territory-modal-title"
              className="text-lg font-semibold tracking-tight tabular-nums text-slate-900 dark:text-zinc-50"
            >
              Teritoriul {activeTerritory.id}
            </h2>
            <StatusBadge status={activeTerritory.status} />
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Închide"
            className="inline-flex h-11 w-11 items-center justify-center rounded-xl text-slate-400 transition-colors hover:bg-slate-100 hover:text-slate-700 dark:text-zinc-400 dark:hover:bg-zinc-800 dark:hover:text-zinc-100"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Scrollable body */}
        <div className="overflow-y-auto px-5 pb-[max(1.25rem,env(safe-area-inset-bottom))] pt-4">
          {activeAssignment ? (
            /* ACTIVE / DUE_SOON / OVERDUE */
            <form onSubmit={handleReturnSubmit} className="space-y-4">
              <div className="space-y-2.5 rounded-2xl border border-slate-200/80 bg-slate-50/80 p-3.5 dark:border-zinc-800 dark:bg-zinc-950/60">
                <div className="flex items-center justify-between gap-2 text-sm">
                  <span className="inline-flex items-center gap-1.5 text-slate-500 dark:text-zinc-400">
                    <User className="h-4 w-4" />
                    Persoană
                  </span>
                  <span className="font-semibold text-slate-900 dark:text-zinc-100">
                    {activeAssignment.assigneeName}
                  </span>
                </div>

                <div className="flex items-center justify-between gap-2 text-sm">
                  <span className="inline-flex items-center gap-1.5 text-slate-500 dark:text-zinc-400">
                    <Calendar className="h-4 w-4" />
                    Preluat la
                  </span>
                  <span className="font-medium tabular-nums text-slate-800 dark:text-zinc-200">
                    {formatDisplayDate(activeAssignment.assignedAt)}
                  </span>
                </div>

                {activeTerritory.dueDate && (
                  <div className="flex items-center justify-between gap-2 text-sm">
                    <span className="inline-flex items-center gap-1.5 text-slate-500 dark:text-zinc-400">
                      <Clock className="h-4 w-4" />
                      Scadență (4 luni)
                    </span>
                    <span
                      className={`font-medium tabular-nums ${
                        activeTerritory.status === 'OVERDUE'
                          ? 'text-rose-600 dark:text-rose-400'
                          : activeTerritory.status === 'DUE_SOON'
                            ? 'text-amber-700 dark:text-amber-300'
                            : 'text-slate-800 dark:text-zinc-200'
                      }`}
                    >
                      {formatDisplayDate(activeTerritory.dueDate)}
                    </span>
                  </div>
                )}

                {activeTerritory.daysOverdue !== null && (
                  <p className="border-t border-slate-200/70 pt-2 text-xs font-medium tabular-nums text-rose-600 dark:border-zinc-800 dark:text-rose-400">
                    Depășit cu {formatDaysRomanian(activeTerritory.daysOverdue)}.
                  </p>
                )}
                {activeTerritory.status === 'DUE_SOON' && activeTerritory.daysUntilDue !== null && (
                  <p className="border-t border-slate-200/70 pt-2 text-xs font-medium tabular-nums text-amber-700 dark:border-zinc-800 dark:text-amber-300">
                    {activeTerritory.daysUntilDue === 0
                      ? 'Termenul expiră azi.'
                      : activeTerritory.daysUntilDue === 1
                        ? 'Mai este 1 zi până la termen.'
                        : `Mai sunt ${formatDaysRomanian(activeTerritory.daysUntilDue)} până la termen.`}
                  </p>
                )}
              </div>

              <div>
                <label
                  htmlFor="return-date"
                  className="mb-1.5 block text-xs font-medium text-slate-600 dark:text-zinc-300"
                >
                  Data returnării
                </label>
                <input
                  id="return-date"
                  type="date"
                  required
                  min={activeAssignment.assignedAt}
                  value={returnedAt}
                  onChange={(e) => setReturnedAt(e.target.value)}
                  className="h-11 w-full rounded-xl border border-slate-200 bg-slate-50/70 px-3.5 text-sm tabular-nums text-slate-900 hover:border-slate-300 focus:border-emerald-500 focus:bg-white focus:outline-none focus:ring-2 focus:ring-emerald-500/20 dark:border-zinc-800 dark:bg-zinc-950 dark:text-zinc-100 dark:hover:border-zinc-700 dark:hover:bg-zinc-950 dark:focus:border-emerald-400 dark:focus:bg-zinc-950 dark:focus:text-zinc-100"
                />
              </div>

              {actionError && (
                <div
                  role="alert"
                  className="flex items-start gap-2 rounded-xl border border-rose-500/25 bg-rose-500/10 px-3.5 py-2.5 text-xs font-medium text-rose-700 dark:text-rose-300"
                >
                  <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
                  <span>{actionError}</span>
                </div>
              )}

              <button
                type="submit"
                disabled={isActionSubmitting}
                className="inline-flex h-12 w-full items-center justify-center gap-2 rounded-xl bg-emerald-600 px-4 text-sm font-medium text-white transition-colors hover:bg-emerald-500 disabled:cursor-not-allowed disabled:opacity-60 dark:bg-emerald-500 dark:text-zinc-950 dark:hover:bg-emerald-400"
              >
                {isActionSubmitting ? (
                  <>
                    <Loader2 className="h-4 w-4 animate-spin" />
                    Se salvează…
                  </>
                ) : (
                  'Marchează ca returnat'
                )}
              </button>
            </form>
          ) : (
            /* AVAILABLE */
            <form onSubmit={handleAssignSubmit} className="space-y-4">
              {activeTerritory.daysAvailable !== null ? (
                <p className="text-xs tabular-nums text-slate-500 dark:text-zinc-400">
                  {activeTerritory.daysAvailable === 0
                    ? 'Returnat azi.'
                    : `Liber de ${formatDaysRomanian(activeTerritory.daysAvailable)} (din ${formatDisplayDate(activeTerritory.lastReturnedAt!)}).`}
                </p>
              ) : (
                <p className="text-xs text-slate-500 dark:text-zinc-400">
                  Fără istoric anterior de atribuire.
                </p>
              )}

              <div>
                <label
                  htmlFor="assignee-name"
                  className="mb-1.5 block text-xs font-medium text-slate-600 dark:text-zinc-300"
                >
                  Nume persoană
                </label>
                <input
                  id="assignee-name"
                  type="text"
                  list="assignee-suggestions"
                  autoComplete="off"
                  required
                  value={assigneeName}
                  onChange={(e) => setAssigneeName(e.target.value)}
                  placeholder="Ex: Ștefan Popescu"
                  className="h-11 w-full rounded-xl border border-slate-200 bg-slate-50/70 px-3.5 text-sm text-slate-900 placeholder:text-slate-400 hover:border-slate-300 focus:border-emerald-500 focus:bg-white focus:outline-none focus:ring-2 focus:ring-emerald-500/20 dark:border-zinc-800 dark:bg-zinc-950 dark:text-zinc-100 dark:placeholder:text-zinc-500 dark:hover:border-zinc-700 dark:hover:bg-zinc-950 dark:focus:border-emerald-400 dark:focus:bg-zinc-950 dark:focus:text-zinc-100"
                />
                <datalist id="assignee-suggestions">
                  {assigneeSuggestions.map((name) => (
                    <option key={name} value={name} />
                  ))}
                </datalist>
              </div>

              <div>
                <label
                  htmlFor="assign-date"
                  className="mb-1.5 block text-xs font-medium text-slate-600 dark:text-zinc-300"
                >
                  Data preluării
                </label>
                <input
                  id="assign-date"
                  type="date"
                  required
                  value={assignedAt}
                  onChange={(e) => setAssignedAt(e.target.value)}
                  className="h-11 w-full rounded-xl border border-slate-200 bg-slate-50/70 px-3.5 text-sm tabular-nums text-slate-900 hover:border-slate-300 focus:border-emerald-500 focus:bg-white focus:outline-none focus:ring-2 focus:ring-emerald-500/20 dark:border-zinc-800 dark:bg-zinc-950 dark:text-zinc-100 dark:hover:border-zinc-700 dark:hover:bg-zinc-950 dark:focus:border-emerald-400 dark:focus:bg-zinc-950 dark:focus:text-zinc-100"
                />
              </div>

              {actionError && (
                <div
                  role="alert"
                  className="flex items-start gap-2 rounded-xl border border-rose-500/25 bg-rose-500/10 px-3.5 py-2.5 text-xs font-medium text-rose-700 dark:text-rose-300"
                >
                  <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
                  <span>{actionError}</span>
                </div>
              )}

              <button
                type="submit"
                disabled={isActionSubmitting}
                className="inline-flex h-12 w-full items-center justify-center gap-2 rounded-xl bg-slate-900 px-4 text-sm font-medium text-white transition-colors hover:bg-slate-800 disabled:cursor-not-allowed disabled:opacity-60 dark:bg-zinc-100 dark:text-zinc-950 dark:hover:bg-white"
              >
                {isActionSubmitting ? (
                  <>
                    <Loader2 className="h-4 w-4 animate-spin" />
                    Se salvează…
                  </>
                ) : (
                  'Predă teritoriul'
                )}
              </button>
            </form>
          )}

          {/* Discreet inline locality editor */}
          <form
            onSubmit={handleLocalitySubmit}
            className="mt-5 border-t border-slate-200/80 pt-4 dark:border-zinc-800/80"
          >
            <label
              htmlFor="territory-locality"
              className="mb-1.5 flex items-center gap-1.5 text-xs font-medium text-slate-500 dark:text-zinc-400"
            >
              <MapPin className="h-3.5 w-3.5" />
              Localitate
            </label>
            <div className="flex items-center gap-2">
              <input
                id="territory-locality"
                type="text"
                value={localityInput}
                onChange={(e) => setLocalityInput(e.target.value)}
                placeholder="Adaugă localitatea…"
                className="h-11 min-w-0 flex-1 rounded-xl border border-slate-200 bg-slate-50/70 px-3.5 text-sm text-slate-900 placeholder:text-slate-400 hover:border-slate-300 focus:border-slate-400 focus:bg-white focus:outline-none focus:ring-2 focus:ring-slate-900/10 dark:border-zinc-800 dark:bg-zinc-950 dark:text-zinc-100 dark:placeholder:text-zinc-500 dark:hover:border-zinc-700 dark:hover:bg-zinc-950 dark:focus:border-zinc-600 dark:focus:bg-zinc-950 dark:focus:text-zinc-100 dark:focus:ring-zinc-100/10"
              />
              <button
                type="submit"
                disabled={!hasLocalityChanges || isLocalitySaving}
                className="inline-flex h-11 shrink-0 items-center justify-center gap-1.5 rounded-xl border border-slate-200 bg-slate-100 px-3.5 text-xs font-medium text-slate-800 transition-colors hover:bg-slate-200 disabled:cursor-not-allowed disabled:opacity-45 dark:border-zinc-700 dark:bg-zinc-800 dark:text-zinc-100 dark:hover:bg-zinc-700"
              >
                {isLocalitySaving ? (
                  <Loader2 className="h-4 w-4 animate-spin" />
                ) : (
                  <Check className="h-4 w-4" />
                )}
                Salvează
              </button>
            </div>
            {localityError && (
              <p className="mt-1.5 text-xs text-rose-600 dark:text-rose-400">{localityError}</p>
            )}
          </form>

          {/* Collapsible recent history (last 5 assignments) */}
          <div className="mt-4 border-t border-slate-200/80 pt-3 dark:border-zinc-800/80">
            <button
              type="button"
              onClick={() => setIsHistoryOpen((open) => !open)}
              aria-expanded={isHistoryOpen}
              className="flex h-11 w-full items-center justify-between rounded-xl px-1 text-left text-xs font-medium text-slate-500 transition-colors hover:text-slate-900 dark:text-zinc-400 dark:hover:text-zinc-100"
            >
              <span className="inline-flex items-center gap-1.5">
                <History className="h-3.5 w-3.5" />
                Istoric recent ({activeTerritory.recentHistory.length})
              </span>
              <ChevronDown
                className={`h-4 w-4 transition-transform ${isHistoryOpen ? 'rotate-180' : ''}`}
              />
            </button>

            {isHistoryOpen && (
              <div className="mt-1.5 space-y-1.5 pb-1">
                {activeTerritory.recentHistory.length === 0 ? (
                  <p className="px-1 text-xs text-slate-400 dark:text-zinc-500">
                    Nicio atribuire înregistrată.
                  </p>
                ) : (
                  activeTerritory.recentHistory.map((item) => (
                    <div
                      key={item.id}
                      className="flex items-center justify-between gap-2 rounded-xl bg-slate-50 px-3 py-2 text-xs dark:bg-zinc-950/70"
                    >
                      <span className="truncate font-medium text-slate-700 dark:text-zinc-200">
                        {item.assigneeName}
                      </span>
                      <span className="shrink-0 tabular-nums text-slate-500 dark:text-zinc-400">
                        {formatDisplayDate(item.assignedAt)} –{' '}
                        {item.returnedAt ? formatDisplayDate(item.returnedAt) : 'prezent'}
                      </span>
                    </div>
                  ))
                )}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
