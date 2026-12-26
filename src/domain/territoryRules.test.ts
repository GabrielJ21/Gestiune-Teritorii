import { describe, expect, it } from 'vitest';
import {
  TERRITORY_ID_MAX,
  TERRITORY_ID_MIN,
  TERRITORY_TOTAL_COUNT,
  WARNING_DAYS_THRESHOLD,
  addCalendarMonths,
  buildAllTerritoryViews,
  buildTerritoryView,
  calculateDueDate,
  classifyActiveAssignment,
  countByStatus,
  diffCalendarDays,
  extractUniqueAssigneeNames,
  filterTerritories,
  formatDisplayDate,
  isLeapYear,
  isValidReturnDate,
  matchesSearchQuery,
  normalizeAssigneeName,
  normalizeForSearch,
  normalizeLocality,
  sortTerritoryViews,
} from './territoryRules';
import type { Assignment, TerritoryWithAssignments } from './types';

function makeRecord(
  id: number,
  locality: string | null = null,
  assignments: Partial<Assignment>[] = [],
): TerritoryWithAssignments {
  return {
    territory: {
      id,
      locality,
      createdAt: '2026-01-01T00:00:00Z',
    },
    assignments: assignments.map((a, index) => ({
      id: a.id ?? `a-${id}-${index}`,
      territoryId: id,
      assigneeName: a.assigneeName ?? 'Ion Popescu',
      assignedAt: a.assignedAt ?? '2026-01-01',
      returnedAt: a.returnedAt ?? null,
      createdAt: a.createdAt ?? `2026-01-01T00:00:0${index}Z`,
    })),
  };
}

describe('territory domain constants', () => {
  it('defines the exact 3..105 range (103 territories)', () => {
    expect(TERRITORY_ID_MIN).toBe(3);
    expect(TERRITORY_ID_MAX).toBe(105);
    expect(TERRITORY_TOTAL_COUNT).toBe(103);
    expect(WARNING_DAYS_THRESHOLD).toBe(14);
  });
});

describe('calendar month and due date calculations', () => {
  it('detects leap years accurately', () => {
    expect(isLeapYear(2024)).toBe(true);
    expect(isLeapYear(2025)).toBe(false);
    expect(isLeapYear(2000)).toBe(true);
    expect(isLeapYear(1900)).toBe(false);
  });

  it('adds exactly 4 calendar months for normal dates and across year boundaries', () => {
    expect(calculateDueDate('2026-01-15')).toBe('2026-05-15');
    expect(calculateDueDate('2025-11-10')).toBe('2026-03-10');
    expect(calculateDueDate('2026-08-20')).toBe('2026-12-20');
  });

  it('clamps end-of-month dates accurately on leap years and non-leap years', () => {
    // Oct 31 + 4 months -> Feb 29 in leap year 2024
    expect(calculateDueDate('2023-10-31')).toBe('2024-02-29');
    expect(calculateDueDate('2023-10-30')).toBe('2024-02-29');
    expect(calculateDueDate('2023-10-29')).toBe('2024-02-29');

    // Oct 31 + 4 months -> Feb 28 in non-leap year 2025
    expect(calculateDueDate('2024-10-31')).toBe('2025-02-28');
    expect(calculateDueDate('2024-10-29')).toBe('2025-02-28');

    // Feb 29 (leap day) + 4 months -> Jun 29
    expect(calculateDueDate('2024-02-29')).toBe('2024-06-29');

    // May 31 + 4 months -> Sep 30
    expect(calculateDueDate('2026-05-31')).toBe('2026-09-30');
    // Jan 31 + 4 months -> May 31
    expect(calculateDueDate('2026-01-31')).toBe('2026-05-31');
  });

  it('calculates exact day differences across DST boundaries and leap years', () => {
    expect(diffCalendarDays('2024-02-28', '2024-03-01')).toBe(2);
    expect(diffCalendarDays('2025-02-28', '2025-03-01')).toBe(1);
    expect(diffCalendarDays('2026-03-28', '2026-03-30')).toBe(2);
    expect(diffCalendarDays('2026-05-15', '2026-05-10')).toBe(-5);
  });

  it('validates return dates against assignment date', () => {
    expect(isValidReturnDate('2026-03-10', '2026-03-10')).toBe(true);
    expect(isValidReturnDate('2026-03-10', '2026-03-11')).toBe(true);
    expect(isValidReturnDate('2026-03-10', '2026-03-09')).toBe(false);
  });

  it('formats display dates in dd.MM.yyyy', () => {
    expect(formatDisplayDate('2026-03-05')).toBe('05.03.2026');
  });

  it('throws on invalid calendar dates', () => {
    expect(() => addCalendarMonths('2025-02-29', 4)).toThrow();
    expect(() => addCalendarMonths('2026-13-01', 4)).toThrow();
  });
});

