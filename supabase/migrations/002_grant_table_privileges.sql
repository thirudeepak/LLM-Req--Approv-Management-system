-- =============================================================================
-- Migration: 002_grant_table_privileges.sql
-- Grants required schema, table, and function privileges to Supabase roles.
-- Run this in Supabase SQL Editor if you already ran 001_initial_schema.sql.
-- =============================================================================

GRANT USAGE ON SCHEMA public TO anon, authenticated, service_role;

GRANT ALL ON ALL TABLES IN SCHEMA public TO service_role;
GRANT ALL ON ALL SEQUENCES IN SCHEMA public TO service_role;
GRANT ALL ON ALL ROUTINES IN SCHEMA public TO service_role;

GRANT SELECT, UPDATE ON TABLE public.profiles TO authenticated;
GRANT SELECT, INSERT, UPDATE ON TABLE public.requests TO authenticated;
GRANT SELECT ON TABLE public.request_status_history TO authenticated;

GRANT EXECUTE ON FUNCTION public.current_user_role() TO authenticated, service_role;
GRANT EXECUTE ON FUNCTION public.create_request_with_history(UUID, TEXT, TEXT, TEXT, NUMERIC, TEXT, public.request_priority, JSONB) TO service_role;
GRANT EXECUTE ON FUNCTION public.transition_request_status(UUID, UUID, public.request_status, INTEGER, TEXT, TEXT) TO service_role;
