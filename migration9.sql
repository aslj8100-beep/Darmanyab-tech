-- اجرا در Supabase > SQL Editor
create or replace function public.is_sup() returns boolean language sql stable security definer set search_path=public as $$
  select coalesce((select role='admin' or job_pos in ('supervisor','chief','manager') from profiles where id=auth.uid()),false) $$;

-- پیام اضطراری: فقط سرپرست، رئیس و مدیر می‌توانند بفرستند
drop policy if exists em_ins on emergency_msgs;
create policy em_ins on emergency_msgs for insert to authenticated with check (is_sup() and author_id=auth.uid());

-- پروژه‌های فنی
create table if not exists projects(
  id bigint generated always as identity primary key,
  title text not null,
  description text,
  status text not null default 'doing',
  author_id uuid not null default auth.uid() references profiles(id),
  created_at timestamptz not null default now());
alter table projects enable row level security;
create policy pj_read on projects for select to authenticated using (true);
create policy pj_ins on projects for insert to authenticated with check (is_elevated() and author_id=auth.uid());
create policy pj_upd on projects for update to authenticated using (is_elevated());
create policy pj_del on projects for delete to authenticated using (is_manager());

create table if not exists project_files(
  id bigint generated always as identity primary key,
  project_id bigint not null references projects(id) on delete cascade,
  path text not null,
  kind text not null,
  author_id uuid not null default auth.uid() references profiles(id),
  created_at timestamptz not null default now());
alter table project_files enable row level security;
create policy pf_read on project_files for select to authenticated using (true);
create policy pf_ins on project_files for insert to authenticated with check (is_elevated() and author_id=auth.uid());
create policy pf_del on project_files for delete to authenticated using (is_elevated());
