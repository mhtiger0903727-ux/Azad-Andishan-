begin;
alter table public.profiles add column avatar_media_id uuid references public.post_media(id) on delete set null;
grant select(avatar_media_id) on public.profiles to anon,authenticated;
grant update(avatar_media_id) on public.profiles to authenticated;
create function azad_private.check_profile_avatar() returns trigger language plpgsql set search_path='' as $$
begin
 if new.avatar_media_id is not null and not exists(
 select 1 from public.post_media m where m.id=new.avatar_media_id and m.uploader_id=new.id and m.scan_status='clean' and m.mime_type in ('image/jpeg','image/png','image/webp')
 ) then raise exception 'invalid profile avatar';end if;
 return new;
end;$$;
revoke all on function azad_private.check_profile_avatar() from public,anon,authenticated;
create trigger check_profile_avatar before insert or update of avatar_media_id on public.profiles for each row execute function azad_private.check_profile_avatar();
commit;