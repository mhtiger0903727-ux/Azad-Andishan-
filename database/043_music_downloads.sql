begin;
alter table public.music_tracks add column download_enabled boolean not null default true,
 add column audio_bytes bigint check(audio_bytes between 1 and 50000000);
grant insert(download_enabled),update(download_enabled) on public.music_tracks to authenticated;
update public.music_tracks t set audio_bytes=(o.metadata->>'size')::bigint
 from storage.objects o where o.bucket_id='azad-music-audio' and o.name=t.audio_path and o.metadata->>'size' ~ '^[0-9]+$';
create or replace function azad_private.music_check_assets() returns trigger language plpgsql security invoker set search_path='' as $$
begin
 select (metadata->>'size')::bigint into new.audio_bytes from storage.objects where bucket_id='azad-music-audio' and name=new.audio_path and metadata->>'mimetype' in ('audio/mpeg','audio/mp4','audio/ogg') and metadata->>'size' ~ '^[0-9]+$';
 if new.audio_bytes is null or new.audio_bytes not between 1 and 50000000 then raise exception 'audio missing or invalid';end if;
 if new.cover_path is not null and not exists(select 1 from storage.objects where bucket_id='azad-music-cover' and name=new.cover_path and metadata->>'mimetype' in ('image/jpeg','image/png','image/webp')) then raise exception 'cover missing or invalid';end if;
 if new.published and new.cover_path is null then raise exception 'cover required for publication';end if;
 new.updated_at=now();return new;
end;$$;
create table public.music_download_stats(
 track_id uuid primary key references public.music_tracks(id) on delete cascade,
 download_count bigint not null default 0 check(download_count>=0),
 window_start timestamptz not null default now(),
 window_count integer not null default 0 check(window_count between 0 and 120)
);
alter table public.music_download_stats enable row level security;
revoke all on public.music_download_stats from public,anon,authenticated;
grant select(track_id,download_count) on public.music_download_stats to anon,authenticated;
create policy music_download_stats_read on public.music_download_stats for select to anon,authenticated using(exists(select 1 from public.music_tracks t where t.id=track_id));
create function azad_private.record_music_download(p_track uuid) returns bigint language plpgsql security definer set search_path='' as $$
declare n bigint;
begin
 -- This is a public download-request counter, not a proof of completed downloads.
 -- Lock the published row to synchronize with disabling downloads/deletion.
 perform 1 from public.music_tracks where id=p_track and published and download_enabled for share;
 if not found then return null;end if;
 insert into public.music_download_stats as s(track_id,download_count,window_start,window_count) values(p_track,1,now(),1)
 on conflict(track_id) do update set
 download_count=s.download_count+case when s.window_start<=now()-interval '1 minute' or s.window_count<120 then 1 else 0 end,
 window_count=case when s.window_start<=now()-interval '1 minute' then 1 else least(120,s.window_count+1) end,
 window_start=case when s.window_start<=now()-interval '1 minute' then now() else s.window_start end
 returning download_count into n;
 return n;
end;$$;
revoke all on function azad_private.record_music_download(uuid) from public,anon,authenticated;
grant execute on function azad_private.record_music_download(uuid) to anon,authenticated;
create function public.record_music_download(p_track uuid) returns bigint language sql security invoker set search_path=''
begin atomic
 select azad_private.record_music_download(p_track);
end;
revoke all on function public.record_music_download(uuid) from public,anon,authenticated;
grant execute on function public.record_music_download(uuid) to anon,authenticated;
commit;