begin;
create table public.site_news (
 id uuid primary key default gen_random_uuid(),
 title text not null check(char_length(btrim(title)) between 3 and 160),
 body text not null check(char_length(btrim(body)) between 1 and 20000),
 published boolean not null default false,
 created_at timestamptz not null default now(),
 updated_at timestamptz not null default now()
);
create index site_news_public_order on public.site_news(created_at desc) where published;
alter table public.site_news enable row level security;
revoke all on public.site_news from public,anon,authenticated;
grant select on public.site_news to anon,authenticated;
grant insert(title,body,published),update(title,body,published),delete on public.site_news to authenticated;
create policy site_news_public_read on public.site_news for select to anon,authenticated using(published);
create policy site_news_admin_read on public.site_news for select to authenticated using((select azad_private.staff_assurance_ok()) and exists(select 1 from public.staff_roles r where r.user_id=(select auth.uid()) and r.role='admin'));
create policy site_news_admin_insert on public.site_news for insert to authenticated with check((select azad_private.staff_assurance_ok()) and exists(select 1 from public.staff_roles r where r.user_id=(select auth.uid()) and r.role='admin'));
create policy site_news_admin_update on public.site_news for update to authenticated using((select azad_private.staff_assurance_ok()) and exists(select 1 from public.staff_roles r where r.user_id=(select auth.uid()) and r.role='admin')) with check((select azad_private.staff_assurance_ok()) and exists(select 1 from public.staff_roles r where r.user_id=(select auth.uid()) and r.role='admin'));
create policy site_news_admin_delete on public.site_news for delete to authenticated using((select azad_private.staff_assurance_ok()) and exists(select 1 from public.staff_roles r where r.user_id=(select auth.uid()) and r.role='admin'));
create function azad_private.news_touch() returns trigger language plpgsql set search_path='' as $$begin new.updated_at=now();return new;end;$$;
revoke all on function azad_private.news_touch() from public,anon,authenticated;
create trigger news_touch before update on public.site_news for each row execute function azad_private.news_touch();
commit;