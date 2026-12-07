-- Restrict exposed-schema grants to the permissions required by the application.
-- RLS controls rows; these grants also remove table-wide privileges such as TRUNCATE.
begin;

revoke all privileges on all tables in schema public from anon, authenticated;
revoke all privileges on all sequences in schema public from anon, authenticated;

grant usage on schema public to authenticated;

grant select, insert, update, delete
  on public.settlements,
     public.work_types,
     public.employees,
     public.amenity_objects,
     public.work_tasks,
     public.profiles
  to authenticated;

grant select on public.audit_logs to authenticated;

-- Keep future tables/sequences/functions in public from inheriting broad API grants.
alter default privileges for role postgres in schema public
  revoke all on tables from anon, authenticated;
alter default privileges for role postgres in schema public
  revoke all on sequences from anon, authenticated;
alter default privileges for role postgres in schema public
  revoke execute on functions from public, anon, authenticated;

commit;
