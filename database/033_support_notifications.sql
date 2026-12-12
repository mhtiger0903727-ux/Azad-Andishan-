begin;
create table public.support_threads(
 id uuid primary key default gen_random_uuid(),
 member_id uuid not null default auth.uid() references public.profiles(id) on delete cascade,
 subject text not null check(char_length(btrim(subject)) between 3 and 120),
 initial_body text not null check(char_length(btrim(initial_body)) between 1 and 4000),
 status text not null default 'open' check(status in ('open','closed')),
 created_at timestamptz not null default now(),
 updated_at timestamptz not null default now()
);
create table public.support_messages(
 id uuid primary key default gen_random_uuid(),
 thread_id uuid not null references public.support_threads(id) on delete cascade,
 sender_id uuid default auth.uid() references auth.users(id) on delete set null,
 from_staff boolean not null default false,
 body text not null check(char_length(btrim(body)) between 1 and 4000),
 created_at timestamptz not null default now()
);
create index support_threads_member on public.support_threads(member_id,updated_at desc);
create index support_messages_thread on public.support_messages(thread_id,created_at);
create table public.staff_notifications(
 id uuid primary key default gen_random_uuid(),
 staff_id uuid not null references auth.users(id) on delete cascade,
 kind text not null check(kind in ('support','report')),
 ref_id uuid not null,
 is_read boolean not null default false,
 created_at timestamptz not null default now()
);
create index staff_notifications_recipient on public.staff_notifications(staff_id,created_at desc);
alter table public.support_threads enable row level security;
alter table public.support_messages enable row level security;
alter table public.staff_notifications enable row level security;
revoke all on public.support_threads,public.support_messages,public.staff_notifications from public,anon,authenticated;
grant select on public.support_threads,public.support_messages,public.staff_notifications to authenticated;
grant insert(subject,initial_body) on public.support_threads to authenticated;
grant update(status) on public.support_threads to authenticated;
grant insert(thread_id,body) on public.support_messages to authenticated;
grant update(is_read) on public.staff_notifications to authenticated;
create policy support_thread_member_read on public.support_threads for select to authenticated using(member_id=(select auth.uid()) and (select azad_private.session_ok(true)));
create policy support_thread_member_insert on public.support_threads for insert to authenticated with check(member_id=(select auth.uid()) and (select azad_private.session_ok(true)) and status='open');
create policy support_thread_staff_read on public.support_threads for select to authenticated using((select azad_private.staff_assurance_ok()) and exists(select 1 from public.staff_roles r where r.user_id=(select auth.uid()) and r.role='admin'));
create policy support_thread_staff_update on public.support_threads for update to authenticated using((select azad_private.staff_assurance_ok()) and exists(select 1 from public.staff_roles r where r.user_id=(select auth.uid()) and r.role='admin')) with check((select azad_private.staff_assurance_ok()) and exists(select 1 from public.staff_roles r where r.user_id=(select auth.uid()) and r.role='admin'));
create policy support_messages_read on public.support_messages for select to authenticated using(exists(select 1 from public.support_threads t where t.id=thread_id));
create policy support_messages_insert on public.support_messages for insert to authenticated with check(sender_id=(select auth.uid()) and (select azad_private.session_ok(true)) and exists(select 1 from public.support_threads t where t.id=thread_id and t.status='open' and (t.member_id=(select auth.uid()) or ((select azad_private.staff_assurance_ok()) and exists(select 1 from public.staff_roles r where r.user_id=(select auth.uid()) and r.role='admin')))));
create policy staff_notifications_own_read on public.staff_notifications for select to authenticated using(staff_id=(select auth.uid()) and (select azad_private.staff_assurance_ok()));
create policy staff_notifications_own_update on public.staff_notifications for update to authenticated using(staff_id=(select auth.uid()) and (select azad_private.staff_assurance_ok())) with check(staff_id=(select auth.uid()) and (select azad_private.staff_assurance_ok()));
alter table public.notifications drop constraint notifications_kind_check;
alter table public.notifications add constraint notifications_kind_check check(kind in ('comment','like','follow','message','group_invite','group_message','support_reply','points'));
create function azad_private.support_message_prepare() returns trigger language plpgsql security definer set search_path='' as $$
declare owner_id uuid; thread_status text;
begin
 if auth.uid() is distinct from new.sender_id or not azad_private.session_ok(true) then raise exception 'authentication required' using errcode='42501';end if;
 select member_id,status into owner_id,thread_status from public.support_threads where id=new.thread_id for update;
 if thread_status is distinct from 'open' then raise exception 'ticket closed';end if;
 new.from_staff=azad_private.staff_assurance_ok() and exists(select 1 from public.staff_roles r where r.user_id=auth.uid() and r.role='admin');
 if not new.from_staff and owner_id is distinct from auth.uid() then raise exception 'ticket authorization required' using errcode='42501';end if;
 return new;
end;$$;
create function azad_private.support_notify() returns trigger language plpgsql security definer set search_path='' as $$
declare tid uuid; owner_id uuid;
begin
 if TG_TABLE_NAME='support_threads' then tid=new.id;owner_id=new.member_id;
 elsif TG_TABLE_NAME='support_messages' then
 tid=new.thread_id;select member_id into owner_id from public.support_threads where id=tid;
 update public.support_threads set updated_at=now() where id=tid;
 if new.from_staff then insert into public.notifications(user_id,kind,ref_id) values(owner_id,'support_reply',tid);return new;end if;
 else
 insert into public.staff_notifications(staff_id,kind,ref_id) select user_id,'report',new.id from public.staff_roles where role in ('admin','moderator');
 return new;
 end if;
 insert into public.staff_notifications(staff_id,kind,ref_id) select user_id,'support',tid from public.staff_roles where role='admin';
 return new;
end;$$;
create function azad_private.club_points_notify() returns trigger language plpgsql security definer set search_path='' as $$
begin insert into public.notifications(user_id,kind,ref_id) values(new.member_id,'points',new.id);return new;end;$$;
revoke all on function azad_private.support_message_prepare(),azad_private.support_notify(),azad_private.club_points_notify() from public,anon,authenticated;
create trigger support_thread_rate before insert on public.support_threads for each row execute function azad_private.enforce_write_limit('3');
create trigger support_message_rate before insert on public.support_messages for each row execute function azad_private.enforce_write_limit('10');
create trigger support_prepare before insert on public.support_messages for each row execute function azad_private.support_message_prepare();
create trigger support_thread_notify after insert on public.support_threads for each row execute function azad_private.support_notify();
create trigger support_message_notify after insert on public.support_messages for each row execute function azad_private.support_notify();
create trigger staff_report_notify after insert on public.reports for each row execute function azad_private.support_notify();
create trigger club_points_notify after insert on public.club_points for each row execute function azad_private.club_points_notify();
commit;