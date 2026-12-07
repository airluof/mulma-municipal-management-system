begin;

create table public.object_inspections (
  id text primary key default gen_random_uuid()::text,
  object_id text not null references public.amenity_objects(id) on update cascade on delete cascade,
  employee_id text references public.employees(id) on update cascade on delete set null,
  inspection_date date not null default current_date,
  condition text not null check (condition in ('good', 'satisfactory', 'needs_repair', 'critical')),
  findings text not null default '',
  recommendations text not null default '',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index object_inspections_object_id_idx on public.object_inspections(object_id);
create index object_inspections_employee_id_idx on public.object_inspections(employee_id);
create index object_inspections_date_idx on public.object_inspections(inspection_date desc);

alter table public.object_inspections enable row level security;

grant select, insert, update, delete on public.object_inspections to anon, authenticated;

create policy object_inspections_public_demo_all
  on public.object_inspections
  for all to anon
  using (true) with check (true);

create policy object_inspections_authenticated_all
  on public.object_inspections
  for all to authenticated
  using (true) with check (true);

alter table public.audit_logs
  drop constraint if exists audit_logs_entity_type_check;

alter table public.audit_logs
  add constraint audit_logs_entity_type_check
  check (entity_type in ('settlement', 'object', 'work_type', 'task', 'employee', 'inspection', 'user', 'system'));

create or replace function private.audit_object_inspection_change()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_row jsonb;
  v_action text;
  v_actor_name text;
  v_actor_role text;
  v_actor_id uuid;
  v_title text;
begin
  if tg_op = 'DELETE' then
    v_row := pg_catalog.to_jsonb(old);
    v_action := 'delete';
  else
    v_row := pg_catalog.to_jsonb(new);
    v_action := case when tg_op = 'INSERT' then 'create' else 'update' end;
  end if;

  v_actor_id := auth.uid();

  select p.full_name, p.role
    into v_actor_name, v_actor_role
  from public.profiles as p
  where p.id = v_actor_id;

  v_title := 'Осмотр от ' || coalesce(v_row ->> 'inspection_date', '');

  insert into public.audit_logs (
    action_type, entity_type, entity_id, entity_title, description,
    actor_name, actor_role, actor_user_id
  )
  values (
    v_action,
    'inspection',
    v_row ->> 'id',
    v_title,
    case v_action
      when 'create' then 'Добавлен осмотр объекта: ' || v_title
      when 'delete' then 'Удалён осмотр объекта: ' || v_title
      else 'Изменена запись осмотра: ' || v_title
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

revoke all on function private.audit_object_inspection_change() from public, anon, authenticated;

create trigger set_object_inspections_updated_at
before update on public.object_inspections
for each row execute function private.set_updated_at();

create trigger audit_object_inspections
after insert or update or delete on public.object_inspections
for each row execute function private.audit_object_inspection_change();

insert into public.object_inspections
  (id, object_id, employee_id, inspection_date, condition, findings, recommendations)
values
  ('insp-1', 'obj-1', 'emp-1', '2026-11-18', 'needs_repair',
   'На участке дороги выявлены локальные выбоины и разрушение кромки покрытия.',
   'Включить участок в план ямочного ремонта.'),
  ('insp-2', 'obj-2', 'emp-2', '2026-11-24', 'satisfactory',
   'Осветительные приборы работают, отдельные элементы требуют планового обслуживания.',
   'Провести проверку креплений и очистку светильников.'),
  ('insp-3', 'obj-3', 'emp-3', '2026-11-28', 'good',
   'Покрытие дорожек и элементы общественного пространства находятся в хорошем состоянии.',
   'Продолжить плановое содержание территории.'),
  ('insp-4', 'obj-5', 'emp-4', '2026-10-30', 'needs_repair',
   'Обнаружены повреждения отдельных элементов ограждения и покрытия проходов.',
   'Запланировать восстановительные работы.'),
  ('insp-5', 'obj-7', 'emp-1', '2026-11-23', 'critical',
   'Зафиксированы глубокая колейность и размыв участка подъездной дороги.',
   'Организовать первоочередные восстановительные работы.'),
  ('insp-6', 'obj-8', 'emp-5', '2026-11-25', 'satisfactory',
   'Площадка используется по назначению, требуется дополнительная санитарная уборка.',
   'Включить уборку в ближайший план работ.')
on conflict (id) do nothing;

commit;
