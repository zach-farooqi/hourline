-- Lock public tables from the Supabase anon API (PostgREST).
-- Hourline talks to Postgres from the Vercel server with DATABASE_URL,
-- which uses the postgres role and bypasses RLS. Enabling RLS with no
-- policies blocks browser/anon access. That is what the Security Advisor wants.

do $$
declare r record;
begin
  for r in select tablename from pg_tables where schemaname = 'public'
  loop
    execute format('alter table public.%I enable row level security', r.tablename);
  end loop;
end $$;

revoke all on all tables in schema public from anon, authenticated;
revoke all on all sequences in schema public from anon, authenticated;
alter default privileges in schema public revoke all on tables from anon, authenticated;
alter default privileges in schema public revoke all on sequences from anon, authenticated;
