begin;

do $$
begin
  if not exists (select 1 from pg_catalog.pg_roles where rolname = 'app_viewer') then
    create role app_viewer nologin;
  end if;
  if not exists (select 1 from pg_catalog.pg_roles where rolname = 'app_staff') then
    create role app_staff nologin;
  end if;
  if not exists (select 1 from pg_catalog.pg_roles where rolname = 'app_admin') then
    create role app_admin nologin;
  end if;
end
$$;

grant usage on schema public to app_viewer, app_staff, app_admin;

grant select on public.settlements, public.amenity_objects, public.work_types, public.work_tasks, public.employees, public.object_inspections, public.audit_logs to app_viewer;
grant select on public.settlements, public.amenity_objects, public.work_types, public.work_tasks, public.employees, public.object_inspections, public.audit_logs to app_staff;
grant insert, update on public.amenity_objects, public.work_tasks, public.object_inspections to app_staff;
grant select, insert, update, delete on public.settlements, public.amenity_objects, public.work_types, public.work_tasks, public.employees, public.object_inspections to app_admin;
grant select on public.audit_logs to app_admin;

drop policy if exists settlements_app_viewer_select on public.settlements;
create policy settlements_app_viewer_select on public.settlements for select to app_viewer using (true);
drop policy if exists settlements_app_staff_select on public.settlements;
create policy settlements_app_staff_select on public.settlements for select to app_staff using (true);
drop policy if exists settlements_app_admin_all on public.settlements;
create policy settlements_app_admin_all on public.settlements for all to app_admin using (true) with check (true);

drop policy if exists work_types_app_viewer_select on public.work_types;
create policy work_types_app_viewer_select on public.work_types for select to app_viewer using (true);
drop policy if exists work_types_app_staff_select on public.work_types;
create policy work_types_app_staff_select on public.work_types for select to app_staff using (true);
drop policy if exists work_types_app_admin_all on public.work_types;
create policy work_types_app_admin_all on public.work_types for all to app_admin using (true) with check (true);

drop policy if exists employees_app_viewer_select on public.employees;
create policy employees_app_viewer_select on public.employees for select to app_viewer using (true);
drop policy if exists employees_app_staff_select on public.employees;
create policy employees_app_staff_select on public.employees for select to app_staff using (true);
drop policy if exists employees_app_admin_all on public.employees;
create policy employees_app_admin_all on public.employees for all to app_admin using (true) with check (true);

drop policy if exists amenity_objects_app_viewer_select on public.amenity_objects;
create policy amenity_objects_app_viewer_select on public.amenity_objects for select to app_viewer using (true);
drop policy if exists amenity_objects_app_staff_select on public.amenity_objects;
create policy amenity_objects_app_staff_select on public.amenity_objects for select to app_staff using (true);
drop policy if exists amenity_objects_app_staff_insert on public.amenity_objects;
create policy amenity_objects_app_staff_insert on public.amenity_objects for insert to app_staff with check (true);
drop policy if exists amenity_objects_app_staff_update on public.amenity_objects;
create policy amenity_objects_app_staff_update on public.amenity_objects for update to app_staff using (true) with check (true);
drop policy if exists amenity_objects_app_admin_all on public.amenity_objects;
create policy amenity_objects_app_admin_all on public.amenity_objects for all to app_admin using (true) with check (true);

drop policy if exists work_tasks_app_viewer_select on public.work_tasks;
create policy work_tasks_app_viewer_select on public.work_tasks for select to app_viewer using (true);
drop policy if exists work_tasks_app_staff_select on public.work_tasks;
create policy work_tasks_app_staff_select on public.work_tasks for select to app_staff using (true);
drop policy if exists work_tasks_app_staff_insert on public.work_tasks;
create policy work_tasks_app_staff_insert on public.work_tasks for insert to app_staff with check (true);
drop policy if exists work_tasks_app_staff_update on public.work_tasks;
create policy work_tasks_app_staff_update on public.work_tasks for update to app_staff using (true) with check (true);
drop policy if exists work_tasks_app_admin_all on public.work_tasks;
create policy work_tasks_app_admin_all on public.work_tasks for all to app_admin using (true) with check (true);

drop policy if exists object_inspections_app_viewer_select on public.object_inspections;
create policy object_inspections_app_viewer_select on public.object_inspections for select to app_viewer using (true);
drop policy if exists object_inspections_app_staff_select on public.object_inspections;
create policy object_inspections_app_staff_select on public.object_inspections for select to app_staff using (true);
drop policy if exists object_inspections_app_staff_insert on public.object_inspections;
create policy object_inspections_app_staff_insert on public.object_inspections for insert to app_staff with check (true);
drop policy if exists object_inspections_app_staff_update on public.object_inspections;
create policy object_inspections_app_staff_update on public.object_inspections for update to app_staff using (true) with check (true);
drop policy if exists object_inspections_app_admin_all on public.object_inspections;
create policy object_inspections_app_admin_all on public.object_inspections for all to app_admin using (true) with check (true);

drop policy if exists audit_logs_app_viewer_select on public.audit_logs;
create policy audit_logs_app_viewer_select on public.audit_logs for select to app_viewer using (true);
drop policy if exists audit_logs_app_staff_select on public.audit_logs;
create policy audit_logs_app_staff_select on public.audit_logs for select to app_staff using (true);
drop policy if exists audit_logs_app_admin_select on public.audit_logs;
create policy audit_logs_app_admin_select on public.audit_logs for select to app_admin using (true);

alter table private.work_task_number_counters enable row level security;
revoke all on table private.work_task_number_counters from public, anon, authenticated;

create or replace procedure private.refresh_object_inspection_summary()
language plpgsql
security invoker
set search_path = ''
as $$
begin
  update public.amenity_objects as target
  set last_inspection_date = latest.inspection_date, condition = latest.condition
  from (
    select distinct on (inspection.object_id)
      inspection.object_id, inspection.inspection_date, inspection.condition
    from public.object_inspections as inspection
    order by inspection.object_id, inspection.inspection_date desc, inspection.created_at desc, inspection.id
  ) as latest
  where target.id = latest.object_id
    and (target.last_inspection_date, target.condition) is distinct from (latest.inspection_date, latest.condition);
end;
$$;

revoke all on procedure private.refresh_object_inspection_summary() from public, anon, authenticated;

commit;