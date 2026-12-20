import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Loader2 } from 'lucide-react';
import { authRepository, type AuthSession } from './data/authRepository';
import { territoryRepository } from './data/territoryRepository';
import {
  buildAllTerritoryViews,
  countByStatus,
  extractUniqueAssigneeNames,
  filterTerritories,
  getTodayISODate,
} from './domain/territoryRules';
import type { ISODateString, TerritoryFilter, TerritoryWithAssignments } from './domain/types';
import { AuthScreen } from './ui/AuthScreen';
import { Header } from './ui/Header';
import { TerritoryList } from './ui/TerritoryList';
import { TerritoryModal } from './ui/TerritoryModal';
import { Toast, type ToastMessage } from './ui/Toast';
import { useTheme } from './ui/useTheme';

const TOAST_DURATION_MS = 3000;

export function App() {
  const { theme, toggleTheme } = useTheme();
  const isConfigured = authRepository.isConfigured();

  const [session, setSession] = useState<AuthSession | null>(null);
  const [isAuthChecking, setIsAuthChecking] = useState(isConfigured);

  const [records, setRecords] = useState<TerritoryWithAssignments[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [loadError, setLoadError] = useState<string | null>(null);

  const [searchQuery, setSearchQuery] = useState('');
  const [activeFilter, setActiveFilter] = useState<TerritoryFilter>('ALL');
  const [selectedTerritoryId, setSelectedTerritoryId] = useState<number | null>(null);

  const [toast, setToast] = useState<ToastMessage | null>(null);
  const toastTimerRef = useRef<number | null>(null);

  const showToast = useCallback((text: string, tone: 'success' | 'error' = 'success') => {
    if (toastTimerRef.current !== null) {
      window.clearTimeout(toastTimerRef.current);
    }
    setToast({ id: Date.now(), text, tone });
    toastTimerRef.current = window.setTimeout(() => {
      setToast(null);
      toastTimerRef.current = null;
    }, TOAST_DURATION_MS);
  }, []);

  useEffect(() => {
    return () => {
      if (toastTimerRef.current !== null) {
        window.clearTimeout(toastTimerRef.current);
      }
    };
  }, []);

  useEffect(() => {
    if (!isConfigured) {
      setIsAuthChecking(false);
      return;
    }

    let isMounted = true;
    authRepository
      .getSession()
      .then((initialSession) => {
        if (isMounted) {
          setSession(initialSession);
        }
      })
      .catch(() => {
        if (isMounted) {
          setSession(null);
        }
      })
      .finally(() => {
        if (isMounted) {
          setIsAuthChecking(false);
        }
      });

    const unsubscribe = authRepository.onAuthStateChange((nextSession) => {
      setSession(nextSession);
    });

    return () => {
      isMounted = false;
      unsubscribe();
    };
  }, [isConfigured]);

  const loadTerritories = useCallback(async (mode: 'initial' | 'refresh' = 'initial') => {
    if (mode === 'initial') {
      setIsLoading(true);
    } else {
      setIsRefreshing(true);
    }
    setLoadError(null);

    try {
      const data = await territoryRepository.getAll();
      setRecords(data);
    } catch (err) {
      setLoadError(err instanceof Error ? err.message : 'Eroare la încărcarea datelor.');
    } finally {
      setIsLoading(false);
      setIsRefreshing(false);
    }
  }, []);

  useEffect(() => {
    if (session) {
      void loadTerritories('initial');
    } else {
      setRecords([]);
      setSelectedTerritoryId(null);
    }
  }, [session, loadTerritories]);

  const today = getTodayISODate();

  const allViews = useMemo(() => buildAllTerritoryViews(records, today), [records, today]);
  const counts = useMemo(() => countByStatus(allViews), [allViews]);
  const filteredViews = useMemo(
    () => filterTerritories(allViews, activeFilter, searchQuery),
    [allViews, activeFilter, searchQuery],
  );
  const assigneeSuggestions = useMemo(() => extractUniqueAssigneeNames(records), [records]);

  const selectedTerritory = useMemo(
    () =>
      selectedTerritoryId === null
        ? null
        : (allViews.find((item) => item.id === selectedTerritoryId) ?? null),
    [allViews, selectedTerritoryId],
  );

  const handleSignIn = useCallback(async (email: string, password: string) => {
    const nextSession = await authRepository.signIn(email, password);
    setSession(nextSession);
  }, []);

  const handleSignOut = useCallback(async () => {
    try {
      await authRepository.signOut();
      setSession(null);
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Deconectarea a eșuat.', 'error');
    }
  }, [showToast]);

  const handleAssign = useCallback(
    async (territoryId: number, assigneeName: string, assignedAt: ISODateString) => {
      const created = await territoryRepository.assign({
        territoryId,
        assigneeName,
        assignedAt,
      });

      setRecords((prev) =>
        prev.map((item) =>
          item.territory.id === territoryId
            ? { ...item, assignments: [created, ...item.assignments] }
            : item,
        ),
      );
      showToast(`Teritoriul ${territoryId} a fost atribuit`);
    },
    [showToast],
  );

  const handleReturn = useCallback(
    async (
      territoryId: number,
      assignmentId: string,
      assignedAt: ISODateString,
      returnedAt: ISODateString,
    ) => {
      const updated = await territoryRepository.returnTerritory({
        assignmentId,
        assignedAt,
        returnedAt,
      });

      setRecords((prev) =>
        prev.map((item) =>
          item.territory.id === territoryId
            ? {
                ...item,
                assignments: item.assignments.map((a) => (a.id === updated.id ? updated : a)),
              }
            : item,
        ),
      );
      showToast(`Teritoriul ${territoryId} a fost returnat`);
    },
    [showToast],
  );

  const handleUpdateLocality = useCallback(
    async (territoryId: number, locality: string) => {
      const updatedTerritory = await territoryRepository.updateLocality({
        territoryId,
        locality,
      });

      setRecords((prev) =>
        prev.map((item) =>
          item.territory.id === territoryId ? { ...item, territory: updatedTerritory } : item,
        ),
      );
      showToast(`Localitatea pentru teritoriul ${territoryId} a fost salvată`);
    },
    [showToast],
  );

  if (isAuthChecking) {
    return (
      <div className="flex min-h-dvh items-center justify-center bg-slate-50 dark:bg-zinc-950">
        <Loader2 className="h-6 w-6 animate-spin text-slate-400 dark:text-zinc-500" />
      </div>
    );
  }

  if (!session) {
    return (
      <AuthScreen
        isConfigured={isConfigured}
        theme={theme}
        onToggleTheme={toggleTheme}
        onSignIn={handleSignIn}
      />
    );
  }

  const hasActiveFilters = activeFilter !== 'ALL' || searchQuery.trim().length > 0;

  return (
    <div className="min-h-dvh bg-slate-50 pb-10 text-slate-900 dark:bg-zinc-950 dark:text-zinc-100">
      <Header
        searchQuery={searchQuery}
        onSearchChange={setSearchQuery}
        activeFilter={activeFilter}
        onFilterChange={setActiveFilter}
        counts={counts}
        theme={theme}
        onToggleTheme={toggleTheme}
        onRefresh={() => void loadTerritories('refresh')}
        isRefreshing={isRefreshing}
        onSignOut={() => void handleSignOut()}
      />

      <main className="mx-auto max-w-2xl px-4 pt-3">
        {hasActiveFilters && !isLoading && !loadError && (
          <div className="mb-2.5 flex items-center justify-between px-1 text-xs text-slate-500 dark:text-zinc-400">
            <span className="tabular-nums">
              {filteredViews.length}{' '}
              {filteredViews.length === 1 ? 'rezultat' : 'rezultate'}
            </span>
            <button
              type="button"
              onClick={() => {
                setActiveFilter('ALL');
                setSearchQuery('');
              }}
              className="font-medium text-slate-700 underline-offset-2 hover:underline dark:text-zinc-300"
            >
              Resetează
            </button>
          </div>
        )}

        <TerritoryList
          territories={filteredViews}
          isLoading={isLoading}
          error={loadError}
          hasActiveFilters={hasActiveFilters}
          onRetry={() => void loadTerritories('initial')}
          onResetFilters={() => {
            setActiveFilter('ALL');
            setSearchQuery('');
          }}
          onSelectTerritory={(territory) => setSelectedTerritoryId(territory.id)}
        />
      </main>

      <TerritoryModal
        territory={selectedTerritory}
        assigneeSuggestions={assigneeSuggestions}
        onClose={() => setSelectedTerritoryId(null)}
        onAssign={handleAssign}
        onReturn={handleReturn}
        onUpdateLocality={handleUpdateLocality}
      />

      <Toast toast={toast} />
    </div>
  );
}

export default App;
