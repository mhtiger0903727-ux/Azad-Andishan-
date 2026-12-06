begin;
-- Atomic poll creation with invoker rights; no extra authority.
create function public.create_idea_poll(p_body text,p_category text,p_tags text[],p_options text[]) returns uuid language plpgsql security invoker set search_path='' as $$
declare pid uuid;
begin
 if auth.uid() is null then raise exception 'authentication required' using errcode='42501';end if;
 insert into public.posts(body,category,kind,tags) values(p_body,p_category,'poll',p_tags) returning id into pid;
 insert into public.polls(post_id,options) values(pid,p_options);
 return pid;
end $$;
revoke all on function public.create_idea_poll(text,text,text[],text[]) from public,anon,authenticated;
grant execute on function public.create_idea_poll(text,text,text[],text[]) to authenticated;
create function azad_private.validate_poll() returns trigger language plpgsql security invoker set search_path='' as $$
begin
 if exists(select 1 from unnest(new.options) as o where char_length(btrim(o)) not between 1 and 100) or (select count(distinct lower(btrim(o))) from unnest(new.options) o)<>cardinality(new.options) then raise exception 'invalid poll options' using errcode='23514';end if;return new;
end $$;
revoke all on function azad_private.validate_poll() from public,anon,authenticated;
create trigger validate_poll_options before insert on public.polls for each row execute function azad_private.validate_poll();
alter table public.moderation_audit drop constraint moderation_audit_action_check;
alter table public.moderation_audit add constraint moderation_audit_action_check check(action in ('report_status','post_delete','comment_delete','suspend','unsuspend'));
create function azad_private.audit_suspension() returns trigger language plpgsql security definer set search_path='' as $$
declare actor uuid:=auth.uid();
begin
 if actor is null then if TG_OP='DELETE' then return old;else return new;end if;end if;
 if TG_OP='DELETE' then insert into public.moderation_audit(actor_id,action,target_id,previous_status) values(actor,'unsuspend',old.user_id,old.until_at::text);return old;
 else new.changed_by=actor;new.updated_at=now();insert into public.moderation_audit(actor_id,action,target_id,new_status) values(actor,'suspend',new.user_id,new.until_at::text);return new;end if;
end $$;
revoke all on function azad_private.audit_suspension() from public,anon,authenticated;
create trigger audit_suspension_changes before insert or update or delete on public.suspensions for each row execute function azad_private.audit_suspension();
revoke insert on public.account_deletion_requests from authenticated;
grant insert(user_id) on public.account_deletion_requests to authenticated;
create view public.idea_participation with(security_invoker=true) as
select p.author_id,count(*) as ideas_count,
sum((select count(*) from public.likes l where l.post_id=p.id))::bigint as received_likes,
sum((select count(*) from public.comments c where c.post_id=p.id))::bigint as received_comments
from public.posts p where p.kind='idea' group by p.author_id;
revoke all on public.idea_participation from public,anon,authenticated;
grant select on public.idea_participation to anon,authenticated;
create view public.site_activity with(security_invoker=true) as
select (select count(*) from public.profiles) as profiles_count,
(select count(*) from public.posts) as posts_count,
(select count(*) from public.comments) as comments_count,
(select count(*) from public.posts where created_at>now()-interval '7 days') as posts_last_week,
(select count(*) from public.reports where status='open') as open_reports
where ((select auth.jwt())->>'aal')='aal2' and (select exists(select 1 from public.staff_roles where user_id=(select auth.uid()) and role='admin'));
revoke all on public.site_activity from public,anon,authenticated;
grant select on public.site_activity to authenticated;
create function azad_private.cap_group_size() returns trigger language plpgsql security definer set search_path='' as $$
begin
 perform 1 from public.chat_groups where id=new.group_id for update;
 if (select count(*) from public.group_members where group_id=new.group_id)>=49 then raise exception 'group capacity reached' using errcode='P0001';end if;return new;
end $$;
revoke all on function azad_private.cap_group_size() from public,anon,authenticated;
create trigger group_capacity before insert on public.group_members for each row execute function azad_private.cap_group_size();
commit;