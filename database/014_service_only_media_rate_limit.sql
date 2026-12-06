begin;
grant usage on schema azad_private to service_role;
grant select,insert,update,delete on azad_private.write_limits to service_role;
grant select on public.posts,public.profiles,public.suspensions,public.post_media,public.chat_groups,public.account_deletion_requests to service_role;
grant insert on public.post_media to service_role;
create function public.consume_media_upload(p_actor uuid) returns boolean language plpgsql security invoker set search_path='' as $$
declare n int;
begin
 insert into azad_private.write_limits(actor,action,window_start,hits)
 values(p_actor,'media_upload',pg_catalog.date_trunc('minute',now()),1)
 on conflict(actor,action,window_start) do update set hits=azad_private.write_limits.hits+1
 returning hits into n;
 delete from azad_private.write_limits where actor=p_actor and action='media_upload' and window_start<now()-interval '10 minutes';
 return n<=4;
end $$;
revoke all on function public.consume_media_upload(uuid) from public,anon,authenticated;
grant execute on function public.consume_media_upload(uuid) to service_role;
commit;