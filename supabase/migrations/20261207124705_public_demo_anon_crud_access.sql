-- Public anonymous CRUD is intentionally enabled only for synthetic coursework data.
-- Every visitor can read, create, update, and delete demo registry records.
-- User profiles remain private; audit entries are publicly readable but written by triggers.
begin;

grant usage on schema public to anon;

grant select, insert, update, delete
  on public.settlements,
     public.amenity_objects,
     public.work_types,
     public.work_tasks,
     public.employees
  to anon;

grant select on public.audit_logs to anon;
revoke all privileges on public.profiles from anon;

drop policy if exists settlements_public_demo_all on public.settlements;
create policy settlements_public_demo_all
  on public.settlements for all to anon
  using (true) with check (true);

drop policy if exists amenity_objects_public_demo_all on public.amenity_objects;
create policy amenity_objects_public_demo_all
  on public.amenity_objects for all to anon
  using (true) with check (true);

drop policy if exists work_types_public_demo_all on public.work_types;
create policy work_types_public_demo_all
  on public.work_types for all to anon
  using (true) with check (true);

drop policy if exists work_tasks_public_demo_all on public.work_tasks;
create policy work_tasks_public_demo_all
  on public.work_tasks for all to anon
  using (true) with check (true);

drop policy if exists employees_public_demo_all on public.employees;
create policy employees_public_demo_all
  on public.employees for all to anon
  using (true) with check (true);

drop policy if exists audit_logs_public_demo_read on public.audit_logs;
create policy audit_logs_public_demo_read
  on public.audit_logs for select to anon
  using (true);

commit;