describe('status classification boundaries', () => {
  it('classifies exact 4-month boundary as DUE_SOON (0 days left) and +1 day as OVERDUE', () => {
    // Assigned 2026-01-15 -> due 2026-05-15
    const onDueDate = classifyActiveAssignment('2026-01-15', '2026-05-15');
    expect(onDueDate.status).toBe('DUE_SOON');
    expect(onDueDate.daysUntilDue).toBe(0);
    expect(onDueDate.daysOverdue).toBeNull();

    const oneDayPast = classifyActiveAssignment('2026-01-15', '2026-05-16');
    expect(oneDayPast.status).toBe('OVERDUE');
    expect(oneDayPast.daysUntilDue).toBe(-1);
    expect(oneDayPast.daysOverdue).toBe(1);
  });

  it('respects the 14-day warning threshold boundary precisely', () => {
    // Due 2026-05-15: 14 days before is 2026-05-01, 15 days before is 2026-04-30
    const exactly14Days = classifyActiveAssignment('2026-01-15', '2026-05-01');
    expect(exactly14Days.status).toBe('DUE_SOON');
    expect(exactly14Days.daysUntilDue).toBe(14);

    const fifteenDaysLeft = classifyActiveAssignment('2026-01-15', '2026-04-30');
    expect(fifteenDaysLeft.status).toBe('ACTIVE');
    expect(fifteenDaysLeft.daysUntilDue).toBe(15);
  });

  it('handles leap-year 4-month overdue transition correctly', () => {
    // Assigned 2023-10-31 -> due 2024-02-29
    expect(classifyActiveAssignment('2023-10-31', '2024-02-29').status).toBe('DUE_SOON');
    const marchFirst = classifyActiveAssignment('2023-10-31', '2024-03-01');
    expect(marchFirst.status).toBe('OVERDUE');
    expect(marchFirst.daysOverdue).toBe(1);
  });
});

describe('territory views and available idle duration', () => {
  it('returns null daysAvailable for territories with no history', () => {
    const view = buildTerritoryView(makeRecord(4, 'Centru', []), '2026-06-01');
    expect(view.status).toBe('AVAILABLE');
    expect(view.daysAvailable).toBeNull();
    expect(view.lastReturnedAt).toBeNull();
    expect(view.recentHistory).toHaveLength(0);
  });

  it('computes daysAvailable from the most recent returned_at date', () => {
    const record = makeRecord(12, 'Florești', [
      { assigneeName: 'Ana', assignedAt: '2025-01-01', returnedAt: '2025-04-10' },
      { assigneeName: 'Ștefan', assignedAt: '2025-08-01', returnedAt: '2025-11-20' },
    ]);
    const view = buildTerritoryView(record, '2025-12-01');
    expect(view.status).toBe('AVAILABLE');
    expect(view.lastReturnedAt).toBe('2025-11-20');
    expect(view.daysAvailable).toBe(11);
  });

  it('limits recentHistory to the 5 most recent assignments', () => {
    const assignments = Array.from({ length: 7 }, (_, i) => ({
      id: `a-${i}`,
      assigneeName: `Persoana ${i}`,
      assignedAt: `2025-0${i + 1}-01`,
      returnedAt: `2025-0${i + 1}-20`,
    }));
    const view = buildTerritoryView(makeRecord(20, null, assignments), '2026-01-01');
    expect(view.recentHistory).toHaveLength(5);
    expect(view.recentHistory[0]?.assignedAt).toBe('2025-07-01');
    expect(view.recentHistory[4]?.assignedAt).toBe('2025-03-01');
  });
});

