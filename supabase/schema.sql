-- =============================================================================
-- Gestiune Teritorii — Supabase PostgreSQL Schema (Idempotent)
-- Territories range: 3..105 (103 territories)
-- =============================================================================

-- 1. Tables
CREATE TABLE IF NOT EXISTS public.territories (
  id integer PRIMARY KEY CHECK (id >= 3 AND id <= 105),
  locality text,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.assignments (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  territory_id integer NOT NULL REFERENCES public.territories(id) ON DELETE CASCADE,
  assignee_name text NOT NULL CHECK (char_length(btrim(assignee_name)) > 0),
  assigned_at date NOT NULL DEFAULT CURRENT_DATE,
  returned_at date,
  created_at timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT assignments_return_after_assign
    CHECK (returned_at IS NULL OR returned_at >= assigned_at)
);

-- 2. Integrity & Performance Indexes
-- Guarantees at most one active assignment per territory at any time
CREATE UNIQUE INDEX IF NOT EXISTS unique_active_assignment
  ON public.assignments (territory_id)
  WHERE returned_at IS NULL;

CREATE INDEX IF NOT EXISTS idx_assignments_territory_history
  ON public.assignments (territory_id, assigned_at DESC, created_at DESC);

CREATE INDEX IF NOT EXISTS idx_assignments_returned_at
  ON public.assignments (returned_at DESC)
  WHERE returned_at IS NOT NULL;

-- 3. Row Level Security (RLS)
ALTER TABLE public.territories ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.assignments ENABLE ROW LEVEL SECURITY;

-- Territories policies (authenticated users only)
DROP POLICY IF EXISTS territories_authenticated_select ON public.territories;
CREATE POLICY territories_authenticated_select
  ON public.territories
  FOR SELECT
  USING (auth.role() = 'authenticated');

DROP POLICY IF EXISTS territories_authenticated_insert ON public.territories;
CREATE POLICY territories_authenticated_insert
  ON public.territories
  FOR INSERT
  WITH CHECK (auth.role() = 'authenticated');

DROP POLICY IF EXISTS territories_authenticated_update ON public.territories;
CREATE POLICY territories_authenticated_update
  ON public.territories
  FOR UPDATE
  USING (auth.role() = 'authenticated')
  WITH CHECK (auth.role() = 'authenticated');

DROP POLICY IF EXISTS territories_authenticated_delete ON public.territories;
CREATE POLICY territories_authenticated_delete
  ON public.territories
  FOR DELETE
  USING (auth.role() = 'authenticated');

-- Assignments policies (authenticated users only)
DROP POLICY IF EXISTS assignments_authenticated_select ON public.assignments;
CREATE POLICY assignments_authenticated_select
  ON public.assignments
  FOR SELECT
  USING (auth.role() = 'authenticated');

DROP POLICY IF EXISTS assignments_authenticated_insert ON public.assignments;
CREATE POLICY assignments_authenticated_insert
  ON public.assignments
  FOR INSERT
  WITH CHECK (auth.role() = 'authenticated');

DROP POLICY IF EXISTS assignments_authenticated_update ON public.assignments;
CREATE POLICY assignments_authenticated_update
  ON public.assignments
  FOR UPDATE
  USING (auth.role() = 'authenticated')
  WITH CHECK (auth.role() = 'authenticated');

DROP POLICY IF EXISTS assignments_authenticated_delete ON public.assignments;
CREATE POLICY assignments_authenticated_delete
  ON public.assignments
  FOR DELETE
  USING (auth.role() = 'authenticated');

-- 4. Seed: Territories 3 through 105 (103 territories)
INSERT INTO public.territories (id)
SELECT generate_series(3, 105)
ON CONFLICT (id) DO NOTHING;
