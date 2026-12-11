begin;
alter table public.posts add column category text not null default 'general' check(category in ('general','science','culture','society','philosophy','art','technology'));
alter table public.posts add column kind text not null default 'post' check(kind in ('post','idea','debate','poll'));
alter table public.posts add column tags text[] not null default '{}' check(cardinality(tags)<=5 and char_length(array_to_string(tags,','))<=150);
grant insert(category,kind,tags),update(category,tags) on public.posts to authenticated;
create index posts_category_feed_idx on public.posts(category,created_at desc);
create index posts_kind_feed_idx on public.posts(kind,created_at desc);
create index posts_tags_idx on public.posts using gin(tags);
create table public.bookmarks(
 user_id uuid not null default auth.uid() references public.profiles(id) on delete cascade,
 post_id uuid not null references public.posts(id) on delete cascade,created_at timestamptz not null default now(),primary key(user_id,post_id));
create table public.polls(
 post_id uuid primary key references public.posts(id) on delete cascade,
 options text[] not null check(cardinality(options) between 2 and 4 and array_ndims(options)=1 and array_lower(options,1)=1 and array_position(options,null) is null and char_length(array_to_string(options,','))<=400),
 closes_at timestamptz not null default (now()+interval '7 days'),
 counts bigint[] not null default array[0,0,0,0]::bigint[]);
create table public.poll_votes(
 post_id uuid not null references public.polls(post_id) on delete cascade,
 user_id uuid not null default auth.uid() references public.profiles(id) on delete cascade,
 choice smallint not null check(choice between 1 and 4),primary key(post_id,user_id));
create table public.account_preferences(
 user_id uuid primary key default auth.uid() references public.profiles(id) on delete cascade,
 allow_messages boolean not null default false,allow_group_invites boolean not null default false);
create table public.blocks(
 user_id uuid not null default auth.uid() references public.profiles(id) on delete cascade,
 blocked_id uuid not null references public.profiles(id) on delete cascade,
 primary key(user_id,blocked_id),check(user_id<>blocked_id));
create table public.notifications(
 id uuid primary key default gen_random_uuid(),user_id uuid not null references public.profiles(id) on delete cascade,
 kind text not null check(kind in ('comment','like','follow','message','group_invite','group_message')),
 ref_id uuid,created_at timestamptz not null default now(),is_read boolean not null default false);
create table public.account_deletion_requests(
 user_id uuid primary key default auth.uid() references public.profiles(id) on delete cascade,
 created_at timestamptz not null default now());
create table public.suspensions(
 user_id uuid primary key references public.profiles(id) on delete cascade,
 until_at timestamptz not null,reason text not null check(char_length(reason) between 5 and 500),
 changed_by uuid not null default auth.uid(),updated_at timestamptz not null default now());
create index bookmarks_post_idx on public.bookmarks(post_id);
create index poll_votes_user_idx on public.poll_votes(user_id);
create index blocks_reverse_idx on public.blocks(blocked_id);
create index notifications_inbox_idx on public.notifications(user_id,created_at desc);
create index notifications_unread_idx on public.notifications(user_id) where not is_read;
alter table public.bookmarks enable row level security;
alter table public.polls enable row level security;
alter table public.poll_votes enable row level security;
alter table public.account_preferences enable row level security;
alter table public.blocks enable row level security;
alter table public.notifications enable row level security;
alter table public.account_deletion_requests enable row level security;
alter table public.suspensions enable row level security;
revoke all on public.bookmarks,public.polls,public.poll_votes,public.account_preferences,public.blocks,public.notifications,public.account_deletion_requests,public.suspensions from public,anon,authenticated;
grant select,insert(post_id),delete on public.bookmarks to authenticated;
grant select on public.polls to anon,authenticated;
grant insert(post_id,options) on public.polls to authenticated;
grant select,insert(post_id,choice) on public.poll_votes to authenticated;
grant select,insert(allow_messages,allow_group_invites),update(allow_messages,allow_group_invites) on public.account_preferences to authenticated;
grant select,insert(blocked_id),delete on public.blocks to authenticated;
grant select,update(is_read),delete on public.notifications to authenticated;
grant select,insert,delete on public.account_deletion_requests to authenticated;
grant select,insert(user_id,until_at,reason),update(until_at,reason),delete on public.suspensions to authenticated;
create policy bookmarks_own_read on public.bookmarks for select to authenticated using(user_id=(select auth.uid()));
create policy bookmarks_own_insert on public.bookmarks for insert to authenticated with check(user_id=(select auth.uid()));
create policy bookmarks_own_delete on public.bookmarks for delete to authenticated using(user_id=(select auth.uid()));
create policy polls_public on public.polls for select to anon,authenticated using(true);
create policy polls_author_create on public.polls for insert to authenticated with check(exists(select 1 from public.posts p where p.id=post_id and p.author_id=(select auth.uid()) and p.kind='poll'));
create policy votes_own_read on public.poll_votes for select to authenticated using(user_id=(select auth.uid()));
create policy votes_own_insert on public.poll_votes for insert to authenticated with check(user_id=(select auth.uid()) and exists(select 1 from public.polls p where p.post_id=poll_votes.post_id and p.closes_at>now() and choice<=cardinality(p.options)));
create policy preferences_own_read on public.account_preferences for select to authenticated using(user_id=(select auth.uid()));
create policy preferences_own_insert on public.account_preferences for insert to authenticated with check(user_id=(select auth.uid()));
create policy preferences_own_update on public.account_preferences for update to authenticated using(user_id=(select auth.uid())) with check(user_id=(select auth.uid()));
create policy blocks_own_read on public.blocks for select to authenticated using(user_id=(select auth.uid()));
create policy blocks_own_insert on public.blocks for insert to authenticated with check(user_id=(select auth.uid()));
create policy blocks_own_delete on public.blocks for delete to authenticated using(user_id=(select auth.uid()));
create policy notifications_own_read on public.notifications for select to authenticated using(user_id=(select auth.uid()));
create policy notifications_own_update on public.notifications for update to authenticated using(user_id=(select auth.uid())) with check(user_id=(select auth.uid()));
create policy notifications_own_delete on public.notifications for delete to authenticated using(user_id=(select auth.uid()));
create policy deletion_own_read on public.account_deletion_requests for select to authenticated using(user_id=(select auth.uid()) or (((select auth.jwt())->>'aal')='aal2' and (select exists(select 1 from public.staff_roles where user_id=(select auth.uid()) and role='admin'))));
create policy deletion_own_insert on public.account_deletion_requests for insert to authenticated with check(user_id=(select auth.uid()));
create policy deletion_own_cancel on public.account_deletion_requests for delete to authenticated using(user_id=(select auth.uid()));
create policy suspensions_read on public.suspensions for select to authenticated using(user_id=(select auth.uid()) or (((select auth.jwt())->>'aal')='aal2' and (select exists(select 1 from public.staff_roles where user_id=(select auth.uid()) and role='admin'))));
create policy suspensions_admin_insert on public.suspensions for insert to authenticated with check(changed_by=(select auth.uid()) and ((select auth.jwt())->>'aal')='aal2' and (select exists(select 1 from public.staff_roles where user_id=(select auth.uid()) and role='admin')));
create policy suspensions_admin_update on public.suspensions for update to authenticated using(((select auth.jwt())->>'aal')='aal2' and (select exists(select 1 from public.staff_roles where user_id=(select auth.uid()) and role='admin'))) with check(((select auth.jwt())->>'aal')='aal2' and (select exists(select 1 from public.staff_roles where user_id=(select auth.uid()) and role='admin')));
create policy suspensions_admin_delete on public.suspensions for delete to authenticated using(((select auth.jwt())->>'aal')='aal2' and (select exists(select 1 from public.staff_roles where user_id=(select auth.uid()) and role='admin')));
create function azad_private.guard_suspended() returns trigger language plpgsql security definer set search_path='' as $$
begin
 if auth.uid() is not null and exists(select 1 from public.suspensions where user_id=auth.uid() and until_at>now()) then raise exception 'account suspended' using errcode='42501';end if;return new;
