begin;
-- Stage 2/3: secure session probe for user-authenticated edge requests.
create view public.member_session_status with(security_invoker=true) as
select (select azad_private.session_ok(true)) as ready;
revoke all on public.member_session_status from public,anon,authenticated;
grant select on public.member_session_status to authenticated;

insert into storage.buckets(id,name,public,file_size_limit,allowed_mime_types)
values ('azad-chat-media','azad-chat-media',false,20971520,array['image/jpeg','image/png','image/webp','video/mp4','audio/mpeg','audio/mp4','audio/ogg','audio/webm','application/pdf'])
on conflict(id) do nothing;
create table public.message_media(
 id uuid primary key default gen_random_uuid(),
 direct_message_id uuid references public.direct_messages(id) on delete cascade,
 group_message_id uuid references public.group_messages(id) on delete cascade,
 uploader_id uuid not null references public.profiles(id) on delete cascade,
 object_path text not null unique,
 mime_type text not null check(mime_type in ('image/jpeg','image/png','image/webp','video/mp4','audio/mpeg','audio/mp4','audio/ogg','audio/webm','application/pdf')),
 bytes bigint not null check(bytes between 1 and 20971520),
 created_at timestamptz not null default now(),
 check((direct_message_id is null)<>(group_message_id is null)),
 check(object_path ~ '^[0-9a-f-]{36}/[0-9a-f-]{36}/[0-9a-f-]{36}$'),
 check(split_part(object_path,'/',1)=uploader_id::text and split_part(object_path,'/',2)=coalesce(direct_message_id,group_message_id)::text)
);
create index message_media_dm_idx on public.message_media(direct_message_id);
create index message_media_group_idx on public.message_media(group_message_id);
create index message_media_owner_idx on public.message_media(uploader_id);
alter table public.message_media enable row level security;
revoke all on public.message_media from public,anon,authenticated;
grant select on public.message_media to authenticated;
grant select,insert on public.message_media to service_role;
grant select on public.direct_messages,public.group_messages to service_role;
create policy message_media_participant_read on public.message_media for select to authenticated using(
 (select azad_private.session_ok(true)) and (
 exists(select 1 from public.direct_messages d where d.id=direct_message_id)
 or exists(select 1 from public.group_messages g where g.id=group_message_id)
 ));
create policy chat_media_participant_read on storage.objects for select to authenticated using(
 bucket_id='azad-chat-media' and (select azad_private.session_ok(true)) and exists(select 1 from public.message_media m where m.object_path=name)
);
-- The only write path remains a trusted scanner-backed server function.
create function azad_private.chat_media_quota() returns trigger language plpgsql security definer set search_path='' as $$
begin
 perform pg_catalog.pg_advisory_xact_lock(pg_catalog.hashtextextended(new.uploader_id::text,0));
 if not (exists(select 1 from public.direct_messages d where d.id=new.direct_message_id and d.sender_id=new.uploader_id)
 or exists(select 1 from public.group_messages g where g.id=new.group_message_id and g.sender_id=new.uploader_id)) then
 raise exception 'message owner mismatch' using errcode='42501';end if;
 if exists(select 1 from public.suspensions s where s.user_id=new.uploader_id and s.until_at>now()) then raise exception 'account suspended' using errcode='42501';end if;
 if (select count(*) from public.message_media where coalesce(direct_message_id,group_message_id)=coalesce(new.direct_message_id,new.group_message_id))>=4 then raise exception 'attachment count limit' using errcode='P0001';end if;
 if coalesce((select sum(bytes) from public.message_media where uploader_id=new.uploader_id),0)+coalesce((select sum(bytes) from public.post_media where uploader_id=new.uploader_id),0)+new.bytes>104857600 then raise exception 'media quota exceeded' using errcode='P0001';end if;
 return new;
end $$;
revoke all on function azad_private.chat_media_quota() from public,anon,authenticated;
create trigger enforce_chat_media_quota before insert on public.message_media for each row execute function azad_private.chat_media_quota();
create or replace function azad_private.media_quota() returns trigger language plpgsql security definer set search_path='' as $$
begin
 perform pg_catalog.pg_advisory_xact_lock(pg_catalog.hashtextextended(new.uploader_id::text,0));
 if not exists(select 1 from public.posts p where p.id=new.post_id and p.author_id=new.uploader_id) then raise exception 'post owner mismatch' using errcode='42501';end if;
 if exists(select 1 from public.suspensions s where s.user_id=new.uploader_id and s.until_at>now()) then raise exception 'account suspended' using errcode='42501';end if;
 if (select count(*) from public.post_media where post_id=new.post_id)>=4 then raise exception 'media count limit' using errcode='P0001';end if;
 if coalesce((select sum(bytes) from public.post_media where uploader_id=new.uploader_id),0)+coalesce((select sum(bytes) from public.message_media where uploader_id=new.uploader_id),0)+new.bytes>104857600 then raise exception 'media quota exceeded' using errcode='P0001';end if;
 return new;
end $$;
commit;