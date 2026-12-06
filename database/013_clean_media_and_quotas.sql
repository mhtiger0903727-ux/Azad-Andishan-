begin;
-- Only clean, published media can be fetched publicly through short-lived signed URLs.
grant select on public.post_media to anon;
create policy media_clean_public_read on public.post_media for select to anon,authenticated using(scan_status='clean' and exists(select 1 from public.posts p where p.id=post_id and p.author_id=uploader_id));
drop policy azad_media_owner_read on storage.objects;
create policy azad_media_clean_read on storage.objects for select to anon,authenticated using(
 bucket_id='azad-media' and exists(select 1 from public.post_media m where m.object_path=name and m.scan_status='clean')
);
create function azad_private.media_quota() returns trigger language plpgsql security definer set search_path='' as $$
begin
 perform pg_catalog.pg_advisory_xact_lock(pg_catalog.hashtextextended(new.uploader_id::text,0));
 if not exists(select 1 from public.posts p where p.id=new.post_id and p.author_id=new.uploader_id) then raise exception 'post owner mismatch' using errcode='42501';end if;
 if exists(select 1 from public.suspensions s where s.user_id=new.uploader_id and s.until_at>now()) then raise exception 'account suspended' using errcode='42501';end if;
 if (select count(*) from public.post_media where post_id=new.post_id)>=4 then raise exception 'media count limit' using errcode='P0001';end if;
 if coalesce((select sum(bytes) from public.post_media where uploader_id=new.uploader_id),0)+new.bytes>104857600 then raise exception 'media quota exceeded' using errcode='P0001';end if;
 return new;
end $$;
revoke all on function azad_private.media_quota() from public,anon,authenticated;
create trigger enforce_media_quota before insert on public.post_media for each row execute function azad_private.media_quota();
commit;