describe('text normalization and search', () => {
  it('normalizes whitespace for assignee names and localities', () => {
    expect(normalizeAssigneeName('  Ștefan   cel   Mare  ')).toBe('Ștefan cel Mare');
    expect(normalizeLocality('   Cluj-Napoca   Nord  ')).toBe('Cluj-Napoca Nord');
    expect(normalizeLocality('    ')).toBeNull();
  });

  it('strips Romanian diacritics (comma-below and cedilla) and extra spaces for search', () => {
    expect(normalizeForSearch('  Ștefan   Țăranu  ')).toBe('stefan taranu');
    expect(normalizeForSearch('Ştefan Ţăranu ÂÎĂ')).toBe('stefan taranu aia');
  });

  it('searches across territory number, active assignee name, and locality without diacritics', () => {
    const view = buildTerritoryView(
      makeRecord(42, 'Sânnicoară', [
        { assigneeName: 'Ștefan Mărginean', assignedAt: '2026-04-01', returnedAt: null },
      ]),
      '2026-05-01',
    );

    expect(matchesSearchQuery(view, '42')).toBe(true);
    expect(matchesSearchQuery(view, 'stefan')).toBe(true);
    expect(matchesSearchQuery(view, '  STEFAN   marginean ')).toBe(true);
    expect(matchesSearchQuery(view, 'sannicoara')).toBe(true);
    expect(matchesSearchQuery(view, '  Sânni  ')).toBe(true);
    expect(matchesSearchQuery(view, '99')).toBe(false);
    expect(matchesSearchQuery(view, 'andrei')).toBe(false);
  });
});

describe('sorting, filtering, counts, and assignee suggestions', () => {
  const today = '2026-06-01';
  const records: TerritoryWithAssignments[] = [
    makeRecord(10, 'Apahida', [{ assigneeName: 'Maria', assignedAt: '2026-05-01', returnedAt: null }]), // ACTIVE
    makeRecord(5, 'Baciu', []), // AVAILABLE
    makeRecord(25, 'Centru', [{ assigneeName: 'Andrei', assignedAt: '2026-01-15', returnedAt: null }]), // OVERDUE (due May 15 -> 17d)
    makeRecord(18, 'Centru', [{ assigneeName: 'Elena', assignedAt: '2026-01-01', returnedAt: null }]), // OVERDUE (due May 1 -> 31d)
    makeRecord(30, 'Florești', [{ assigneeName: 'Ștefan', assignedAt: '2026-02-05', returnedAt: null }]), // DUE_SOON (due Jun 5 -> 4d)
    makeRecord(12, 'Florești', [{ assigneeName: 'stefan', assignedAt: '2026-02-12', returnedAt: null }]), // DUE_SOON (due Jun 12 -> 11d)
  ];

  it('sorts OVERDUE (most overdue first), then DUE_SOON (soonest first), then rest by ID', () => {
    const views = buildAllTerritoryViews(records, today);
    expect(views.map((v) => v.id)).toEqual([18, 25, 30, 12, 5, 10]);

    // Confirm sortTerritoryViews is non-mutating
    const reSorted = sortTerritoryViews([...views].reverse());
    expect(reSorted.map((v) => v.id)).toEqual([18, 25, 30, 12, 5, 10]);
  });

  it('computes accurate counts and applies combined status + query filters', () => {
    const views = buildAllTerritoryViews(records, today);
    expect(countByStatus(views)).toEqual({
      ALL: 6,
      OVERDUE: 2,
      DUE_SOON: 2,
      ACTIVE: 1,
      AVAILABLE: 1,
    });

    const dueSoonStefan = filterTerritories(views, 'DUE_SOON', 'stefan');
    expect(dueSoonStefan.map((v) => v.id)).toEqual([30, 12]);
  });

  it('extracts deduplicated historical assignee names ignoring case and diacritics', () => {
    const names = extractUniqueAssigneeNames(records);
    // Maria, Andrei, Elena, plus "Ștefan" (2026-02-05) & "stefan" (2026-02-12) -> 4 unique names
    expect(names).toHaveLength(4);
    expect(names).toEqual(['Andrei', 'Elena', 'Maria', 'stefan']);
  });
});
