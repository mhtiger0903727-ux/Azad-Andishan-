begin;
-- Require a real, current, confirmed account session before authenticated access.
-- Use a non-exposed schema and read only the caller's own authentication state.
create function azad_private.session_ok(require_mfa boolean) returns boolean
language sql stable security definer set search_path='' as $$
 select auth.uid() is not null and exists(
   select 1 from auth.users u join auth.sessions s on s.user_id=u.id
   where u.id=auth.uid() and s.id::text=auth.jwt()->>'session_id'
     and u.email_confirmed_at is not null and not u.is_anonymous
     and u.deleted_at is null and (u.banned_until is null or u.banned_until<=now())
     and (s.not_after is null or s.not_after>now())
     and (
       not require_mfa
       or (
         (auth.jwt()->>'aal'='aal2' and s.aal::text='aal2')
         or (auth.jwt()->>'aal'='aal1' and not exists(
           select 1 from auth.mfa_factors f where f.user_id=u.id and f.status::text='verified'
         ))
       )
     )
 );
$$;
revoke all on function azad_private.session_ok(boolean) from public,anon,authenticated;
grant execute on function azad_private.session_ok(boolean) to authenticated;
-- The existing profiles_launch_gate remains closed.
-- Public read models remain accessible to unauthenticated visitors.
do $$
declare t text; a text;
begin
 foreach t in array array['profiles','posts','comments','likes','polls'] loop
  execute format('create policy session_public_read on public.%I as restrictive for select to authenticated using ((select azad_private.session_ok(false)))',t);
  foreach a in array array['insert','update','delete'] loop
   if a='insert' then
    execute format('create policy session_insert on public.%I as restrictive for insert to authenticated with check ((select azad_private.session_ok(true)))',t);
   elsif a='update' then
    execute format('create policy session_update on public.%I as restrictive for update to authenticated using ((select azad_private.session_ok(true))) with check ((select azad_private.session_ok(true)))',t);
   else
    execute format('create policy session_delete on public.%I as restrictive for delete to authenticated using ((select azad_private.session_ok(true)))',t);
   end if;
  end loop;
 end loop;
 foreach t in array array['follows','reports','staff_roles','moderation_audit','post_media','bookmarks','poll_votes','account_preferences','blocks','notifications','account_deletion_requests','suspensions','direct_messages','chat_groups','group_members','group_messages','group_read_markers'] loop
  execute format('create policy active_account_session on public.%I as restrictive for all to authenticated using ((select azad_private.session_ok(true))) with check ((select azad_private.session_ok(true)))',t);
 end loop;
end $$;
-- Do not read private or clean public media as a stale authenticated session.
-- Signed URLs already issued remain valid until their short expiry.
create policy azad_media_authenticated_session on storage.objects as restrictive for select to authenticated
using(bucket_id<>'azad-media' or (select azad_private.session_ok(true)));
commit;