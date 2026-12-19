create table public.studio_gallery (
 id uuid primary key default gen_random_uuid(),
 member_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
 title text not null check (char_length(btrim(title)) between 1 and 120),
 kind text not null check (kind in ('image','video','audio','text')),
 prompt text not null default '' check (char_length(prompt)<=8000),
 favorite boolean not null default false,
 created_at timestamptz not null default now()
);
create index studio_member_recent on public.studio_gallery(member_id,created_at desc);
alter table public.studio_gallery enable row level security;
revoke all on public.studio_gallery from public,anon,authenticated;
grant select, delete on public.studio_gallery to authenticated;
grant insert(id,title,kind,prompt),update(title,favorite) on public.studio_gallery to authenticated;
create policy studio_own on public.studio_gallery for all to authenticated
using (member_id=(select auth.uid()) and (select azad_private.session_ok(true)))
with check (member_id=(select auth.uid()) and (select azad_private.session_ok(true)));
insert into storage.buckets(id,name,public,file_size_limit,allowed_mime_types)
values ('studio-gallery','studio-gallery',false,52428800,array['video/webm','video/mp4','image/png','image/jpeg','image/webp','audio/wav','audio/mpeg','audio/webm','audio/ogg','audio/mp4']);
create policy studio_file_read on storage.objects for select to authenticated
using (bucket_id='studio-gallery' and (select azad_private.session_ok(true)) and split_part(name,'/',1)=(select auth.uid())::text);
create policy studio_file_create on storage.objects for insert to authenticated
with check (bucket_id='studio-gallery' and (select azad_private.session_ok(true))
 and exists(select 1 from public.studio_gallery g where g.kind<>'text' and name=g.member_id::text||'/'||g.id::text and g.member_id=(select auth.uid())));
create policy studio_file_remove on storage.objects for delete to authenticated
using (bucket_id='studio-gallery' and (select azad_private.session_ok(true)) and split_part(name,'/',1)=(select auth.uid())::text);
