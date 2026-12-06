-- Azad Andishan independent database. Apply only to a NEW dedicated project.
-- This is a reviewed-by-design starter schema, not a deployed migration.
begin;
create table public.profiles (
  id uuid primary key references auth.users(id) on delete cascade default auth.uid(),
  display_name text not null check (char_length(btrim(display_name)) between 2 and 60),
  bio text not null default '' check (char_length(bio) <= 500),
  created_at timestamptz not null default now()
);
create table public.posts (
  id uuid primary key default gen_random_uuid(),
  author_id uuid not null default auth.uid() references public.profiles(id) on delete cascade,
  body text not null check (char_length(btrim(body)) between 1 and 10000),
  created_at timestamptz not null default now()
);
create table public.comments (
  id uuid primary key default gen_random_uuid(),
  post_id uuid not null references public.posts(id) on delete cascade,
  author_id uuid not null default auth.uid() references public.profiles(id) on delete cascade,
  body text not null check (char_length(btrim(body)) between 1 and 2000),
  created_at timestamptz not null default now()
);
create table public.likes (
  post_id uuid not null references public.posts(id) on delete cascade,
  user_id uuid not null default auth.uid() references public.profiles(id) on delete cascade,
  primary key (post_id,user_id)
);
create table public.follows (
  follower_id uuid not null default auth.uid() references public.profiles(id) on delete cascade,
  followed_id uuid not null references public.profiles(id) on delete cascade,
  primary key (follower_id,followed_id),
  check (follower_id <> followed_id)
);
create table public.staff_roles (
  user_id uuid primary key references auth.users(id) on delete cascade,
  role text not null check (role in ('moderator','admin'))
);
create table public.reports (
  id uuid primary key default gen_random_uuid(),
  reporter_id uuid not null default auth.uid() references public.profiles(id) on delete cascade,
  post_id uuid not null references public.posts(id) on delete cascade,
  reason text not null check (char_length(btrim(reason)) between 5 and 1000),
  status text not null default 'open' check (status in ('open','reviewed','dismissed')),
  created_at timestamptz not null default now(),
  unique (reporter_id,post_id)
);
create index posts_feed_idx on public.posts(created_at desc,id desc);
create index posts_author_idx on public.posts(author_id);
create index comments_post_idx on public.comments(post_id,created_at);
create index comments_author_idx on public.comments(author_id);
create index likes_user_idx on public.likes(user_id);
create index follows_followed_idx on public.follows(followed_id);
create index reports_post_idx on public.reports(post_id);
create index reports_queue_idx on public.reports(status,created_at);
alter table public.profiles enable row level security;
alter table public.posts enable row level security;
alter table public.comments enable row level security;
alter table public.likes enable row level security;
alter table public.follows enable row level security;
alter table public.staff_roles enable row level security;
alter table public.reports enable row level security;
revoke all on public.profiles,public.posts,public.comments,public.likes,public.follows,public.staff_roles,public.reports from public,anon,authenticated;
grant select on public.profiles,public.posts,public.comments,public.likes to anon,authenticated;
grant insert(display_name,bio),update(display_name,bio) on public.profiles to authenticated;
grant insert(body),update(body),delete on public.posts to authenticated;
grant insert(post_id,body),update(body),delete on public.comments to authenticated;
grant insert(post_id),delete on public.likes to authenticated;
grant select,insert(followed_id),delete on public.follows to authenticated;
grant select on public.staff_roles to authenticated;
grant select,insert(post_id,reason),update(status) on public.reports to authenticated;
create policy profiles_read on public.profiles for select to anon,authenticated using (true);
create policy profiles_create on public.profiles for insert to authenticated with check (id=(select auth.uid()));
create policy profiles_edit on public.profiles for update to authenticated using (id=(select auth.uid())) with check (id=(select auth.uid()));
create policy posts_read on public.posts for select to anon,authenticated using (true);
create policy posts_create on public.posts for insert to authenticated with check (author_id=(select auth.uid()));
create policy posts_edit on public.posts for update to authenticated using (author_id=(select auth.uid())) with check (author_id=(select auth.uid()));
create policy posts_delete on public.posts for delete to authenticated using (author_id=(select auth.uid()));
create policy comments_read on public.comments for select to anon,authenticated using (true);
create policy comments_create on public.comments for insert to authenticated with check (author_id=(select auth.uid()));
create policy comments_edit on public.comments for update to authenticated using (author_id=(select auth.uid())) with check (author_id=(select auth.uid()));
create policy comments_delete on public.comments for delete to authenticated using (author_id=(select auth.uid()));
create policy likes_read on public.likes for select to anon,authenticated using (true);
create policy likes_create on public.likes for insert to authenticated with check (user_id=(select auth.uid()));
create policy likes_delete on public.likes for delete to authenticated using (user_id=(select auth.uid()));
create policy follows_read on public.follows for select to authenticated using (follower_id=(select auth.uid()));
create policy follows_create on public.follows for insert to authenticated with check (follower_id=(select auth.uid()));
create policy follows_delete on public.follows for delete to authenticated using (follower_id=(select auth.uid()));
create policy staff_own_read on public.staff_roles for select to authenticated using (user_id=(select auth.uid()));
-- Staff roles are provisioned only via trusted server/SQL; the client cannot grant roles.
-- Require a second authentication factor for moderation.
create policy posts_staff_delete on public.posts for delete to authenticated using (
  (select auth.jwt()->>'aal')='aal2' and exists(select 1 from public.staff_roles r where r.user_id=(select auth.uid()) and r.role in ('admin','moderator'))
);
create policy comments_staff_delete on public.comments for delete to authenticated using (
  (select auth.jwt()->>'aal')='aal2' and exists(select 1 from public.staff_roles r where r.user_id=(select auth.uid()) and r.role in ('admin','moderator'))
);
create policy reports_create on public.reports for insert to authenticated with check (reporter_id=(select auth.uid()) and status='open');
create policy reports_own_read on public.reports for select to authenticated using (reporter_id=(select auth.uid()));
create policy reports_staff_read on public.reports for select to authenticated using (
  (select auth.jwt()->>'aal')='aal2' and exists(select 1 from public.staff_roles r where r.user_id=(select auth.uid()) and r.role in ('admin','moderator'))
);
create policy reports_staff_update on public.reports for update to authenticated using (
  (select auth.jwt()->>'aal')='aal2' and exists(select 1 from public.staff_roles r where r.user_id=(select auth.uid()) and r.role in ('admin','moderator'))
) with check (
  (select auth.jwt()->>'aal')='aal2' and exists(select 1 from public.staff_roles r where r.user_id=(select auth.uid()) and r.role in ('admin','moderator'))
);
commit;
