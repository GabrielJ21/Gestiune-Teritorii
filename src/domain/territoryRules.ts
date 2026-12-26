import type {
  Assignment,
  ISODateString,
  StatusCounts,
  TerritoryFilter,
  TerritoryStatus,
  TerritoryView,
  TerritoryWithAssignments,
} from './types';

export const TERRITORY_ID_MIN = 3;
export const TERRITORY_ID_MAX = 105;
export const TERRITORY_TOTAL_COUNT = TERRITORY_ID_MAX - TERRITORY_ID_MIN + 1;
export const MAX_ASSIGNMENT_MONTHS = 4;
export const WARNING_DAYS_THRESHOLD = 14;
export const RECENT_HISTORY_LIMIT = 5;

const MS_PER_DAY = 86_400_000;
const ISO_DATE_PATTERN = /^(\d{4})-(\d{2})-(\d{2})$/;

export interface CalendarDateParts {
  year: number;
  month: number;
  day: number;
}

export function isLeapYear(year: number): boolean {
  return (year % 4 === 0 && year % 100 !== 0) || year % 400 === 0;
}

export function getDaysInMonth(year: number, month: number): number {
  switch (month) {
    case 2:
      return isLeapYear(year) ? 29 : 28;
    case 4:
    case 6:
    case 9:
    case 11:
      return 30;
    default:
      return 31;
  }
}

export function parseISODate(dateStr: ISODateString): CalendarDateParts {
  const match = ISO_DATE_PATTERN.exec(dateStr);
  if (!match) {
    throw new Error(`Invalid ISO date string: "${dateStr}"`);
  }

  const year = Number(match[1]);
  const month = Number(match[2]);
  const day = Number(match[3]);

  if (month < 1 || month > 12) {
    throw new Error(`Invalid month in ISO date string: "${dateStr}"`);
  }

  const maxDay = getDaysInMonth(year, month);
  if (day < 1 || day > maxDay) {
    throw new Error(`Invalid day in ISO date string: "${dateStr}"`);
  }

  return { year, month, day };
}

