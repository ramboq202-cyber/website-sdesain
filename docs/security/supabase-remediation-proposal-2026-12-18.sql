-- PROPOSAL ONLY — DO NOT APPLY WITHOUT TESTING ON A SUPABASE BRANCH.
-- RLS helper EXECUTE exposure should be narrowed while preserving policy execution.
-- The exact role grants for Data API tables must be decided after validating the
-- project's exposed schema and expected API endpoints; do not blanket grant DML.
--
-- Proposed safe first hardening for helper RPC exposure:
REVOKE EXECUTE ON FUNCTION public.is_admin() FROM PUBLIC;
REVOKE EXECUTE ON FUNCTION public.is_owner() FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.is_admin() TO authenticated;
GRANT EXECUTE ON FUNCTION public.is_owner() TO authenticated;
--
-- This is intentionally NOT a complete migration. Before applying, verify that
-- PostgREST RLS policy expressions still invoke these helpers as authenticated,
-- and validate no anon workflow relies on either function.
--
-- set_updated_at() requires an explicit, trusted search_path in its source
-- definition. Review every trigger using it before replacing function body.
--
-- Do not change table grants with a blanket GRANT ALL. Design narrow grants per
-- table/action and use SECURITY DEFINER RPC/Edge Function for server-validated
-- order writes, payment changes and order status transitions.
