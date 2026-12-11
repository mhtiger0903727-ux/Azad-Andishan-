begin;
-- Minimal, structured operational events: no URLs, messages, credentials, or raw errors.
create table public.health_events(
 id bigint generated always as identity primary key,
 actor_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
 area text not null check(area in ('feed','account','messages','media','notifications','other')),
 error_class text not null check(error_class in ('network','request','unavailable')),
 created_at timestamptz not null default now());
create index health_events_time_idx on public.health_events(created_at);
alter table public.health_events enable row level security;
revoke all on public.health_events from public,anon,authenticated;
grant insert(area,error_class) on public.health_events to authenticated;
grant usage on sequence public.health_events_id_seq to authenticated;
create policy health_event_insert on public.health_events for insert to authenticated with check(actor_id=(select auth.uid()) and (select azad_private.session_ok(true)));
create trigger health_event_rate before insert on public.health_events for each row execute function azad_private.enforce_write_limit('4');
create function azad_private.prune_health_events() returns trigger language plpgsql security definer set search_path='' as $$
begin
 delete from public.health_events where id in(select id from public.health_events where created_at<now()-interval '7 days' order by created_at limit 1000);
 return new;
end $$;
revoke all on function azad_private.prune_health_events() from public,anon,authenticated;
create trigger prune_old_health_events after insert on public.health_events for each statement execute function azad_private.prune_health_events();

create function azad_private.health_summary() returns jsonb language sql stable security definer set search_path='' as $$
 select case when auth.uid() is not null and auth.jwt()->>'aal'='aal2' and azad_private.session_ok(true)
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
$$;
revoke all on function azad_private.health_summary() from public,anon,authenticated;
grant execute on function azad_private.health_summary() to authenticated;
create view public.site_health with(security_invoker=true) as select azad_private.health_summary() as summary;
revoke all on public.site_health from public,anon,authenticated;
grant select on public.site_health to authenticated;
commit;