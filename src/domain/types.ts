export type ISODateString = string;

export type TerritoryStatus = 'OVERDUE' | 'DUE_SOON' | 'ACTIVE' | 'AVAILABLE';

export type TerritoryFilter = 'ALL' | TerritoryStatus;

export interface Territory {
  id: number;
  locality: string | null;
  createdAt: string;
}

export interface Assignment {
  id: string;
  territoryId: number;
  assigneeName: string;
  assignedAt: ISODateString;
  returnedAt: ISODateString | null;
  createdAt: string;
}

export interface TerritoryWithAssignments {
  territory: Territory;
  assignments: Assignment[];
}

export interface TerritoryView {
  id: number;
  locality: string | null;
  status: TerritoryStatus;
  activeAssignment: Assignment | null;
  dueDate: ISODateString | null;
  daysUntilDue: number | null;
  daysOverdue: number | null;
  daysHeld: number | null;
  lastReturnedAt: ISODateString | null;
  daysAvailable: number | null;
  recentHistory: Assignment[];
}

export interface StatusCounts {
  ALL: number;
  OVERDUE: number;
  DUE_SOON: number;
  ACTIVE: number;
  AVAILABLE: number;
}
