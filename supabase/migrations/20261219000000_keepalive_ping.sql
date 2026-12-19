-- Keepalive target for the sage-bot tier0 supabase-keepalive.py, which POSTs
-- /rest/v1/rpc/ping daily. Without this function that call returned 404 and
-- the project was paused for inactivity in Nov 2026.
-- Returns a constant; reads no table and exposes no data.
create or replace function public.ping()
returns integer
language sql
stable
security invoker
set search_path = ''
as $$ select 1 $$;

revoke all on function public.ping() from public;
grant execute on function public.ping() to anon, authenticated;