export function formatISODate(year: number, month: number, day: number): ISODateString {
  const y = String(year).padStart(4, '0');
  const m = String(month).padStart(2, '0');
  const d = String(day).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function getTodayISODate(referenceDate: Date = new Date()): ISODateString {
  return formatISODate(
    referenceDate.getFullYear(),
    referenceDate.getMonth() + 1,
    referenceDate.getDate(),
  );
}

export function formatDisplayDate(dateStr: ISODateString): string {
  const { year, month, day } = parseISODate(dateStr);
  const d = String(day).padStart(2, '0');
  const m = String(month).padStart(2, '0');
  return `${d}.${m}.${year}`;
}

/**
 * Adds exact calendar months to an ISO date, clamping the day to the target
 * month's length (handles 31st -> 30th and leap years such as Oct 31 -> Feb 28/29).
 */
export function addCalendarMonths(dateStr: ISODateString, months: number): ISODateString {
  const { year, month, day } = parseISODate(dateStr);
  const totalMonths = year * 12 + (month - 1) + months;
  const targetYear = Math.floor(totalMonths / 12);
  const targetMonth = (((totalMonths % 12) + 12) % 12) + 1;
  const clampedDay = Math.min(day, getDaysInMonth(targetYear, targetMonth));
  return formatISODate(targetYear, targetMonth, clampedDay);
}

export function calculateDueDate(assignedAt: ISODateString): ISODateString {
  return addCalendarMonths(assignedAt, MAX_ASSIGNMENT_MONTHS);
}

/**
 * Returns the signed integer number of calendar days from `fromDate` to `toDate`.
 * Uses UTC midnight to avoid Daylight Saving Time drift.
 */
export function diffCalendarDays(fromDate: ISODateString, toDate: ISODateString): number {
  const from = parseISODate(fromDate);
  const to = parseISODate(toDate);
  const fromUtc = Date.UTC(from.year, from.month - 1, from.day);
  const toUtc = Date.UTC(to.year, to.month - 1, to.day);
  return Math.round((toUtc - fromUtc) / MS_PER_DAY);
}

export function isValidReturnDate(
  assignedAt: ISODateString,
  returnedAt: ISODateString,
): boolean {
  return diffCalendarDays(assignedAt, returnedAt) >= 0;
}

export function normalizeWhitespace(value: string): string {
  return value.trim().replace(/\s+/g, ' ');
}

export function normalizeAssigneeName(value: string): string {
  return normalizeWhitespace(value);
}

export function normalizeLocality(value: string): string | null {
  const normalized = normalizeWhitespace(value);
  return normalized.length > 0 ? normalized : null;
}

export function stripDiacritics(value: string): string {
  return value.normalize('NFD').replace(/[\u0300-\u036f]/g, '');
}

export function normalizeForSearch(value: string): string {
  return stripDiacritics(normalizeWhitespace(value)).toLowerCase();
}

export function classifyActiveAssignment(
  assignedAt: ISODateString,
  today: ISODateString,
  warningDaysThreshold: number = WARNING_DAYS_THRESHOLD,
): {
  status: Exclude<TerritoryStatus, 'AVAILABLE'>;
  dueDate: ISODateString;
  daysUntilDue: number;
  daysOverdue: number | null;
  daysHeld: number;
} {
  const dueDate = calculateDueDate(assignedAt);
  const daysUntilDue = diffCalendarDays(today, dueDate);
  const daysHeld = Math.max(0, diffCalendarDays(assignedAt, today));

  if (daysUntilDue < 0) {
    return {
      status: 'OVERDUE',
      dueDate,
      daysUntilDue,
      daysOverdue: Math.abs(daysUntilDue),
      daysHeld,
    };
  }

  if (daysUntilDue <= warningDaysThreshold) {
    return {
      status: 'DUE_SOON',
      dueDate,
      daysUntilDue,
      daysOverdue: null,
      daysHeld,
    };
  }

  return {
    status: 'ACTIVE',
    dueDate,
    daysUntilDue,
    daysOverdue: null,
    daysHeld,
  };
}

function compareAssignmentsNewestFirst(a: Assignment, b: Assignment): number {
  if (a.assignedAt !== b.assignedAt) {
    return b.assignedAt.localeCompare(a.assignedAt);
  }
  return b.createdAt.localeCompare(a.createdAt);
}

function compareReturnedAssignmentsNewestFirst(a: Assignment, b: Assignment): number {
  const aReturn = a.returnedAt ?? '';
  const bReturn = b.returnedAt ?? '';
  if (aReturn !== bReturn) {
    return bReturn.localeCompare(aReturn);
  }
  return compareAssignmentsNewestFirst(a, b);
}

export function buildTerritoryView(
  record: TerritoryWithAssignments,
  today: ISODateString,
  warningDaysThreshold: number = WARNING_DAYS_THRESHOLD,
): TerritoryView {
  const sortedHistory = [...record.assignments].sort(compareAssignmentsNewestFirst);
  const activeAssignment = sortedHistory.find((a) => a.returnedAt === null) ?? null;

  const returnedAssignments = sortedHistory
    .filter((a): a is Assignment & { returnedAt: ISODateString } => a.returnedAt !== null)
    .sort(compareReturnedAssignmentsNewestFirst);

  const lastReturnedAt = returnedAssignments[0]?.returnedAt ?? null;
  const recentHistory = sortedHistory.slice(0, RECENT_HISTORY_LIMIT);

  if (activeAssignment) {
    const classification = classifyActiveAssignment(
      activeAssignment.assignedAt,
      today,
      warningDaysThreshold,
    );

    return {
      id: record.territory.id,
      locality: record.territory.locality,
      status: classification.status,
      activeAssignment,
      dueDate: classification.dueDate,
      daysUntilDue: classification.daysUntilDue,
      daysOverdue: classification.daysOverdue,
      daysHeld: classification.daysHeld,
      lastReturnedAt,
      daysAvailable: null,
      recentHistory,
    };
  }

  const daysAvailable =
    lastReturnedAt !== null ? Math.max(0, diffCalendarDays(lastReturnedAt, today)) : null;

  return {
    id: record.territory.id,
    locality: record.territory.locality,
    status: 'AVAILABLE',
    activeAssignment: null,
    dueDate: null,
    daysUntilDue: null,
    daysOverdue: null,
    daysHeld: null,
    lastReturnedAt,
    daysAvailable,
    recentHistory,
  };
}

function getStatusSortRank(status: TerritoryStatus): number {
  switch (status) {
    case 'OVERDUE':
      return 0;
    case 'DUE_SOON':
      return 1;
    case 'ACTIVE':
    case 'AVAILABLE':
      return 2;
  }
}

/**
 * Default sort order: OVERDUE first (most overdue first), then DUE_SOON
 * (soonest due first), then the remaining territories ordered by territory number.
 */
export function sortTerritoryViews(views: TerritoryView[]): TerritoryView[] {
  return [...views].sort((a, b) => {
    const rankDiff = getStatusSortRank(a.status) - getStatusSortRank(b.status);
    if (rankDiff !== 0) {
      return rankDiff;
    }

    if (a.status === 'OVERDUE' && b.status === 'OVERDUE') {
      const overdueDiff = (b.daysOverdue ?? 0) - (a.daysOverdue ?? 0);
      if (overdueDiff !== 0) {
        return overdueDiff;
      }
    }

    if (a.status === 'DUE_SOON' && b.status === 'DUE_SOON') {
      const dueSoonDiff = (a.daysUntilDue ?? 0) - (b.daysUntilDue ?? 0);
      if (dueSoonDiff !== 0) {
        return dueSoonDiff;
      }
    }

    return a.id - b.id;
  });
}

export function buildAllTerritoryViews(
  records: TerritoryWithAssignments[],
  today: ISODateString,
  warningDaysThreshold: number = WARNING_DAYS_THRESHOLD,
): TerritoryView[] {
  return sortTerritoryViews(
    records.map((record) => buildTerritoryView(record, today, warningDaysThreshold)),
  );
}

export function matchesSearchQuery(view: TerritoryView, rawQuery: string): boolean {
  const query = normalizeForSearch(rawQuery);
  if (query.length === 0) {
    return true;
  }

  if (String(view.id).includes(query)) {
    return true;
  }

  if (view.activeAssignment && normalizeForSearch(view.activeAssignment.assigneeName).includes(query)) {
    return true;
  }

  if (view.locality && normalizeForSearch(view.locality).includes(query)) {
    return true;
  }

  return false;
}

export function filterTerritories(
  views: TerritoryView[],
  filter: TerritoryFilter,
  rawQuery: string,
): TerritoryView[] {
  return views.filter((view) => {
    if (filter !== 'ALL' && view.status !== filter) {
      return false;
    }
    return matchesSearchQuery(view, rawQuery);
  });
}

export function countByStatus(views: TerritoryView[]): StatusCounts {
  const counts: StatusCounts = {
    ALL: views.length,
    OVERDUE: 0,
    DUE_SOON: 0,
    ACTIVE: 0,
    AVAILABLE: 0,
  };

  for (const view of views) {
    counts[view.status] += 1;
  }

  return counts;
}

/**
 * Extracts distinct historical assignee names for non-intrusive `<datalist>` suggestions.
 * Deduplicates case- and diacritic-insensitively while preserving the most recently used spelling.
 */
export function extractUniqueAssigneeNames(records: TerritoryWithAssignments[]): string[] {
  const allAssignments = records
    .flatMap((record) => record.assignments)
    .sort(compareAssignmentsNewestFirst);

  const seen = new Map<string, string>();
  for (const assignment of allAssignments) {
    const cleanName = normalizeAssigneeName(assignment.assigneeName);
    if (!cleanName) continue;
    const key = normalizeForSearch(cleanName);
    if (!seen.has(key)) {
      seen.set(key, cleanName);
    }
  }

  return Array.from(seen.values()).sort((a, b) => a.localeCompare(b, 'ro'));
}
