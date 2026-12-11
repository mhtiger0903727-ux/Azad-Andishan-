begin;
-- Media staging stays private until scanning, publication and cleanup are implemented.
insert into storage.buckets(id,name,public,file_size_limit,allowed_mime_types)
values ('azad-media','azad-media',false,20971520,array['image/jpeg','image/png','image/webp','video/mp4','audio/mpeg','audio/mp4','audio/ogg','application/pdf'])
on conflict (id) do nothing;
create table public.post_media (
 id uuid primary key default gen_random_uuid(),
 post_id uuid not null references public.posts(id) on delete cascade,
 uploader_id uuid not null default auth.uid() references public.profiles(id) on delete cascade,
 object_path text not null unique,
 mime_type text not null check(mime_type in ('image/jpeg','image/png','image/webp','video/mp4','audio/mpeg','audio/mp4','audio/ogg','application/pdf')),
 bytes bigint not null check(bytes between 1 and 20971520),
 scan_status text not null default 'pending' check(scan_status in ('pending','clean','rejected')),
 created_at timestamptz not null default now(),
 check(object_path ~ '^[0-9a-f-]{36}/[0-9a-f-]{36}/[0-9a-f-]{36}$'),
 check(split_part(object_path,'/',1)=uploader_id::text and split_part(object_path,'/',2)=post_id::text)
);
create index post_media_post_idx on public.post_media(post_id);
create index post_media_uploader_idx on public.post_media(uploader_id);
alter table public.post_media enable row level security;
revoke all on public.post_media from public,anon,authenticated;
grant select on public.post_media to authenticated;
create policy media_owner_read on public.post_media for select to authenticated using(uploader_id=(select auth.uid()));
-- Intentionally no client INSERT, UPDATE or DELETE grants or object write policies.
-- Server-side validation, scanning and byte verification are required before launch.
create policy azad_media_owner_read on storage.objects for select to authenticated using(
 bucket_id='azad-media' and (storage.foldername(name))[1]=(select auth.uid())::text
);
commit;