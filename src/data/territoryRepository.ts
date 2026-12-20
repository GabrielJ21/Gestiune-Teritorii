import {
  isValidReturnDate,
  normalizeAssigneeName,
  normalizeLocality,
} from '../domain/territoryRules';
import type {
  Assignment,
  ISODateString,
  Territory,
  TerritoryWithAssignments,
} from '../domain/types';
import { getSupabaseClient } from './supabaseClient';

interface TerritoryRow {
  id: number;
  locality: string | null;
  created_at: string;
}

interface AssignmentRow {
  id: string;
  territory_id: number;
  assignee_name: string;
  assigned_at: string;
  returned_at: string | null;
  created_at: string;
}

export interface AssignTerritoryInput {
  territoryId: number;
  assigneeName: string;
  assignedAt: ISODateString;
}

export interface ReturnTerritoryInput {
  assignmentId: string;
  assignedAt: ISODateString;
  returnedAt: ISODateString;
}

export interface UpdateLocalityInput {
  territoryId: number;
  locality: string;
}

export interface TerritoryRepository {
  getAll(): Promise<TerritoryWithAssignments[]>;
  assign(input: AssignTerritoryInput): Promise<Assignment>;
  returnTerritory(input: ReturnTerritoryInput): Promise<Assignment>;
  updateLocality(input: UpdateLocalityInput): Promise<Territory>;
}

const ASSIGNMENTS_PAGE_SIZE = 1000;

function mapTerritoryRow(row: TerritoryRow): Territory {
  return {
    id: row.id,
    locality: row.locality,
    createdAt: row.created_at,
  };
}

function mapAssignmentRow(row: AssignmentRow): Assignment {
  return {
    id: row.id,
    territoryId: row.territory_id,
    assigneeName: row.assignee_name,
    assignedAt: row.assigned_at,
    returnedAt: row.returned_at,
    createdAt: row.created_at,
  };
}

async function fetchAllAssignmentRows(): Promise<AssignmentRow[]> {
  const client = getSupabaseClient();
  const rows: AssignmentRow[] = [];
  let from = 0;

  while (true) {
    const to = from + ASSIGNMENTS_PAGE_SIZE - 1;
    const { data, error } = await client
      .from('assignments')
      .select('id, territory_id, assignee_name, assigned_at, returned_at, created_at')
      .order('assigned_at', { ascending: false })
      .order('created_at', { ascending: false })
      .range(from, to);

    if (error) {
      throw new Error('Nu am putut încărca istoricul atribuirilor.');
    }

    const batch = (data ?? []) as AssignmentRow[];
    rows.push(...batch);

    if (batch.length < ASSIGNMENTS_PAGE_SIZE) {
      break;
    }
    from += ASSIGNMENTS_PAGE_SIZE;
  }

  return rows;
}

export const territoryRepository: TerritoryRepository = {
  async getAll(): Promise<TerritoryWithAssignments[]> {
    const client = getSupabaseClient();

    const [territoriesResult, assignmentRows] = await Promise.all([
      client
        .from('territories')
        .select('id, locality, created_at')
        .order('id', { ascending: true }),
      fetchAllAssignmentRows(),
    ]);

    if (territoriesResult.error) {
      throw new Error('Nu am putut încărca lista de teritorii.');
    }

    const territoryRows = (territoriesResult.data ?? []) as TerritoryRow[];
    const assignmentsByTerritory = new Map<number, Assignment[]>();

    for (const row of assignmentRows) {
      const mapped = mapAssignmentRow(row);
      const list = assignmentsByTerritory.get(mapped.territoryId);
      if (list) {
        list.push(mapped);
      } else {
        assignmentsByTerritory.set(mapped.territoryId, [mapped]);
      }
    }

    return territoryRows.map((row) => ({
      territory: mapTerritoryRow(row),
      assignments: assignmentsByTerritory.get(row.id) ?? [],
    }));
  },

  async assign(input: AssignTerritoryInput): Promise<Assignment> {
    const normalizedName = normalizeAssigneeName(input.assigneeName);
    if (!normalizedName) {
      throw new Error('Introdu numele persoanei.');
    }

    const client = getSupabaseClient();
    const { data, error } = await client
      .from('assignments')
      .insert({
        territory_id: input.territoryId,
        assignee_name: normalizedName,
        assigned_at: input.assignedAt,
      })
      .select('id, territory_id, assignee_name, assigned_at, returned_at, created_at')
      .single();

    if (error) {
      if (error.code === '23505') {
        throw new Error('Acest teritoriu este deja atribuit. Reîncarcă lista.');
      }
      throw new Error('Nu am putut salva atribuirea teritoriului.');
    }

    return mapAssignmentRow(data as AssignmentRow);
  },

  async returnTerritory(input: ReturnTerritoryInput): Promise<Assignment> {
    if (!isValidReturnDate(input.assignedAt, input.returnedAt)) {
      throw new Error('Data returnării nu poate fi anterioară datei preluării.');
    }

    const client = getSupabaseClient();
    const { data, error } = await client
      .from('assignments')
      .update({ returned_at: input.returnedAt })
      .eq('id', input.assignmentId)
      .is('returned_at', null)
      .select('id, territory_id, assignee_name, assigned_at, returned_at, created_at')
      .single();

    if (error) {
      throw new Error('Nu am putut marca teritoriul ca returnat.');
    }

    return mapAssignmentRow(data as AssignmentRow);
  },

  async updateLocality(input: UpdateLocalityInput): Promise<Territory> {
    const normalizedLocality = normalizeLocality(input.locality);
    const client = getSupabaseClient();

    const { data, error } = await client
      .from('territories')
      .update({ locality: normalizedLocality })
      .eq('id', input.territoryId)
      .select('id, locality, created_at')
      .single();

    if (error) {
      throw new Error('Nu am putut salva localitatea.');
    }

    return mapTerritoryRow(data as TerritoryRow);
  },
};
