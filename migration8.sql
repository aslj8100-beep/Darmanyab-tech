-- ویرایش و حذف فعالیت‌ها برای سرپرست، رئیس و مدیر
create or replace function public.is_sup() returns boolean language sql stable security definer set search_path=public as $$
  select coalesce((select role='admin' or job_pos in ('supervisor','chief','manager') from profiles where id=auth.uid()),false) $$;
create policy rep_sup_upd on reports for update to authenticated using (is_sup()) with check (is_sup());
create policy rep_sup_del on reports for delete to authenticated using (is_sup());
