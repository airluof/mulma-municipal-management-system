
create schema if not exists private;
revoke all on schema private from public, anon, authenticated;
grant usage on schema private to authenticated;

create table public.settlements (
  id text primary key default gen_random_uuid()::text,
  name text not null,
  type text not null check (type in ('село', 'деревня', 'посёлок')),
  is_admin_center boolean not null default false,
  population_demo integer not null default 0 check (population_demo >= 0),
  area_km2 numeric(10,2) not null default 0 check (area_km2 >= 0),
  postal_code text not null default '',
  description text not null default '',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table public.work_types (
  id text primary key default gen_random_uuid()::text,
  code text not null unique,
  name text not null,
  description text not null default '',
  standard_days integer not null default 1 check (standard_days > 0),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table public.employees (
  id text primary key default gen_random_uuid()::text,
  full_name text not null,
  position text not null,
  phone text not null default '',
  email text not null default '',
  is_active boolean not null default true,
  notes text not null default '',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table public.amenity_objects (
  id text primary key default gen_random_uuid()::text,
  name text not null,
  settlement_id text not null references public.settlements(id) on update cascade on delete restrict,
  category text not null check (category in ('roads', 'lighting', 'public_spaces', 'greenery', 'cemeteries', 'other')),
  description text not null default '',
  address text not null default '',
  condition text not null check (condition in ('good', 'satisfactory', 'needs_repair', 'critical')),
  last_inspection_date date not null default current_date,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table public.work_tasks (
  id text primary key default gen_random_uuid()::text,
  number text not null unique,
  title text not null,
  description text not null default '',
  object_id text not null references public.amenity_objects(id) on update cascade on delete restrict,
  settlement_id text not null references public.settlements(id) on update cascade on delete restrict,
  work_type_id text not null references public.work_types(id) on update cascade on delete restrict,
  assignee_id text references public.employees(id) on update cascade on delete set null,
  priority text not null default 'medium' check (priority in ('low', 'medium', 'high', 'critical')),
  created_at timestamptz not null default now(),
  due_date date not null,
  status text not null default 'new' check (status in ('new', 'in_progress', 'in_review', 'completed', 'cancelled')),
  updated_at timestamptz not null default now()
);

create table public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  full_name text not null default '',
  email text not null default '',
  position text not null default '',
  role text not null default 'viewer' check (role in ('admin', 'staff', 'viewer')),
  is_active boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table public.audit_logs (
  id text primary key default gen_random_uuid()::text,
  timestamp timestamptz not null default now(),
  action_type text not null check (action_type in ('create', 'update', 'delete', 'status_change', 'assignee_change', 'system')),
  entity_type text not null check (entity_type in ('settlement', 'object', 'work_type', 'task', 'employee', 'user', 'system')),
  entity_id text,
  entity_title text not null default '',
  description text not null default '',
  actor_name text not null,
  actor_role text not null check (actor_role in ('admin', 'staff', 'viewer')),
  actor_user_id uuid references auth.users(id) on delete set null
);

create index amenity_objects_settlement_id_idx on public.amenity_objects(settlement_id);
create index amenity_objects_category_idx on public.amenity_objects(category);
create index amenity_objects_condition_idx on public.amenity_objects(condition);
create index work_tasks_settlement_id_idx on public.work_tasks(settlement_id);
create index work_tasks_object_id_idx on public.work_tasks(object_id);
create index work_tasks_work_type_id_idx on public.work_tasks(work_type_id);
create index work_tasks_assignee_id_idx on public.work_tasks(assignee_id);
create index work_tasks_status_idx on public.work_tasks(status);
create index work_tasks_due_date_idx on public.work_tasks(due_date);
create index audit_logs_timestamp_idx on public.audit_logs(timestamp desc);
create index profiles_role_active_idx on public.profiles(role, is_active);

create table private.work_task_number_counters (
  year integer primary key,
  last_value integer not null check (last_value > 0)
);
revoke all on all tables in schema private from public, anon, authenticated;

create or replace function private.current_app_role()
returns text
language sql
stable
security definer
set search_path = ''
as $$
  select p.role
  from public.profiles as p
  where p.id = (select auth.uid())
    and p.is_active = true
  limit 1
$$;
revoke all on function private.current_app_role() from public, anon;
grant execute on function private.current_app_role() to authenticated;

create or replace function private.set_updated_at()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  new.updated_at := pg_catalog.now();
  return new;
end;
$$;

create or replace function private.assign_work_task_number()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_year integer;
  v_sequence integer;
begin
  v_year := extract(year from coalesce(new.created_at, pg_catalog.now()))::integer;

  insert into private.work_task_number_counters (year, last_value)
  values (v_year, 1)
  on conflict (year)
  do update set last_value = private.work_task_number_counters.last_value + 1
  returning last_value into v_sequence;

  new.number := 'ЗД-' || v_year::text || '-' || pg_catalog.lpad(v_sequence::text, 3, '0');
  return new;
end;
$$;

create or replace function private.check_task_settlement()
returns trigger
language plpgsql
set search_path = ''
as $$
declare
  v_object_settlement_id text;
begin
  select o.settlement_id
    into v_object_settlement_id
  from public.amenity_objects as o
  where o.id = new.object_id;

  if v_object_settlement_id is null then
    raise exception 'Указанный объект благоустройства не найден';
  end if;

  if v_object_settlement_id is distinct from new.settlement_id then
    raise exception 'Населённый пункт задачи должен совпадать с населённым пунктом объекта';
  end if;

  return new;
end;
$$;

create or replace function private.audit_row_change()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_row jsonb;
  v_old jsonb;
  v_entity_id text;
  v_entity_title text;
  v_entity_type text;
  v_action text;
  v_actor_name text;
  v_actor_role text;
  v_actor_id uuid;
begin
  if tg_op = 'DELETE' then
    v_row := pg_catalog.to_jsonb(old);
    v_old := v_row;
  else
    v_row := pg_catalog.to_jsonb(new);
    if tg_op = 'UPDATE' then
      v_old := pg_catalog.to_jsonb(old);
    end if;
  end if;

  v_entity_id := v_row ->> 'id';
  v_entity_type := case tg_table_name
    when 'settlements' then 'settlement'
    when 'amenity_objects' then 'object'
    when 'work_types' then 'work_type'
    when 'work_tasks' then 'task'
    when 'employees' then 'employee'
    else 'system'
  end;

  v_entity_title := coalesce(
    v_row ->> 'name',
    v_row ->> 'title',
    v_row ->> 'full_name',
    v_row ->> 'number',
    ''
  );

  if tg_op = 'INSERT' then
    v_action := 'create';
  elsif tg_op = 'DELETE' then
    v_action := 'delete';
  elsif tg_table_name = 'work_tasks' and (v_old ->> 'status') is distinct from (v_row ->> 'status') then
    v_action := 'status_change';
  elsif tg_table_name = 'work_tasks' and (v_old ->> 'assignee_id') is distinct from (v_row ->> 'assignee_id') then
    v_action := 'assignee_change';
  else
    v_action := 'update';
  end if;

  v_actor_id := auth.uid();
  select p.full_name, p.role
    into v_actor_name, v_actor_role
  from public.profiles as p
  where p.id = v_actor_id;

  insert into public.audit_logs (
    action_type, entity_type, entity_id, entity_title, description,
    actor_name, actor_role, actor_user_id
  )
  values (
    v_action,
    v_entity_type,
    v_entity_id,
    v_entity_title,
    case v_action
      when 'create' then 'Создана запись: ' || v_entity_title
      when 'delete' then 'Удалена запись: ' || v_entity_title
      when 'status_change' then 'Изменён статус задачи: ' || v_entity_title
      when 'assignee_change' then 'Изменён ответственный по задаче: ' || v_entity_title
      else 'Изменена запись: ' || v_entity_title
    end,
    coalesce(nullif(v_actor_name, ''), 'Пользователь'),
    coalesce(v_actor_role, 'viewer'),
    v_actor_id
  );

  if tg_op = 'DELETE' then
    return old;
  end if;
  return new;
end;
$$;

create or replace function private.create_profile_for_auth_user()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  insert into public.profiles (id, full_name, email, role, is_active)
  values (
    new.id,
    coalesce(nullif(new.raw_user_meta_data ->> 'full_name', ''), split_part(coalesce(new.email, ''), '@', 1)),
    coalesce(new.email, ''),
    'viewer',
    false
  )
  on conflict (id) do nothing;
  return new;
end;
$$;

create trigger set_settlements_updated_at before update on public.settlements
for each row execute function private.set_updated_at();
create trigger set_work_types_updated_at before update on public.work_types
for each row execute function private.set_updated_at();
create trigger set_employees_updated_at before update on public.employees
for each row execute function private.set_updated_at();
create trigger set_amenity_objects_updated_at before update on public.amenity_objects
for each row execute function private.set_updated_at();
create trigger set_work_tasks_updated_at before update on public.work_tasks
for each row execute function private.set_updated_at();
create trigger set_profiles_updated_at before update on public.profiles
for each row execute function private.set_updated_at();

create trigger assign_work_task_number_before_insert before insert on public.work_tasks
for each row execute function private.assign_work_task_number();
create trigger check_task_settlement_before_write before insert or update of object_id, settlement_id on public.work_tasks
for each row execute function private.check_task_settlement();

create trigger audit_settlements after insert or update or delete on public.settlements
for each row execute function private.audit_row_change();
create trigger audit_amenity_objects after insert or update or delete on public.amenity_objects
for each row execute function private.audit_row_change();
create trigger audit_work_types after insert or update or delete on public.work_types
for each row execute function private.audit_row_change();
create trigger audit_work_tasks after insert or update or delete on public.work_tasks
for each row execute function private.audit_row_change();
create trigger audit_employees after insert or update or delete on public.employees
for each row execute function private.audit_row_change();

create trigger on_auth_user_created
after insert on auth.users
for each row execute function private.create_profile_for_auth_user();

alter table public.settlements enable row level security;
alter table public.work_types enable row level security;
alter table public.employees enable row level security;
alter table public.amenity_objects enable row level security;
alter table public.work_tasks enable row level security;
alter table public.profiles enable row level security;
alter table public.audit_logs enable row level security;

grant usage on schema public to authenticated;
grant select, insert, update, delete on public.settlements, public.work_types, public.employees, public.amenity_objects, public.work_tasks, public.profiles to authenticated;
grant select on public.audit_logs to authenticated;
revoke all on all tables in schema public from anon;

create policy settlements_select_active on public.settlements
for select to authenticated using (private.current_app_role() is not null);
create policy settlements_admin_insert on public.settlements
for insert to authenticated with check (private.current_app_role() = 'admin');
create policy settlements_admin_update on public.settlements
for update to authenticated using (private.current_app_role() = 'admin')
with check (private.current_app_role() = 'admin');
create policy settlements_admin_delete on public.settlements
for delete to authenticated using (private.current_app_role() = 'admin');

create policy work_types_select_active on public.work_types
for select to authenticated using (private.current_app_role() is not null);
create policy work_types_admin_insert on public.work_types
for insert to authenticated with check (private.current_app_role() = 'admin');
create policy work_types_admin_update on public.work_types
for update to authenticated using (private.current_app_role() = 'admin')
with check (private.current_app_role() = 'admin');
create policy work_types_admin_delete on public.work_types
for delete to authenticated using (private.current_app_role() = 'admin');

create policy employees_select_active on public.employees
for select to authenticated using (private.current_app_role() is not null);
create policy employees_admin_insert on public.employees
for insert to authenticated with check (private.current_app_role() = 'admin');
create policy employees_admin_update on public.employees
for update to authenticated using (private.current_app_role() = 'admin')
with check (private.current_app_role() = 'admin');
create policy employees_admin_delete on public.employees
for delete to authenticated using (private.current_app_role() = 'admin');

create policy amenity_objects_select_active on public.amenity_objects
for select to authenticated using (private.current_app_role() is not null);
create policy amenity_objects_staff_insert on public.amenity_objects
for insert to authenticated with check (private.current_app_role() in ('admin', 'staff'));
create policy amenity_objects_staff_update on public.amenity_objects
for update to authenticated using (private.current_app_role() in ('admin', 'staff'))
with check (private.current_app_role() in ('admin', 'staff'));
create policy amenity_objects_admin_delete on public.amenity_objects
for delete to authenticated using (private.current_app_role() = 'admin');

create policy work_tasks_select_active on public.work_tasks
for select to authenticated using (private.current_app_role() is not null);
create policy work_tasks_staff_insert on public.work_tasks
for insert to authenticated with check (private.current_app_role() in ('admin', 'staff'));
create policy work_tasks_staff_update on public.work_tasks
for update to authenticated using (private.current_app_role() in ('admin', 'staff'))
with check (private.current_app_role() in ('admin', 'staff'));
create policy work_tasks_admin_delete on public.work_tasks
for delete to authenticated using (private.current_app_role() = 'admin');

create policy profiles_read_self_or_admin on public.profiles
for select to authenticated
using (id = (select auth.uid()) or private.current_app_role() = 'admin');
create policy profiles_admin_insert on public.profiles
for insert to authenticated with check (private.current_app_role() = 'admin');
create policy profiles_admin_update on public.profiles
for update to authenticated using (private.current_app_role() = 'admin')
with check (private.current_app_role() = 'admin');
create policy profiles_admin_delete on public.profiles
for delete to authenticated using (private.current_app_role() = 'admin');

create policy audit_logs_select_active on public.audit_logs
for select to authenticated using (private.current_app_role() is not null);
