alter table public.music_tracks add column audio_low_path text, add column audio_medium_path text;
alter table public.music_tracks add constraint music_low_path_valid check (audio_low_path is null or (audio_low_path ~ '^[0-9a-f-]{36}/[0-9a-f-]{36}[.](mp3|m4a|ogg)$' and split_part(audio_low_path,'/',1)=id::text and audio_low_path<>audio_path)), add constraint music_medium_path_valid check (audio_medium_path is null or (audio_medium_path ~ '^[0-9a-f-]{36}/[0-9a-f-]{36}[.](mp3|m4a|ogg)$' and split_part(audio_medium_path,'/',1)=id::text and audio_medium_path<>audio_path and audio_medium_path is distinct from audio_low_path));
grant insert(audio_low_path,audio_medium_path),update(audio_low_path,audio_medium_path) on public.music_tracks to authenticated;
create function azad_private.music_check_quality_assets() returns trigger language plpgsql set search_path='' as $$
declare p text; sz bigint; original_sz bigint; prior_sz bigint;
begin
 select (metadata->>'size')::bigint into original_sz from storage.objects where bucket_id='azad-music-audio' and name=new.audio_path and metadata->>'size' ~ '^[0-9]+$';
 prior_sz:=original_sz;
 foreach p in array array[new.audio_medium_path,new.audio_low_path] loop
   if p is null then continue; end if;
   select (metadata->>'size')::bigint into sz from storage.objects where bucket_id='azad-music-audio' and name=p and metadata->>'mimetype' in ('audio/mpeg','audio/mp4','audio/ogg') and metadata->>'size' ~ '^[0-9]+$';
   if sz is null or sz not between 1 and 50000000 or prior_sz is null or sz>=prior_sz then raise exception 'quality audio missing or not smaller than higher quality'; end if;
   prior_sz:=sz;
 end loop;
 return new;
end;$$;
revoke all on function azad_private.music_check_quality_assets() from public;
create trigger music_validate_quality before insert or update of audio_path,audio_low_path,audio_medium_path on public.music_tracks for each row execute function azad_private.music_check_quality_assets();
alter policy music_storage_published_read on storage.objects using ((bucket_id='azad-music-audio' and exists(select 1 from public.music_tracks t where t.published and objects.name in(t.audio_path,t.audio_low_path,t.audio_medium_path))) or (bucket_id='azad-music-cover' and exists(select 1 from public.music_tracks t where t.published and t.cover_path=objects.name)));
alter policy music_storage_owner_cleanup on storage.objects using ((select azad_private.owner_access()) and ((bucket_id='azad-music-audio' and not exists(select 1 from public.music_tracks t where objects.name in(t.audio_path,t.audio_low_path,t.audio_medium_path))) or (bucket_id='azad-music-cover' and not exists(select 1 from public.music_tracks t where t.cover_path=objects.name))));
