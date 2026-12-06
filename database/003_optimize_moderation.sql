begin;
drop policy posts_staff_delete on public.posts;
alter policy posts_delete on public.posts using (author_id=(select auth.uid()) or (((select auth.jwt()) ->> 'aal') = 'aal2' and (select exists(select 1 from public.staff_roles r where r.user_id=(select auth.uid()) and r.role in ('admin','moderator')))));
drop policy comments_staff_delete on public.comments;
alter policy comments_delete on public.comments using (author_id=(select auth.uid()) or (((select auth.jwt()) ->> 'aal') = 'aal2' and (select exists(select 1 from public.staff_roles r where r.user_id=(select auth.uid()) and r.role in ('admin','moderator')))));
drop policy reports_staff_read on public.reports;
alter policy reports_own_read on public.reports using (reporter_id=(select auth.uid()) or (((select auth.jwt()) ->> 'aal') = 'aal2' and (select exists(select 1 from public.staff_roles r where r.user_id=(select auth.uid()) and r.role in ('admin','moderator')))));
alter policy reports_staff_update on public.reports using (((select auth.jwt()) ->> 'aal') = 'aal2' and (select exists(select 1 from public.staff_roles r where r.user_id=(select auth.uid()) and r.role in ('admin','moderator')))) with check (((select auth.jwt()) ->> 'aal') = 'aal2' and (select exists(select 1 from public.staff_roles r where r.user_id=(select auth.uid()) and r.role in ('admin','moderator'))));
commit;