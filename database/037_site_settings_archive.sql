begin;
create table public.site_settings(
 id integer primary key default 1 check(id=1),
 site_name text not null default 'آزاد اندیشان' check(char_length(btrim(site_name)) between 2 and 40),
 tagline text not null default 'ایده‌های برتر' check(char_length(btrim(tagline)) between 1 and 100),
 about_text text not null default 'فضایی برای گفت‌وگو، تبادل ایده‌ها و احترام به دیدگاه‌های متفاوت.' check(char_length(btrim(about_text)) between 1 and 2000),
 updated_at timestamptz not null default now()
);
create table public.site_settings_history(
 id uuid primary key default gen_random_uuid(),
 actor_id uuid default auth.uid() references auth.users(id) on delete set null,
 before_values jsonb not null,
 after_values jsonb not null,
 created_at timestamptz not null default now()
);
alter table public.site_settings enable row level security;
alter table public.site_settings_history enable row level security;
revoke all on public.site_settings,public.site_settings_history from public,anon,authenticated;
grant select on public.site_settings to anon,authenticated;
grant update(site_name,tagline,about_text) on public.site_settings to authenticated;
grant select on public.site_settings_history to authenticated;
create policy site_settings_public_read on public.site_settings for select to anon,authenticated using(true);
create policy site_settings_owner_update on public.site_settings for update to authenticated using((select azad_private.owner_access())) with check((select azad_private.owner_access()));
create policy site_settings_history_owner_read on public.site_settings_history for select to authenticated using((select azad_private.owner_access()));
create function azad_private.site_settings_audit() returns trigger language plpgsql security definer set search_path='' as $$
begin
 if not azad_private.owner_access() then raise exception 'owner required' using errcode='42501';end if;
 new.updated_at=now();
 if row(new.site_name,new.tagline,new.about_text) is distinct from row(old.site_name,old.tagline,old.about_text) then
 insert into public.site_settings_history(before_values,after_values) values(to_jsonb(old),to_jsonb(new));
 end if;
 return new;
end;$$;
revoke all on function azad_private.site_settings_audit() from public,anon,authenticated;
create trigger site_settings_audit before update on public.site_settings for each row execute function azad_private.site_settings_audit();
insert into public.site_settings(id) values(1);
create view public.admin_archive_entries with(security_invoker=true) as
select x.kind,x.ref_id,x.label,x.occurred_at,(x.occurred_at at time zone 'Asia/Tehran')::date as event_day
from (
 select 'member'::text as kind,r.user_id::text as ref_id,('پرونده '||r.case_number::text) as label,r.created_at as occurred_at from public.member_records r
 union all select 'news',n.id::text,n.title,n.created_at from public.site_news n
 union all select 'story',s.id::text,'استوری ثبت‌شده',s.created_at from public.member_stories s
 union all select 'support',s.id::text,s.subject,s.created_at from public.support_threads s
 union all select 'report',r.id::text,'گزارش تخلف',r.created_at from public.reports r
 union all select 'points',p.id::text,('تغییر امتیاز: '||p.delta::text),p.created_at from public.club_points p
 union all select 'moderation',a.id::text,a.action,a.created_at from public.moderation_audit a
 union all select 'staff_role',a.id::text,a.role_after,a.created_at from public.staff_role_changes a
 union all select 'settings',a.id::text,'تغییر تنظیمات سایت',a.created_at from public.site_settings_history a
 union all select 'post',p.id::text,'مطلب منتشرشده',p.created_at from public.posts p
) x
where (select azad_private.staff_assurance_ok()) and exists(select 1 from public.staff_roles r where r.user_id=(select auth.uid()) and r.role='admin');
revoke all on public.admin_archive_entries from public,anon,authenticated;
grant select on public.admin_archive_entries to authenticated;
commit;