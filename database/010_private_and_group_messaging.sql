begin;
create table public.direct_messages(
 id uuid primary key default gen_random_uuid(),sender_id uuid not null default auth.uid() references public.profiles(id) on delete cascade,
 recipient_id uuid not null references public.profiles(id) on delete cascade,
 body text not null check(char_length(btrim(body)) between 1 and 4000),created_at timestamptz not null default now(),read_at timestamptz,
 check(sender_id<>recipient_id));
create table public.chat_groups(
 id uuid primary key default gen_random_uuid(),owner_id uuid not null default auth.uid() references public.profiles(id) on delete cascade,
 title text not null check(char_length(btrim(title)) between 2 and 80),created_at timestamptz not null default now());
create table public.group_members(
 group_id uuid not null references public.chat_groups(id) on delete cascade,
 user_id uuid not null references public.profiles(id) on delete cascade,
 accepted boolean not null default false,invited_at timestamptz not null default now(),primary key(group_id,user_id));
create table public.group_messages(
 id uuid primary key default gen_random_uuid(),group_id uuid not null references public.chat_groups(id) on delete cascade,
 sender_id uuid not null default auth.uid() references public.profiles(id) on delete cascade,
 body text not null check(char_length(btrim(body)) between 1 and 4000),created_at timestamptz not null default now());
create table public.group_read_markers(
 group_id uuid not null references public.chat_groups(id) on delete cascade,user_id uuid not null default auth.uid() references public.profiles(id) on delete cascade,
 read_at timestamptz not null default now(),primary key(group_id,user_id));
create index dm_recipient_idx on public.direct_messages(recipient_id,created_at desc);
create index dm_sender_idx on public.direct_messages(sender_id,created_at desc);
create index groups_owner_idx on public.chat_groups(owner_id);
create index group_members_user_idx on public.group_members(user_id,accepted);
create index group_messages_feed_idx on public.group_messages(group_id,created_at desc);
create index group_messages_sender_idx on public.group_messages(sender_id);
create index group_markers_user_idx on public.group_read_markers(user_id);
alter table public.direct_messages enable row level security;
alter table public.chat_groups enable row level security;
alter table public.group_members enable row level security;
alter table public.group_messages enable row level security;
alter table public.group_read_markers enable row level security;
revoke all on public.direct_messages,public.chat_groups,public.group_members,public.group_messages,public.group_read_markers from public,anon,authenticated;
grant select,insert(recipient_id,body),update(read_at),delete on public.direct_messages to authenticated;
grant select,insert(title),update(title),delete on public.chat_groups to authenticated;
grant select,insert(group_id,user_id),update(accepted),delete on public.group_members to authenticated;
grant select,insert(group_id,body),delete on public.group_messages to authenticated;
grant select,insert(group_id),update(read_at),delete on public.group_read_markers to authenticated;
create function azad_private.contact_allowed(target uuid, group_invite boolean) returns boolean language sql stable security definer set search_path='' as $$
 select auth.uid() is not null and auth.uid()<>target
 and not exists(select 1 from public.blocks b where (b.user_id=auth.uid() and b.blocked_id=target) or (b.user_id=target and b.blocked_id=auth.uid()))
 and coalesce((select case when group_invite then p.allow_group_invites else p.allow_messages end from public.account_preferences p where p.user_id=target),false)
$$;
create function azad_private.group_owner(g uuid) returns boolean language sql stable security definer set search_path='' as $$
 select auth.uid() is not null and exists(select 1 from public.chat_groups c where c.id=g and c.owner_id=auth.uid())
$$;
create function azad_private.group_access(g uuid, include_pending boolean) returns boolean language sql stable security definer set search_path='' as $$
 select auth.uid() is not null and (exists(select 1 from public.chat_groups c where c.id=g and c.owner_id=auth.uid()) or exists(select 1 from public.group_members m where m.group_id=g and m.user_id=auth.uid() and (m.accepted or include_pending)))
