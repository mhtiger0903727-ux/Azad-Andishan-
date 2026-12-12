begin;
create table public.member_records(
 user_id uuid primary key references public.profiles(id) on delete cascade,
 case_number bigint generated always as identity (start with 100001) unique,
 created_at timestamptz not null default now()
);
alter table public.member_records enable row level security;
revoke all on public.member_records from public,anon,authenticated;
grant select on public.member_records to authenticated;
create policy member_records_self on public.member_records for select to authenticated using(user_id=(select auth.uid()) and (select azad_private.session_ok(true)));
create policy member_records_admin on public.member_records for select to authenticated using((select azad_private.staff_assurance_ok()) and exists(select 1 from public.staff_roles r where r.user_id=(select auth.uid()) and r.role='admin'));
create function azad_private.create_member_record() returns trigger language plpgsql security definer set search_path='' as $$
begin insert into public.member_records(user_id) values(new.id) on conflict(user_id) do nothing;return new;end;$$;
revoke all on function azad_private.create_member_record() from public,anon,authenticated;
create trigger create_member_record after insert on public.profiles for each row execute function azad_private.create_member_record();
insert into public.member_records(user_id) select id from public.profiles order by created_at,id on conflict(user_id) do nothing;
commit;