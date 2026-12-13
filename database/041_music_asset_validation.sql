begin;
-- Invoker trigger relies on the table's owner-only INSERT/UPDATE policies.
-- Do not grant the client USAGE on the private schema just to invoke the helper.
create or replace function azad_private.music_check_assets() returns trigger language plpgsql security invoker set search_path='' as $$
begin
 if not exists(select 1 from storage.objects where bucket_id='azad-music-audio' and name=new.audio_path and metadata->>'mimetype' in ('audio/mpeg','audio/mp4','audio/ogg')) then raise exception 'audio missing or invalid';end if;
 if new.cover_path is not null and not exists(select 1 from storage.objects where bucket_id='azad-music-cover' and name=new.cover_path and metadata->>'mimetype' in ('image/jpeg','image/png','image/webp')) then raise exception 'cover missing or invalid';end if;
 if new.published and new.cover_path is null then raise exception 'cover required for publication';end if;
 new.updated_at=now();return new;
end;$$;
revoke all on function azad_private.music_check_assets() from public,anon,authenticated;
commit;