-- Superuser role + unified archive system
-- Moves user management, archive vault, and audit logs to SUPERUSER.

ALTER TABLE public.profiles DROP CONSTRAINT IF EXISTS profiles_role_check;
ALTER TABLE public.profiles ADD CONSTRAINT profiles_role_check
  CHECK (role = ANY (ARRAY['SUPERUSER'::text, 'OWNER'::text, 'ADMIN'::text, 'INVENTORY'::text, 'PRODUCTION'::text, 'QA'::text, 'STATION'::text, 'LEADER'::text]));

CREATE OR REPLACE FUNCTION public.has_perm(p text)
RETURNS boolean
LANGUAGE sql
STABLE SECURITY DEFINER
SET search_path TO 'public', 'pg_temp'
AS $function$
  select coalesce((
    select case
      when p = 'users.manage' then role = 'SUPERUSER'
      when p = 'archive.manage' then role = 'SUPERUSER'
      when p = 'logs.view' then role = 'SUPERUSER'
      when p = 'archive.create' then role in ('SUPERUSER', 'OWNER', 'ADMIN', 'INVENTORY')
      when p = 'production.view' then true
      when p = 'station.scan' then role in ('STATION', 'LEADER')
      when p = 'station.lead' then role = 'LEADER'
      when p = 'receiving.manage' then role in ('OWNER', 'ADMIN', 'INVENTORY')
      when p in ('production.manage', 'qa.manage') then false
      else role in ('OWNER', 'ADMIN', 'INVENTORY')
    end
    from public.profiles where id = auth.uid() and active
  ), false)
$function$;

DROP POLICY IF EXISTS audit_log_select ON public.audit_log;
CREATE POLICY audit_log_select ON public.audit_log
  FOR SELECT TO authenticated
  USING (
    (SELECT public.has_perm('logs.view'::text))
    OR (SELECT public.has_perm('reports.view'::text))
  );

CREATE TABLE IF NOT EXISTS public.archived_records (
  id bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  entity_type text NOT NULL CHECK (entity_type IN (
    'item', 'order', 'sale_bundle', 'or_number', 'import_batch',
    'piece', 'style', 'lace_type', 'lace_size', 'location', 'user'
  )),
  entity_id text NOT NULL,
  label text NOT NULL,
  data jsonb NOT NULL DEFAULT '{}'::jsonb,
  reason text,
  archived_by uuid REFERENCES auth.users(id),
  archived_at timestamptz NOT NULL DEFAULT now(),
  restored_at timestamptz,
  restored_by uuid REFERENCES auth.users(id)
);

CREATE INDEX IF NOT EXISTS archived_records_type_idx ON public.archived_records (entity_type, archived_at DESC);
CREATE INDEX IF NOT EXISTS archived_records_active_idx ON public.archived_records (restored_at) WHERE restored_at IS NULL;

ALTER TABLE public.archived_records ENABLE ROW LEVEL SECURITY;

GRANT SELECT, INSERT, UPDATE, DELETE ON public.archived_records TO authenticated;

DROP POLICY IF EXISTS archived_records_select ON public.archived_records;
CREATE POLICY archived_records_select ON public.archived_records
  FOR SELECT TO authenticated
  USING ((SELECT public.has_perm('archive.manage'::text)));

DROP POLICY IF EXISTS archived_records_insert ON public.archived_records;
CREATE POLICY archived_records_insert ON public.archived_records
  FOR INSERT TO authenticated
  WITH CHECK ((SELECT public.has_perm('archive.create'::text)));

DROP POLICY IF EXISTS archived_records_update ON public.archived_records;
CREATE POLICY archived_records_update ON public.archived_records
  FOR UPDATE TO authenticated
  USING ((SELECT public.has_perm('archive.manage'::text)))
  WITH CHECK ((SELECT public.has_perm('archive.manage'::text)));

DROP POLICY IF EXISTS archived_records_delete ON public.archived_records;
CREATE POLICY archived_records_delete ON public.archived_records
  FOR DELETE TO authenticated
  USING ((SELECT public.has_perm('archive.manage'::text)));