$$;
revoke all on function azad_private.contact_allowed(uuid,boolean),azad_private.group_owner(uuid),azad_private.group_access(uuid,boolean) from public,anon,authenticated;
grant execute on function azad_private.contact_allowed(uuid,boolean),azad_private.group_owner(uuid),azad_private.group_access(uuid,boolean) to authenticated;
create policy dm_participants_read on public.direct_messages for select to authenticated using((select auth.uid()) in (sender_id,recipient_id));
create policy dm_sender_insert on public.direct_messages for insert to authenticated with check(sender_id=(select auth.uid()) and azad_private.contact_allowed(recipient_id,false));
create policy dm_recipient_readmark on public.direct_messages for update to authenticated using(recipient_id=(select auth.uid())) with check(recipient_id=(select auth.uid()));
create policy dm_sender_delete on public.direct_messages for delete to authenticated using(sender_id=(select auth.uid()));
create policy groups_participants_read on public.chat_groups for select to authenticated using(azad_private.group_access(id,true));
create policy groups_owner_create on public.chat_groups for insert to authenticated with check(owner_id=(select auth.uid()));
create policy groups_owner_update on public.chat_groups for update to authenticated using(owner_id=(select auth.uid())) with check(owner_id=(select auth.uid()));
create policy groups_owner_delete on public.chat_groups for delete to authenticated using(owner_id=(select auth.uid()));
create policy members_read on public.group_members for select to authenticated using(user_id=(select auth.uid()) or azad_private.group_owner(group_id));
create policy members_owner_invite on public.group_members for insert to authenticated with check(azad_private.group_owner(group_id) and not accepted and azad_private.contact_allowed(user_id,true));
create policy members_accept on public.group_members for update to authenticated using(user_id=(select auth.uid())) with check(user_id=(select auth.uid()));
create policy members_leave_remove on public.group_members for delete to authenticated using(user_id=(select auth.uid()) or azad_private.group_owner(group_id));
create policy group_messages_read on public.group_messages for select to authenticated using(azad_private.group_access(group_id,false));
create policy group_messages_send on public.group_messages for insert to authenticated with check(sender_id=(select auth.uid()) and azad_private.group_access(group_id,false));
create policy group_messages_delete on public.group_messages for delete to authenticated using(sender_id=(select auth.uid()) or azad_private.group_owner(group_id));
create policy markers_read on public.group_read_markers for select to authenticated using(user_id=(select auth.uid()) and azad_private.group_access(group_id,false));
create policy markers_insert on public.group_read_markers for insert to authenticated with check(user_id=(select auth.uid()) and azad_private.group_access(group_id,false));
create policy markers_update on public.group_read_markers for update to authenticated using(user_id=(select auth.uid()) and azad_private.group_access(group_id,false)) with check(user_id=(select auth.uid()) and azad_private.group_access(group_id,false));
create policy markers_delete on public.group_read_markers for delete to authenticated using(user_id=(select auth.uid()));
create function azad_private.message_notification() returns trigger language plpgsql security definer set search_path='' as $$
begin
 if TG_TABLE_NAME='direct_messages' then insert into public.notifications(user_id,kind,ref_id) values(new.recipient_id,'message',new.id);
 elsif TG_TABLE_NAME='group_members' then insert into public.notifications(user_id,kind,ref_id) values(new.user_id,'group_invite',new.group_id);
 else
 insert into public.notifications(user_id,kind,ref_id)
 select x.user_id,'group_message',new.group_id from (select owner_id as user_id from public.chat_groups where id=new.group_id union select user_id from public.group_members where group_id=new.group_id and accepted) x
 where x.user_id<>new.sender_id and not exists(select 1 from public.blocks b where (b.user_id=x.user_id and b.blocked_id=new.sender_id) or (b.user_id=new.sender_id and b.blocked_id=x.user_id));
 end if;return new;
end $$;
revoke all on function azad_private.message_notification() from public,anon,authenticated;
create trigger dm_notify after insert on public.direct_messages for each row execute function azad_private.message_notification();
create trigger groups_invite_notify after insert on public.group_members for each row execute function azad_private.message_notification();
create trigger group_message_notify after insert on public.group_messages for each row execute function azad_private.message_notification();
create trigger dm_rate before insert on public.direct_messages for each row execute function azad_private.enforce_write_limit('20');
create trigger group_message_rate before insert on public.group_messages for each row execute function azad_private.enforce_write_limit('20');
create trigger group_create_rate before insert on public.chat_groups for each row execute function azad_private.enforce_write_limit('3');
create trigger invite_rate before insert on public.group_members for each row execute function azad_private.enforce_write_limit('10');
create trigger dm_suspended before insert on public.direct_messages for each row execute function azad_private.guard_suspended();
create trigger group_message_suspended before insert on public.group_messages for each row execute function azad_private.guard_suspended();
create trigger groups_suspended before insert or update on public.chat_groups for each row execute function azad_private.guard_suspended();
create trigger group_invite_suspended before insert on public.group_members for each row execute function azad_private.guard_suspended();
commit;