
alter table public.work_tasks alter column number set default '';
create index audit_logs_actor_user_id_idx on public.audit_logs(actor_user_id);