end $$;
revoke all on function azad_private.guard_suspended() from public,anon,authenticated;
create trigger posts_suspended before insert or update on public.posts for each row execute function azad_private.guard_suspended();
create trigger comments_suspended before insert or update on public.comments for each row execute function azad_private.guard_suspended();
create trigger likes_suspended before insert on public.likes for each row execute function azad_private.guard_suspended();
create trigger follows_suspended before insert on public.follows for each row execute function azad_private.guard_suspended();
create trigger polls_suspended before insert on public.polls for each row execute function azad_private.guard_suspended();
create trigger votes_suspended before insert on public.poll_votes for each row execute function azad_private.guard_suspended();
create function azad_private.count_vote() returns trigger language plpgsql security definer set search_path='' as $$
begin
 if TG_OP='INSERT' then update public.polls set counts[new.choice]=counts[new.choice]+1 where post_id=new.post_id and closes_at>now() and new.choice<=cardinality(options);if not found then raise exception 'poll closed or invalid';end if;return new;
 else update public.polls set counts[old.choice]=greatest(0,counts[old.choice]-1) where post_id=old.post_id;return old;end if;
end $$;
revoke all on function azad_private.count_vote() from public,anon,authenticated;
create trigger tally_votes after insert or delete on public.poll_votes for each row execute function azad_private.count_vote();
create function azad_private.social_notification() returns trigger language plpgsql security definer set search_path='' as $$
declare target uuid;actor uuid;ref uuid;k text;
begin
 if TG_TABLE_NAME='follows' then target=new.followed_id;actor=new.follower_id;ref=actor;k='follow';
 elsif TG_TABLE_NAME='comments' then select author_id into target from public.posts where id=new.post_id;actor=new.author_id;ref=new.post_id;k='comment';
 else select author_id into target from public.posts where id=new.post_id;actor=new.user_id;ref=new.post_id;k='like';end if;
 if target is not null and target<>actor and not exists(select 1 from public.blocks where (user_id=target and blocked_id=actor) or (user_id=actor and blocked_id=target)) then
 insert into public.notifications(user_id,kind,ref_id) values(target,k,ref);end if;return new;
end $$;
revoke all on function azad_private.social_notification() from public,anon,authenticated;
create trigger notify_comment after insert on public.comments for each row execute function azad_private.social_notification();
create trigger notify_like after insert on public.likes for each row execute function azad_private.social_notification();
create trigger notify_follow after insert on public.follows for each row execute function azad_private.social_notification();
create trigger poll_rate before insert on public.polls for each row execute function azad_private.enforce_write_limit('5');
create trigger vote_rate before insert on public.poll_votes for each row execute function azad_private.enforce_write_limit('20');
create trigger bookmark_rate before insert on public.bookmarks for each row execute function azad_private.enforce_write_limit('30');
create view public.weekly_ideas with(security_invoker=true) as
select p.id,p.author_id,p.body,p.created_at,p.category,(select count(*) from public.likes l where l.post_id=p.id) as likes_count,(select count(*) from public.comments c where c.post_id=p.id) as comments_count
from public.posts p where p.kind='idea' and p.created_at>=now()-interval '7 days';
revoke all on public.weekly_ideas from public,anon,authenticated;
grant select on public.weekly_ideas to anon,authenticated;
commit;