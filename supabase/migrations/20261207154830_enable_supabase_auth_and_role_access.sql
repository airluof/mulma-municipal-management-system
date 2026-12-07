begin;

-- The application now requires a real Supabase Auth session.
-- Remove the previous public demo access from all exposed business tables.
revoke all privileges on all tables in schema public from anon;
revoke all privileges on all sequences in schema public from anon;
revoke usage on schema public from anon;

drop policy if exists settlements_public_demo_all on public.settlements;
drop policy if exists amenity_objects_public_demo_all on public.amenity_objects;
drop policy if exists work_types_public_demo_all on public.work_types;
drop policy if exists work_tasks_public_demo_all on public.work_tasks;
drop policy if exists employees_public_demo_all on public.employees;
drop policy if exists audit_logs_public_demo_read on public.audit_logs;
drop policy if exists object_inspections_public_demo_all on public.object_inspections;

-- Do not let every authenticated account bypass the profile-based role checks.
drop policy if exists object_inspections_authenticated_all on public.object_inspections;

grant usage on schema public to authenticated;
grant select, insert, update, delete on public.object_inspections to authenticated;
grant select on public.audit_logs to authenticated;
grant select on public.profiles to authenticated;

-- Inspections follow the same permissions as the other operational records:
-- all active users may read, staff/admin may add or edit, only admins may delete.
drop policy if exists object_inspections_select_active on public.object_inspections;
create policy object_inspections_select_active
  on public.object_inspections
  for select to authenticated
  using (private.current_app_role() is not null);

drop policy if exists object_inspections_staff_insert on public.object_inspections;
create policy object_inspections_staff_insert
  on public.object_inspections
  for insert to authenticated
  with check (private.current_app_role() in ('admin', 'staff'));

drop policy if exists object_inspections_staff_update on public.object_inspections;
create policy object_inspections_staff_update
  on public.object_inspections
  for update to authenticated
  using (private.current_app_role() in ('admin', 'staff'))
  with check (private.current_app_role() in ('admin', 'staff'));

drop policy if exists object_inspections_admin_delete on public.object_inspections;
create policy object_inspections_admin_delete
  on public.object_inspections
  for delete to authenticated
  using (private.current_app_role() = 'admin');

commit;
