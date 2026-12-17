-- =============================================================================
-- RequestFlow Initial PostgreSQL Schema, RLS Policies, and Atomic Workflow RPCs
-- Migration: 001_initial_schema.sql
-- =============================================================================

CREATE EXTENSION IF NOT EXISTS "pgcrypto";

-- -----------------------------------------------------------------------------
-- 1. Domain Enums
-- -----------------------------------------------------------------------------
DO $$
BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_type WHERE typname = 'user_role') THEN
    CREATE TYPE public.user_role AS ENUM ('CREATOR', 'REVIEWER');
  END IF;
  IF NOT EXISTS (SELECT 1 FROM pg_type WHERE typname = 'request_status') THEN
    CREATE TYPE public.request_status AS ENUM (
      'DRAFT',
      'SUBMITTED',
      'APPROVED',
      'REJECTED',
      'CANCELLED'
    );
  END IF;
  IF NOT EXISTS (SELECT 1 FROM pg_type WHERE typname = 'request_priority') THEN
    CREATE TYPE public.request_priority AS ENUM ('LOW', 'MEDIUM', 'HIGH', 'URGENT');
  END IF;
END$$;

-- -----------------------------------------------------------------------------
-- 2. Tables
-- -----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.profiles (
  id UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  full_name TEXT NOT NULL CHECK (char_length(trim(full_name)) >= 2 AND char_length(full_name) <= 120),
  email TEXT NOT NULL UNIQUE,
  role public.user_role NOT NULL DEFAULT 'CREATOR',
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.requests (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  title TEXT NOT NULL CHECK (char_length(trim(title)) >= 3 AND char_length(title) <= 200),
  description TEXT NOT NULL CHECK (char_length(trim(description)) >= 10 AND char_length(description) <= 5000),
  status public.request_status NOT NULL DEFAULT 'DRAFT',
  created_by UUID NOT NULL REFERENCES public.profiles(id) ON DELETE RESTRICT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  submitted_at TIMESTAMPTZ NULL,
  reviewed_at TIMESTAMPTZ NULL,
  reviewed_by UUID NULL REFERENCES public.profiles(id) ON DELETE SET NULL,
  rejection_reason TEXT NULL,
  category TEXT NULL CHECK (category IS NULL OR char_length(trim(category)) <= 100),
  budget NUMERIC(14, 2) NULL CHECK (budget IS NULL OR budget >= 0),
  currency TEXT NULL CHECK (currency IS NULL OR char_length(trim(currency)) BETWEEN 3 AND 10),
  priority public.request_priority NULL,
  ai_extracted_data JSONB NULL,
  version INTEGER NOT NULL DEFAULT 1 CHECK (version >= 1),
  CONSTRAINT requests_rejection_reason_required CHECK (
    status <> 'REJECTED' OR (
      rejection_reason IS NOT NULL AND char_length(trim(rejection_reason)) >= 3
    )
  )
);

CREATE TABLE IF NOT EXISTS public.request_status_history (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  request_id UUID NOT NULL REFERENCES public.requests(id) ON DELETE CASCADE,
  previous_status public.request_status NULL,
  new_status public.request_status NOT NULL,
  changed_by UUID NOT NULL REFERENCES public.profiles(id) ON DELETE RESTRICT,
  comment TEXT NULL CHECK (comment IS NULL OR char_length(comment) <= 1000),
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- -----------------------------------------------------------------------------
-- 3. Indexes
-- -----------------------------------------------------------------------------
CREATE INDEX IF NOT EXISTS idx_profiles_role ON public.profiles(role);
CREATE INDEX IF NOT EXISTS idx_requests_created_by_status ON public.requests(created_by, status);
CREATE INDEX IF NOT EXISTS idx_requests_status_submitted_at ON public.requests(status, submitted_at DESC);
CREATE INDEX IF NOT EXISTS idx_requests_created_at ON public.requests(created_at DESC);
CREATE INDEX IF NOT EXISTS idx_request_status_history_request_id ON public.request_status_history(request_id, created_at ASC);

-- -----------------------------------------------------------------------------
-- 4. Triggers (updated_at, safe profile provisioning, role immutability)
-- -----------------------------------------------------------------------------
CREATE OR REPLACE FUNCTION public.set_updated_at()
RETURNS TRIGGER
LANGUAGE plpgsql
AS $$
BEGIN
  NEW.updated_at = now();
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_profiles_updated_at ON public.profiles;
CREATE TRIGGER trg_profiles_updated_at
  BEFORE UPDATE ON public.profiles
  FOR EACH ROW
  EXECUTE FUNCTION public.set_updated_at();

DROP TRIGGER IF EXISTS trg_requests_updated_at ON public.requests;
CREATE TRIGGER trg_requests_updated_at
  BEFORE UPDATE ON public.requests
  FOR EACH ROW
  EXECUTE FUNCTION public.set_updated_at();

-- Always provision new signups as CREATOR regardless of client metadata
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_full_name TEXT;
BEGIN
  v_full_name := COALESCE(
    NULLIF(trim(NEW.raw_user_meta_data ->> 'full_name'), ''),
    split_part(COALESCE(NEW.email, 'User'), '@', 1)
  );
  IF char_length(v_full_name) < 2 THEN
    v_full_name := 'User';
  END IF;

  INSERT INTO public.profiles (id, full_name, email, role)
  VALUES (NEW.id, left(v_full_name, 120), COALESCE(NEW.email, ''), 'CREATOR')
  ON CONFLICT (id) DO NOTHING;

  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS on_auth_user_created ON auth.users;
CREATE TRIGGER on_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW
  EXECUTE FUNCTION public.handle_new_user();

-- Prevent authenticated users from changing their own role via PostgREST
CREATE OR REPLACE FUNCTION public.prevent_role_self_escalation()
RETURNS TRIGGER
LANGUAGE plpgsql
AS $$
BEGIN
  IF NEW.role IS DISTINCT FROM OLD.role THEN
    IF current_setting('role', true) IN ('authenticated', 'anon') THEN
      RAISE EXCEPTION 'Insufficient privileges to modify user role'
        USING ERRCODE = '42501';
    END IF;
  END IF;
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_profiles_prevent_role_change ON public.profiles;
CREATE TRIGGER trg_profiles_prevent_role_change
  BEFORE UPDATE ON public.profiles
  FOR EACH ROW
  EXECUTE FUNCTION public.prevent_role_self_escalation();

-- -----------------------------------------------------------------------------
-- 5. Helper Functions & Row Level Security (RLS)
-- -----------------------------------------------------------------------------
CREATE OR REPLACE FUNCTION public.current_user_role()
RETURNS public.user_role
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT role FROM public.profiles WHERE id = auth.uid();
$$;

ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.requests ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.request_status_history ENABLE ROW LEVEL SECURITY;

-- Profiles policies
DROP POLICY IF EXISTS profiles_select_self_or_reviewer ON public.profiles;
CREATE POLICY profiles_select_self_or_reviewer
  ON public.profiles
  FOR SELECT
  TO authenticated
  USING (
    id = auth.uid()
    OR public.current_user_role() = 'REVIEWER'
  );

DROP POLICY IF EXISTS profiles_update_self ON public.profiles;
CREATE POLICY profiles_update_self
  ON public.profiles
  FOR UPDATE
  TO authenticated
  USING (id = auth.uid())
  WITH CHECK (id = auth.uid());

-- Requests policies
DROP POLICY IF EXISTS requests_select_creator_or_reviewer ON public.requests;
CREATE POLICY requests_select_creator_or_reviewer
  ON public.requests
  FOR SELECT
  TO authenticated
  USING (
    created_by = auth.uid()
    OR (
      public.current_user_role() = 'REVIEWER'
      AND submitted_at IS NOT NULL
    )
  );

DROP POLICY IF EXISTS requests_insert_creator_draft ON public.requests;
CREATE POLICY requests_insert_creator_draft
  ON public.requests
  FOR INSERT
  TO authenticated
  WITH CHECK (
    created_by = auth.uid()
    AND status = 'DRAFT'
    AND public.current_user_role() = 'CREATOR'
  );

-- Direct table updates are restricted to the Creator's own DRAFT fields only.
-- All workflow status transitions MUST go through transition_request_status().
DROP POLICY IF EXISTS requests_update_creator_draft ON public.requests;
CREATE POLICY requests_update_creator_draft
  ON public.requests
  FOR UPDATE
  TO authenticated
  USING (
    created_by = auth.uid()
    AND status = 'DRAFT'
    AND public.current_user_role() = 'CREATOR'
  )
  WITH CHECK (
    created_by = auth.uid()
    AND status = 'DRAFT'
    AND public.current_user_role() = 'CREATOR'
  );

-- Request status history policies (read-only to authorized viewers; inserts via RPCs)
DROP POLICY IF EXISTS history_select_authorized ON public.request_status_history;
CREATE POLICY history_select_authorized
  ON public.request_status_history
  FOR SELECT
  TO authenticated
  USING (
    EXISTS (
      SELECT 1
      FROM public.requests r
      WHERE r.id = request_id
        AND (
          r.created_by = auth.uid()
          OR (public.current_user_role() = 'REVIEWER' AND r.submitted_at IS NOT NULL)
        )
    )
  );

-- -----------------------------------------------------------------------------
-- 6. Atomic Transaction RPCs (Request Creation + Status Transitions)
-- -----------------------------------------------------------------------------
CREATE OR REPLACE FUNCTION public.create_request_with_history(
  p_actor_id UUID,
  p_title TEXT,
  p_description TEXT,
  p_category TEXT DEFAULT NULL,
  p_budget NUMERIC DEFAULT NULL,
  p_currency TEXT DEFAULT NULL,
  p_priority public.request_priority DEFAULT NULL,
  p_ai_extracted_data JSONB DEFAULT NULL
)
RETURNS public.requests
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_role public.user_role;
  v_request public.requests;
BEGIN
  SELECT role INTO v_role FROM public.profiles WHERE id = p_actor_id;
  IF v_role IS NULL THEN
    RAISE EXCEPTION 'ACTOR_NOT_FOUND';
  END IF;
  IF v_role <> 'CREATOR' THEN
    RAISE EXCEPTION 'FORBIDDEN_ROLE';
  END IF;

  INSERT INTO public.requests (
    title,
    description,
    status,
    created_by,
    category,
    budget,
    currency,
    priority,
    ai_extracted_data
  )
  VALUES (
    trim(p_title),
    trim(p_description),
    'DRAFT',
    p_actor_id,
    NULLIF(trim(p_category), ''),
    p_budget,
    UPPER(NULLIF(trim(p_currency), '')),
    p_priority,
    p_ai_extracted_data
  )
  RETURNING * INTO v_request;

  INSERT INTO public.request_status_history (
    request_id,
    previous_status,
    new_status,
    changed_by,
    comment
  )
  VALUES (
    v_request.id,
    NULL,
    'DRAFT',
    p_actor_id,
    'Request created as Draft'
  );

  RETURN v_request;
END;
$$;

CREATE OR REPLACE FUNCTION public.transition_request_status(
  p_request_id UUID,
  p_actor_id UUID,
  p_next_status public.request_status,
  p_expected_version INTEGER DEFAULT NULL,
  p_comment TEXT DEFAULT NULL,
  p_rejection_reason TEXT DEFAULT NULL
)
RETURNS public.requests
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_actor_role public.user_role;
  v_req public.requests;
  v_updated public.requests;
  v_allowed BOOLEAN := FALSE;
  v_history_comment TEXT;
BEGIN
  SELECT role INTO v_actor_role FROM public.profiles WHERE id = p_actor_id;
  IF v_actor_role IS NULL THEN
    RAISE EXCEPTION 'ACTOR_NOT_FOUND';
  END IF;

  -- Row-level lock prevents concurrent race conditions during status transitions
  SELECT * INTO v_req
  FROM public.requests
  WHERE id = p_request_id
  FOR UPDATE;

  IF NOT FOUND THEN
    RAISE EXCEPTION 'REQUEST_NOT_FOUND';
  END IF;

  IF p_expected_version IS NOT NULL AND v_req.version <> p_expected_version THEN
    RAISE EXCEPTION 'CONCURRENT_MODIFICATION';
  END IF;

  -- Enforce role + ownership authorization
  IF p_next_status IN ('SUBMITTED', 'CANCELLED') THEN
    IF v_actor_role <> 'CREATOR' OR v_req.created_by <> p_actor_id THEN
      RAISE EXCEPTION 'FORBIDDEN_ACTION';
    END IF;
  ELSIF p_next_status IN ('APPROVED', 'REJECTED') THEN
    IF v_actor_role <> 'REVIEWER' THEN
      RAISE EXCEPTION 'FORBIDDEN_ACTION';
    END IF;
  ELSE
    RAISE EXCEPTION 'INVALID_TRANSITION';
  END IF;

  -- Enforce workflow transition matrix
  IF v_req.status = 'DRAFT' AND p_next_status IN ('SUBMITTED', 'CANCELLED') THEN
    v_allowed := TRUE;
  ELSIF v_req.status = 'SUBMITTED' AND p_next_status IN ('APPROVED', 'REJECTED', 'CANCELLED') THEN
    v_allowed := TRUE;
  END IF;

  IF NOT v_allowed THEN
    RAISE EXCEPTION 'INVALID_TRANSITION';
  END IF;

  IF p_next_status = 'REJECTED' AND (p_rejection_reason IS NULL OR char_length(trim(p_rejection_reason)) < 3) THEN
    RAISE EXCEPTION 'REJECTION_REASON_REQUIRED';
  END IF;

  UPDATE public.requests
  SET
    status = p_next_status,
    submitted_at = CASE
      WHEN p_next_status = 'SUBMITTED' THEN now()
      ELSE submitted_at
    END,
    reviewed_at = CASE
      WHEN p_next_status IN ('APPROVED', 'REJECTED') THEN now()
      ELSE reviewed_at
    END,
    reviewed_by = CASE
      WHEN p_next_status IN ('APPROVED', 'REJECTED') THEN p_actor_id
      ELSE reviewed_by
    END,
    rejection_reason = CASE
      WHEN p_next_status = 'REJECTED' THEN trim(p_rejection_reason)
      ELSE rejection_reason
    END,
    version = version + 1,
    updated_at = now()
  WHERE id = p_request_id
  RETURNING * INTO v_updated;

  v_history_comment := COALESCE(
    NULLIF(trim(p_comment), ''),
    CASE p_next_status
      WHEN 'SUBMITTED' THEN 'Submitted for review'
      WHEN 'APPROVED' THEN 'Approved by reviewer'
      WHEN 'REJECTED' THEN trim(p_rejection_reason)
      WHEN 'CANCELLED' THEN 'Cancelled by creator'
      ELSE NULL
    END
  );

  INSERT INTO public.request_status_history (
    request_id,
    previous_status,
    new_status,
    changed_by,
    comment
  )
  VALUES (
    p_request_id,
    v_req.status,
    p_next_status,
    p_actor_id,
    v_history_comment
  );

  RETURN v_updated;
END;
$$;

REVOKE ALL ON FUNCTION public.create_request_with_history(UUID, TEXT, TEXT, TEXT, NUMERIC, TEXT, public.request_priority, JSONB) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.create_request_with_history(UUID, TEXT, TEXT, TEXT, NUMERIC, TEXT, public.request_priority, JSONB) TO service_role;

REVOKE ALL ON FUNCTION public.transition_request_status(UUID, UUID, public.request_status, INTEGER, TEXT, TEXT) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.transition_request_status(UUID, UUID, public.request_status, INTEGER, TEXT, TEXT) TO service_role;

-- -----------------------------------------------------------------------------
-- 7. Explicit Schema & Table Grants for Supabase Roles
-- -----------------------------------------------------------------------------
GRANT USAGE ON SCHEMA public TO anon, authenticated, service_role;

GRANT ALL ON TABLE public.profiles TO service_role;
GRANT ALL ON TABLE public.requests TO service_role;
GRANT ALL ON TABLE public.request_status_history TO service_role;
GRANT ALL ON ALL SEQUENCES IN SCHEMA public TO service_role;

GRANT SELECT, UPDATE ON TABLE public.profiles TO authenticated;
GRANT SELECT, INSERT, UPDATE ON TABLE public.requests TO authenticated;
GRANT SELECT ON TABLE public.request_status_history TO authenticated;

GRANT EXECUTE ON FUNCTION public.current_user_role() TO authenticated, service_role;
