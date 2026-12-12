begin;
create view public.admin_daily_activity with(security_invoker=true) as
with dates as (select ((now() at time zone 'Asia/Tehran')::date-i)::date as day from generate_series(0,29) as i),
bounds as (select day,day::timestamp at time zone 'Asia/Tehran' as lo,(day+1)::timestamp at time zone 'Asia/Tehran' as hi from dates)
select day,
 (select count(*) from public.member_records r where r.created_at>=b.lo and r.created_at<b.hi) as new_members,
 (select count(*) from public.posts r where r.created_at>=b.lo and r.created_at<b.hi) as posts,
 (select count(*) from public.comments r where r.created_at>=b.lo and r.created_at<b.hi) as comments,
 (select count(*) from public.support_threads r where r.created_at>=b.lo and r.created_at<b.hi) as support,
 (select count(*) from public.reports r where r.created_at>=b.lo and r.created_at<b.hi) as reports,
 (select count(*) from public.site_news r where r.created_at>=b.lo and r.created_at<b.hi) as news
from bounds b
where (select azad_private.staff_assurance_ok()) and exists(select 1 from public.staff_roles r where r.user_id=(select auth.uid()) and r.role='admin');
revoke all on public.admin_daily_activity from public,anon,authenticated;
grant select on public.admin_daily_activity to authenticated;
commit;