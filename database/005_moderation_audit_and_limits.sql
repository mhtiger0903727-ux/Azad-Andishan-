begin;
create schema if not exists azad_private;
revoke all on schema azad_private from public,anon,authenticated;
create table azad_private.write_limits (
 actor uuid not null references auth.users(id) on delete cascade,
 action text not null,
 window_start timestamptz not null,
 hits int not null check(hits>0),
 primary key(actor,action,window_start)
);
alter table azad_private.write_limits enable row level security;
revoke all on azad_private.write_limits from public,anon,authenticated;
create function azad_private.enforce_write_limit() returns trigger
language plpgsql security definer set search_path = '' as $$
declare actor_id uuid := auth.uid(); n int; max_hits int := TG_ARGV[0]::int;
begin
 if actor_id is null then
   if current_setting('request.jwt.claims',true) is not null and current_setting('request.jwt.claims',true) <> '' then raise exception 'authentication required' using errcode='42501';end if;
   return new;
 end if;
 insert into azad_private.write_limits(actor,action,window_start,hits)
 values(actor_id,TG_TABLE_NAME,pg_catalog.date_trunc('minute',pg_catalog.now()),1)
 on conflict(actor,action,window_start) do update set hits=azad_private.write_limits.hits+1
 returning hits into n;
 if n>max_hits then raise exception 'write rate limit exceeded' using errcode='P0001';end if;
 -- bounded cleanup for this actor/action; no cross-user scanning
 delete from azad_private.write_limits where actor=actor_id and action=TG_TABLE_NAME and window_start<pg_catalog.now()-interval '10 minutes';
 return new;
end $$;
revoke all on function azad_private.enforce_write_limit() from public,anon,authenticated;
create trigger posts_rate before insert or update on public.posts for each row execute function azad_private.enforce_write_limit('5');
create trigger comments_rate before insert or update on public.comments for each row execute function azad_private.enforce_write_limit('12');
create trigger likes_rate before insert on public.likes for each row execute function azad_private.enforce_write_limit('30');
create trigger follows_rate before insert on public.follows for each row execute function azad_private.enforce_write_limit('15');
create trigger reports_rate before insert on public.reports for each row execute function azad_private.enforce_write_limit('5');
create table public.moderation_audit (
 id bigint generated always as identity primary key,
 actor_id uuid not null,
 action text not null check(action in ('report_status','post_delete','comment_delete')),
 target_id uuid not null,
 previous_status text,
 new_status text,
 created_at timestamptz not null default now()
);
create index moderation_audit_actor_idx on public.moderation_audit(actor_id,created_at desc);
alter table public.moderation_audit enable row level security;
revoke all on public.moderation_audit from public,anon,authenticated;
grant select on public.moderation_audit to authenticated;
create policy audit_read on public.moderation_audit for select to authenticated using (
 ((select auth.jwt())->>'aal')='aal2' and (select exists(select 1 from public.staff_roles r where r.user_id=(select auth.uid()) and (r.role='admin' or (r.role='moderator' and actor_id=(select auth.uid())))))
);
create function azad_private.record_moderation() returns trigger
language plpgsql security definer set search_path='' as $$
declare actor_id uuid:=auth.uid();
begin
 if actor_id is null or (auth.jwt()->>'aal') is distinct from 'aal2' or not exists(select 1 from public.staff_roles r where r.user_id=actor_id and r.role in ('admin','moderator')) then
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
end $$;
revoke all on function azad_private.record_moderation() from public,anon,authenticated;
create trigger audit_report_status after update on public.reports for each row execute function azad_private.record_moderation();
create trigger audit_post_delete after delete on public.posts for each row execute function azad_private.record_moderation();
create trigger audit_comment_delete after delete on public.comments for each row execute function azad_private.record_moderation();
commit;