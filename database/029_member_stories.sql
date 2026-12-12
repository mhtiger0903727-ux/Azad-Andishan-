begin;
create table public.member_stories(
 id uuid primary key default gen_random_uuid(),
 author_id uuid not null default auth.uid() references public.profiles(id) on delete cascade,
 body text not null check(char_length(btrim(body)) between 1 and 500),
 created_at timestamptz not null default now(),
 expires_at timestamptz not null default (now()+interval '24 hours'),
 hidden_by_staff boolean not null default false
);
create index member_stories_active on public.member_stories(expires_at,created_at desc);
create index member_stories_author on public.member_stories(author_id,created_at desc);
alter table public.member_stories enable row level security;
revoke all on public.member_stories from public,anon,authenticated;
grant select on public.member_stories to anon,authenticated;
grant insert(body),update(hidden_by_staff),delete on public.member_stories to authenticated;
create policy stories_read on public.member_stories for select to anon,authenticated using(expires_at>now() and not hidden_by_staff);
create policy stories_own_read on public.member_stories for select to authenticated using(author_id=(select auth.uid()) and (select azad_private.session_ok(true)));
create policy stories_staff_read on public.member_stories for select to authenticated using((select azad_private.staff_assurance_ok()));
create policy stories_insert on public.member_stories for insert to authenticated with check(author_id=(select auth.uid()) and (select azad_private.session_ok(true)) and exists(select 1 from public.profiles p where p.id=(select auth.uid())) and not exists(select 1 from public.suspensions s where s.user_id=(select auth.uid()) and s.until_at>now()));
create policy stories_own_delete on public.member_stories for delete to authenticated using(author_id=(select auth.uid()) and (select azad_private.session_ok(true)));
create policy stories_staff_update on public.member_stories for update to authenticated using((select azad_private.staff_assurance_ok())) with check((select azad_private.staff_assurance_ok()));
create function azad_private.story_rate() returns trigger language plpgsql security invoker set search_path='' as $$
begin
 perform pg_catalog.pg_advisory_xact_lock(pg_catalog.hashtextextended(new.author_id::text,0));
 if (select count(*) from public.member_stories where author_id=new.author_id and created_at>now()-interval '24 hours')>=10 then raise exception 'story daily limit';end if;
 return new;
end;$$;
revoke all on function azad_private.story_rate() from public,anon,authenticated;
create trigger story_rate before insert on public.member_stories for each row execute function azad_private.story_rate();
commit;