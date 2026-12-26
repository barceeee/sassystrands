-- Applied sti360 validations & restrictions (items 1, 2, 5, 6, 7, 8, 9, 10)
-- Excluded per user request: items 3 (auto-deactivate) and 4 (deactivation_reason)

CREATE TABLE IF NOT EXISTS public.user_active_sessions (
  user_id uuid PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  session_id uuid NOT NULL,
  session_created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

ALTER TABLE public.user_active_sessions ENABLE ROW LEVEL SECURITY;
GRANT SELECT ON public.user_active_sessions TO authenticated;

CREATE TABLE IF NOT EXISTS public.system_alerts (
  id bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  kind text NOT NULL,
  status text NOT NULL DEFAULT 'open' CHECK (status IN ('open', 'resolved', 'cancelled')),
  target_user_id uuid REFERENCES auth.users(id),
  details text,
  created_by uuid REFERENCES auth.users(id),
  created_at timestamptz NOT NULL DEFAULT now(),
  expires_at timestamptz,
  resolved_at timestamptz
);

ALTER TABLE public.system_alerts ENABLE ROW LEVEL SECURITY;
GRANT SELECT, INSERT, UPDATE ON public.system_alerts TO authenticated;
