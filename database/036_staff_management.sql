begin;
alter table public.staff_roles add column is_owner boolean not null default false;
alter table public.staff_roles add constraint staff_owner_admin check(not is_owner or role='admin');
create unique index staff_single_owner on public.staff_roles(is_owner) where is_owner;
create table public.staff_records(
 user_id uuid primary key references public.staff_roles(user_id) on delete cascade,
 case_number bigint generated always as identity(start with 200001) unique,
 display_name text not null default 'مدیر' check(char_length(btrim(display_name)) between 2 and 60),
 avatar_media_id uuid references public.post_media(id) on delete set null,
 created_at timestamptz not null default now()
);
create table public.staff_role_changes(
 id uuid primary key default gen_random_uuid(),
 actor_id uuid default auth.uid() references auth.users(id) on delete set null,
 target_id uuid not null,
 role_before text,
 role_after text not null check(role_after in ('admin','moderator','none')),
 created_at timestamptz not null default now()
);
create table public.staff_invite_requests(
 id uuid primary key default gen_random_uuid(),
 actor_id uuid default auth.uid() references auth.users(id) on delete set null,
 email text not null check(char_length(email) between 3 and 254 and email=lower(btrim(email)) and email like '%@%.%'),
 requested_role text not null check(requested_role in ('member','admin','moderator')),
 state text not null default 'pending' check(state in ('pending','sent','cancelled','failed')),
 created_at timestamptz not null default now()
);
create unique index staff_invite_pending_email on public.staff_invite_requests(email) where state='pending';
alter table public.staff_records enable row level security;
alter table public.staff_role_changes enable row level security;
alter table public.staff_invite_requests enable row level security;
revoke all on public.staff_records,public.staff_role_changes,public.staff_invite_requests from public,anon,authenticated;
grant select on public.staff_records,public.staff_role_changes,public.staff_invite_requests to authenticated;
grant update(display_name,avatar_media_id) on public.staff_records to authenticated;
grant insert(target_id,role_after) on public.staff_role_changes to authenticated;
grant insert(email,requested_role) on public.staff_invite_requests to authenticated;
create function azad_private.owner_access() returns boolean language sql stable security definer set search_path='' as $$
 select azad_private.staff_assurance_ok() and exists(select 1 from public.staff_roles r where r.user_id=auth.uid() and r.is_owner and r.role='admin');
$$;
revoke all on function azad_private.owner_access() from public,anon,authenticated;
grant execute on function azad_private.owner_access() to authenticated;
create policy staff_record_self_read on public.staff_records for select to authenticated using(user_id=(select auth.uid()) and (select azad_private.staff_assurance_ok()));
create policy staff_record_owner_read on public.staff_records for select to authenticated using((select azad_private.owner_access()));
create policy staff_record_self_update on public.staff_records for update to authenticated using(user_id=(select auth.uid()) and (select azad_private.staff_assurance_ok())) with check(user_id=(select auth.uid()) and (select azad_private.staff_assurance_ok()));
create policy role_change_owner_read on public.staff_role_changes for select to authenticated using((select azad_private.owner_access()));
create policy role_change_owner_insert on public.staff_role_changes for insert to authenticated with check(actor_id=(select auth.uid()) and (select azad_private.owner_access()));
create policy invite_admin_read on public.staff_invite_requests for select to authenticated using((select azad_private.owner_access()) or (actor_id=(select auth.uid()) and (select azad_private.staff_assurance_ok()) and exists(select 1 from public.staff_roles r where r.user_id=(select auth.uid()) and r.role='admin')));
create policy invite_admin_insert on public.staff_invite_requests for insert to authenticated with check(actor_id=(select auth.uid()) and state='pending' and (select azad_private.staff_assurance_ok()) and exists(select 1 from public.staff_roles r where r.user_id=(select auth.uid()) and r.role='admin') and (requested_role='member' or (select azad_private.owner_access())));
create function azad_private.create_staff_record() returns trigger language plpgsql security definer set search_path='' as $$
begin insert into public.staff_records(user_id) values(new.user_id) on conflict(user_id) do nothing;return new;end;$$;
create function azad_private.check_staff_avatar() returns trigger language plpgsql set search_path='' as $$
begin
 if new.avatar_media_id is not null and not exists(select 1 from public.post_media m where m.id=new.avatar_media_id and m.uploader_id=new.user_id and m.scan_status='clean' and m.mime_type in ('image/jpeg','image/png','image/webp')) then raise exception 'invalid staff avatar';end if;
 return new;
end;$$;
create function azad_private.apply_staff_role_change() returns trigger language plpgsql security definer set search_path='' as $$
begin
 if auth.uid() is distinct from new.actor_id or not azad_private.owner_access() then raise exception 'owner required' using errcode='42501';end if;
 if not exists(select 1 from auth.sessions s where s.user_id=auth.uid() and s.id::text=auth.jwt()->>'session_id' and s.created_at>=now()-interval '10 minutes') then raise exception 'recent sign-in required' using errcode='42501';end if;
 if new.target_id=auth.uid() or exists(select 1 from public.staff_roles r where r.user_id=new.target_id and r.is_owner) then raise exception 'owner protected';end if;
 select role into new.role_before from public.staff_roles where user_id=new.target_id;
 if new.role_after='none' then
  if new.role_before is null then raise exception 'staff role not found';end if;
  delete from public.staff_roles where user_id=new.target_id and not is_owner;
 else
  if not exists(select 1 from auth.users u where u.id=new.target_id and u.email_confirmed_at is not null and not u.is_anonymous and u.deleted_at is null and (u.banned_until is null or u.banned_until<=now())) then raise exception 'verified active account required';end if;
  insert into public.staff_roles(user_id,role,password_only,is_owner) values(new.target_id,new.role_after,false,false)
  on conflict(user_id) do update set role=excluded.role,password_only=false where not public.staff_roles.is_owner;
 end if;
 return new;
end;$$;
create function azad_private.staff_email_directory() returns table(user_id uuid,email text,email_verified boolean,role text,is_owner boolean,case_number bigint,display_name text)
language sql stable security definer set search_path='' as $$
 select r.user_id,u.email::text,u.email_confirmed_at is not null,r.role,r.is_owner,s.case_number,s.display_name
 from public.staff_roles r join auth.users u on u.id=r.user_id join public.staff_records s on s.user_id=r.user_id
 where azad_private.owner_access() and u.deleted_at is null;
$$;
revoke all on function azad_private.create_staff_record(),azad_private.check_staff_avatar(),azad_private.apply_staff_role_change(),azad_private.staff_email_directory() from public,anon,authenticated;
grant execute on function azad_private.staff_email_directory() to authenticated;
create trigger create_staff_record after insert on public.staff_roles for each row execute function azad_private.create_staff_record();
create trigger check_staff_avatar before insert or update of avatar_media_id on public.staff_records for each row execute function azad_private.check_staff_avatar();
create trigger apply_staff_role_change before insert on public.staff_role_changes for each row execute function azad_private.apply_staff_role_change();
create trigger staff_role_change_rate before insert on public.staff_role_changes for each row execute function azad_private.enforce_write_limit('3');
create trigger staff_invite_rate before insert on public.staff_invite_requests for each row execute function azad_private.enforce_write_limit('3');
insert into public.staff_records(user_id) select user_id from public.staff_roles on conflict(user_id) do nothing;
create view public.staff_email_directory with(security_invoker=true) as select * from azad_private.staff_email_directory();
revoke all on public.staff_email_directory from public,anon,authenticated;
grant select on public.staff_email_directory to authenticated;
commit;