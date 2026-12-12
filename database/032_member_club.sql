begin;
create table public.member_club(
 member_id uuid primary key references public.profiles(id) on delete cascade,
 referral_code uuid not null unique default gen_random_uuid(),
 show_rank boolean not null default false,
 joined_at timestamptz not null default now()
);
create table public.club_rankings(
 member_id uuid primary key references public.profiles(id) on delete cascade,
 score bigint not null default 0,
 show_rank boolean not null default false
);
create table public.club_points(
 id uuid primary key default gen_random_uuid(),
 member_id uuid not null references public.profiles(id) on delete cascade,
 actor_id uuid default auth.uid() references auth.users(id) on delete set null,
 delta integer not null check(delta between -100 and 100 and delta<>0),
 reason text not null check(char_length(btrim(reason)) between 3 and 500),
 created_at timestamptz not null default now()
);
create index club_points_member_date on public.club_points(member_id,created_at desc);
create index club_rankings_visible on public.club_rankings(score desc) where show_rank;
create table public.member_referrals(
 member_id uuid primary key default auth.uid() references public.profiles(id) on delete cascade,
 referral_code uuid not null,
 inviter_id uuid not null references public.profiles(id) on delete cascade,
 created_at timestamptz not null default now(),
 check(member_id<>inviter_id)
);
alter table public.member_club enable row level security;
alter table public.club_rankings enable row level security;
alter table public.club_points enable row level security;
alter table public.member_referrals enable row level security;
revoke all on public.member_club,public.club_rankings,public.club_points,public.member_referrals from public,anon,authenticated;
grant select on public.member_club,public.club_points,public.member_referrals to authenticated;
grant select on public.club_rankings to anon,authenticated;
grant update(show_rank) on public.member_club to authenticated;
grant insert(member_id,delta,reason) on public.club_points to authenticated;
grant insert(referral_code) on public.member_referrals to authenticated;
create policy club_own_read on public.member_club for select to authenticated using(member_id=(select auth.uid()) and (select azad_private.session_ok(true)));
create policy club_own_update on public.member_club for update to authenticated using(member_id=(select auth.uid()) and (select azad_private.session_ok(true))) with check(member_id=(select auth.uid()) and (select azad_private.session_ok(true)));
create policy rankings_public on public.club_rankings for select to anon,authenticated using(show_rank);
create policy rankings_own on public.club_rankings for select to authenticated using(member_id=(select auth.uid()) and (select azad_private.session_ok(true)));
create policy points_own_read on public.club_points for select to authenticated using(member_id=(select auth.uid()) and (select azad_private.session_ok(true)));
create policy points_admin_read on public.club_points for select to authenticated using((select azad_private.staff_assurance_ok()) and exists(select 1 from public.staff_roles r where r.user_id=(select auth.uid()) and r.role='admin'));
create policy points_admin_insert on public.club_points for insert to authenticated with check(actor_id=(select auth.uid()) and (select azad_private.staff_assurance_ok()) and exists(select 1 from public.staff_roles r where r.user_id=(select auth.uid()) and r.role='admin'));
create policy referrals_own_read on public.member_referrals for select to authenticated using(member_id=(select auth.uid()) and (select azad_private.session_ok(true)));
create policy referrals_admin_read on public.member_referrals for select to authenticated using((select azad_private.staff_assurance_ok()) and exists(select 1 from public.staff_roles r where r.user_id=(select auth.uid()) and r.role='admin'));
create policy referrals_own_insert on public.member_referrals for insert to authenticated with check(member_id=(select auth.uid()) and (select azad_private.session_ok(true)));
create function azad_private.create_club_member() returns trigger language plpgsql security definer set search_path='' as $$
begin
 insert into public.member_club(member_id) values(new.id) on conflict(member_id) do nothing;
 insert into public.club_rankings(member_id) values(new.id) on conflict(member_id) do nothing;
 return new;
end;$$;
create function azad_private.sync_rank_visibility() returns trigger language plpgsql security definer set search_path='' as $$
begin
 if auth.uid() is distinct from new.member_id or not azad_private.session_ok(true) then raise exception 'club authorization required' using errcode='42501';end if;
 update public.club_rankings set show_rank=new.show_rank where member_id=new.member_id;
 return new;
end;$$;
create function azad_private.sync_club_points() returns trigger language plpgsql security definer set search_path='' as $$
begin
 if auth.uid() is distinct from new.actor_id or not azad_private.staff_assurance_ok() or not exists(select 1 from public.staff_roles r where r.user_id=auth.uid() and r.role='admin') then raise exception 'admin required' using errcode='42501';end if;
 update public.club_rankings set score=score+new.delta where member_id=new.member_id;
 if not found then raise exception 'club member missing';end if;
 return new;
end;$$;
create function azad_private.resolve_referral() returns trigger language plpgsql security definer set search_path='' as $$
begin
 if auth.uid() is distinct from new.member_id or not azad_private.session_ok(true) then raise exception 'member required' using errcode='42501';end if;
 if not exists(select 1 from public.member_club c where c.member_id=new.member_id and c.joined_at>=now()-interval '30 days') then raise exception 'referral window closed';end if;
 select member_id into new.inviter_id from public.member_club where referral_code=new.referral_code;
 if new.inviter_id is null or new.inviter_id=new.member_id then raise exception 'invalid referral';end if;
 return new;
end;$$;
revoke all on function azad_private.create_club_member(),azad_private.sync_rank_visibility(),azad_private.sync_club_points(),azad_private.resolve_referral() from public,anon,authenticated;
create trigger create_club_member after insert on public.profiles for each row execute function azad_private.create_club_member();
create trigger sync_rank_visibility after update of show_rank on public.member_club for each row execute function azad_private.sync_rank_visibility();
create trigger sync_club_points after insert on public.club_points for each row execute function azad_private.sync_club_points();
create trigger resolve_referral before insert on public.member_referrals for each row execute function azad_private.resolve_referral();
insert into public.member_club(member_id) select id from public.profiles on conflict(member_id) do nothing;
insert into public.club_rankings(member_id) select id from public.profiles on conflict(member_id) do nothing;
commit;