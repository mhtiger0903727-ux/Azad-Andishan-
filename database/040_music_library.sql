begin;
create table public.music_tracks(
 id uuid primary key default gen_random_uuid(),
 title text not null check(char_length(btrim(title)) between 1 and 160),
 artist text not null check(char_length(btrim(artist)) between 1 and 120),
 album text not null default '' check(char_length(album)<=160),
 genre text not null default '' check(char_length(genre)<=80),
 credits text not null default '' check(char_length(credits)<=1000),
 release_date date,
 description text not null default '' check(char_length(description)<=5000),
 lyrics text not null default '' check(char_length(lyrics)<=20000),
 audio_path text not null unique check(audio_path ~ '^[0-9a-f-]{36}/[0-9a-f-]{36}\.(mp3|m4a|ogg)$' and split_part(audio_path,'/',1)=id::text),
 cover_path text unique check(cover_path is null or (cover_path ~ '^[0-9a-f-]{36}/[0-9a-f-]{36}\.(jpg|png|webp)$' and split_part(cover_path,'/',1)=id::text)),
 published boolean not null default false,
 created_at timestamptz not null default now(),
 updated_at timestamptz not null default now()
);
alter table public.music_tracks enable row level security;
revoke all on public.music_tracks from public,anon,authenticated;
grant select on public.music_tracks to anon,authenticated;
grant insert(id,title,artist,album,genre,credits,release_date,description,lyrics,audio_path,cover_path,published),update(title,artist,album,genre,credits,release_date,description,lyrics,audio_path,cover_path,published),delete on public.music_tracks to authenticated;
create policy music_published_read on public.music_tracks for select to anon,authenticated using(published);
create policy music_owner_read on public.music_tracks for select to authenticated using((select azad_private.owner_access()));
create policy music_owner_insert on public.music_tracks for insert to authenticated with check((select azad_private.owner_access()));
create policy music_owner_update on public.music_tracks for update to authenticated using((select azad_private.owner_access())) with check((select azad_private.owner_access()));
create policy music_owner_delete on public.music_tracks for delete to authenticated using((select azad_private.owner_access()));
create index music_published_order on public.music_tracks(created_at desc) where published;
insert into storage.buckets(id,name,public,file_size_limit,allowed_mime_types) values
 ('azad-music-audio','azad-music-audio',false,20971520,array['audio/mpeg','audio/mp4','audio/ogg']),
 ('azad-music-cover','azad-music-cover',false,3145728,array['image/jpeg','image/png','image/webp']);
create policy music_storage_published_read on storage.objects for select to anon,authenticated using(
 (bucket_id='azad-music-audio' and exists(select 1 from public.music_tracks t where t.published and t.audio_path=objects.name))
 or (bucket_id='azad-music-cover' and exists(select 1 from public.music_tracks t where t.published and t.cover_path=objects.name)));
create policy music_storage_owner_read on storage.objects for select to authenticated using(bucket_id in ('azad-music-audio','azad-music-cover') and (select azad_private.owner_access()));
create policy music_storage_owner_upload on storage.objects for insert to authenticated with check((select azad_private.owner_access()) and (
 (bucket_id='azad-music-audio' and name ~ '^[0-9a-f-]{36}/[0-9a-f-]{36}\.(mp3|m4a|ogg)$') or
 (bucket_id='azad-music-cover' and name ~ '^[0-9a-f-]{36}/[0-9a-f-]{36}\.(jpg|png|webp)$')));
create policy music_storage_owner_cleanup on storage.objects for delete to authenticated using((select azad_private.owner_access()) and (
 (bucket_id='azad-music-audio' and not exists(select 1 from public.music_tracks t where t.audio_path=objects.name)) or
 (bucket_id='azad-music-cover' and not exists(select 1 from public.music_tracks t where t.cover_path=objects.name))));
create function azad_private.music_check_assets() returns trigger language plpgsql security invoker set search_path='' as $$
begin
 if not azad_private.owner_access() then raise exception 'owner required' using errcode='42501';end if;
 if not exists(select 1 from storage.objects where bucket_id='azad-music-audio' and name=new.audio_path and metadata->>'mimetype' in ('audio/mpeg','audio/mp4','audio/ogg')) then raise exception 'audio missing or invalid';end if;
 if new.cover_path is not null and not exists(select 1 from storage.objects where bucket_id='azad-music-cover' and name=new.cover_path and metadata->>'mimetype' in ('image/jpeg','image/png','image/webp')) then raise exception 'cover missing or invalid';end if;
 if new.published and new.cover_path is null then raise exception 'cover required for publication';end if;
 new.updated_at=now();return new;
end;$$;
revoke all on function azad_private.music_check_assets() from public,anon,authenticated;
create trigger music_validate before insert or update on public.music_tracks for each row execute function azad_private.music_check_assets();
commit;