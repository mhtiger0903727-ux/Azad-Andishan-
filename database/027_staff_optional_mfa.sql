begin;
-- Owner-approved optional MFA for individually designated administrators only.
-- Existing users and new roles retain mandatory MFA by default.
alter table public.staff_roles add column password_only boolean not null default false;
alter table public.staff_roles add constraint staff_password_only_admin check (not password_only or role='admin');
revoke insert, update, delete on public.staff_roles from anon, authenticated;
create function azad_private.staff_assurance_ok() returns boolean
language sql stable security definer set search_path='' as $$
 select azad_private.session_ok(true) and exists (
  select 1 from public.staff_roles r where r.user_id=auth.uid()
  and r.role in ('admin','moderator')
  and (auth.jwt()->>'aal'='aal2' or (auth.jwt()->>'aal'='aal1' and r.role='admin' and r.password_only))
 );
$$;
revoke all on function azad_private.staff_assurance_ok() from public,anon,authenticated;
grant execute on function azad_private.staff_assurance_ok() to authenticated;
alter policy "deletion_own_read" on public."account_deletion_requests" using (((user_id = ( SELECT auth.uid() AS uid)) OR ((select azad_private.staff_assurance_ok()) AND ( SELECT (EXISTS ( SELECT 1
           FROM staff_roles
          WHERE ((staff_roles.user_id = ( SELECT auth.uid() AS uid)) AND (staff_roles.role = 'admin'::text)))) AS "exists"))));
alter policy "comments_delete" on public."comments" using (((author_id = ( SELECT auth.uid() AS uid)) OR ((select azad_private.staff_assurance_ok()) AND ( SELECT (EXISTS ( SELECT 1
           FROM staff_roles r
          WHERE ((r.user_id = ( SELECT auth.uid() AS uid)) AND (r.role = ANY (ARRAY['admin'::text, 'moderator'::text]))))) AS "exists"))));
alter policy "audit_read" on public."moderation_audit" using (((select azad_private.staff_assurance_ok()) AND ( SELECT (EXISTS ( SELECT 1
           FROM staff_roles r
          WHERE ((r.user_id = ( SELECT auth.uid() AS uid)) AND ((r.role = 'admin'::text) OR ((r.role = 'moderator'::text) AND (moderation_audit.actor_id = ( SELECT auth.uid() AS uid))))))) AS "exists")));
alter policy "posts_delete" on public."posts" using (((author_id = ( SELECT auth.uid() AS uid)) OR ((select azad_private.staff_assurance_ok()) AND ( SELECT (EXISTS ( SELECT 1
           FROM staff_roles r
          WHERE ((r.user_id = ( SELECT auth.uid() AS uid)) AND (r.role = ANY (ARRAY['admin'::text, 'moderator'::text]))))) AS "exists"))));
alter policy "reports_own_read" on public."reports" using (((reporter_id = ( SELECT auth.uid() AS uid)) OR ((select azad_private.staff_assurance_ok()) AND ( SELECT (EXISTS ( SELECT 1
           FROM staff_roles r
          WHERE ((r.user_id = ( SELECT auth.uid() AS uid)) AND (r.role = ANY (ARRAY['admin'::text, 'moderator'::text]))))) AS "exists"))));
alter policy "reports_staff_update" on public."reports" using (((select azad_private.staff_assurance_ok()) AND ( SELECT (EXISTS ( SELECT 1
           FROM staff_roles r
          WHERE ((r.user_id = ( SELECT auth.uid() AS uid)) AND (r.role = ANY (ARRAY['admin'::text, 'moderator'::text]))))) AS "exists"))) with check (((select azad_private.staff_assurance_ok()) AND ( SELECT (EXISTS ( SELECT 1
           FROM staff_roles r
          WHERE ((r.user_id = ( SELECT auth.uid() AS uid)) AND (r.role = ANY (ARRAY['admin'::text, 'moderator'::text]))))) AS "exists")));
alter policy "suspensions_admin_delete" on public."suspensions" using (((select azad_private.staff_assurance_ok()) AND ( SELECT (EXISTS ( SELECT 1
           FROM staff_roles
          WHERE ((staff_roles.user_id = ( SELECT auth.uid() AS uid)) AND (staff_roles.role = 'admin'::text)))) AS "exists")));
alter policy "suspensions_admin_insert" on public."suspensions" with check (((changed_by = ( SELECT auth.uid() AS uid)) AND (select azad_private.staff_assurance_ok()) AND ( SELECT (EXISTS ( SELECT 1
           FROM staff_roles
          WHERE ((staff_roles.user_id = ( SELECT auth.uid() AS uid)) AND (staff_roles.role = 'admin'::text)))) AS "exists")));
alter policy "suspensions_admin_update" on public."suspensions" using (((select azad_private.staff_assurance_ok()) AND ( SELECT (EXISTS ( SELECT 1
           FROM staff_roles
          WHERE ((staff_roles.user_id = ( SELECT auth.uid() AS uid)) AND (staff_roles.role = 'admin'::text)))) AS "exists"))) with check (((select azad_private.staff_assurance_ok()) AND ( SELECT (EXISTS ( SELECT 1
           FROM staff_roles
          WHERE ((staff_roles.user_id = ( SELECT auth.uid() AS uid)) AND (staff_roles.role = 'admin'::text)))) AS "exists")));
alter policy "suspensions_read" on public."suspensions" using (((user_id = ( SELECT auth.uid() AS uid)) OR ((select azad_private.staff_assurance_ok()) AND ( SELECT (EXISTS ( SELECT 1
           FROM staff_roles
          WHERE ((staff_roles.user_id = ( SELECT auth.uid() AS uid)) AND (staff_roles.role = 'admin'::text)))) AS "exists"))));
CREATE OR REPLACE FUNCTION azad_private.health_summary()
 RETURNS jsonb
 LANGUAGE sql
 STABLE SECURITY DEFINER
 SET search_path TO ''
AS $function$
 select case when auth.uid() is not null and azad_private.staff_assurance_ok() and azad_private.session_ok(true)
 and exists(select 1 from public.staff_roles r where r.user_id=auth.uid() and r.role='admin')
 then jsonb_build_object(
 'checked_at',now(),
 'public_tables',(select count(*) from pg_catalog.pg_class c join pg_catalog.pg_namespace n on n.oid=c.relnamespace where n.nspname='public' and c.relkind='r'),
 'rls_tables',(select count(*) from pg_catalog.pg_class c join pg_catalog.pg_namespace n on n.oid=c.relnamespace where n.nspname='public' and c.relkind='r' and c.relrowsecurity),
 'private_media_buckets',(select count(*) from storage.buckets where id in('azad-media','azad-chat-media') and not public),
 'pending_push',(select count(*) from azad_private.push_jobs),
 'recent_errors',(select count(*) from public.health_events where created_at>=now()-interval '24 hours'),
 'error_counts',(select coalesce(jsonb_object_agg(area,n),'{}'::jsonb) from (select area,count(*) as n from public.health_events where created_at>=now()-interval '24 hours' group by area) x),
 'backup_verified',false
 ) else null end
$function$;
CREATE OR REPLACE FUNCTION azad_private.record_moderation()
 RETURNS trigger
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
declare actor_id uuid:=auth.uid();
begin
 if actor_id is null or not azad_private.staff_assurance_ok() or not exists(select 1 from public.staff_roles r where r.user_id=actor_id and r.role in ('admin','moderator')) then
  if TG_OP='DELETE' then return old;else return new;end if;
 end if;
 if TG_TABLE_NAME='reports' and TG_OP='UPDATE' then
  if old.status is distinct from new.status then insert into public.moderation_audit(actor_id,action,target_id,previous_status,new_status) values(actor_id,'report_status',old.id,old.status,new.status);end if;
  return new;
 end if;
 if old.author_id<>actor_id then
  insert into public.moderation_audit(actor_id,action,target_id) values(actor_id,case when TG_TABLE_NAME='posts' then 'post_delete' else 'comment_delete' end,old.id);
 end if;
 return old;
end $function$;
create or replace view public.site_activity with (security_invoker=true) as SELECT ( SELECT count(*) AS count
           FROM profiles) AS profiles_count,
    ( SELECT count(*) AS count
           FROM posts) AS posts_count,
    ( SELECT count(*) AS count
           FROM comments) AS comments_count,
    ( SELECT count(*) AS count
           FROM posts
          WHERE (posts.created_at > (now() - '7 days'::interval))) AS posts_last_week,
    ( SELECT count(*) AS count
           FROM reports
          WHERE (reports.status = 'open'::text)) AS open_reports
  WHERE ((select azad_private.staff_assurance_ok()) AND ( SELECT (EXISTS ( SELECT 1
                   FROM staff_roles
                  WHERE ((staff_roles.user_id = ( SELECT auth.uid() AS uid)) AND (staff_roles.role = 'admin'::text)))) AS "exists"));
commit;
