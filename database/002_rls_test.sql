-- Run ONLY against a disposable dedicated test project after 001_social_core.sql.
-- Requires a privileged SQL session; all fixture changes roll back.
begin;
insert into auth.users(id,email) values
 ('a0000000-0000-4000-8000-000000000001','azad-test-a@example.invalid'),
 ('a0000000-0000-4000-8000-000000000002','azad-test-b@example.invalid'),
 ('a0000000-0000-4000-8000-000000000003','azad-test-staff@example.invalid');
update auth.users set email_confirmed_at=now() where id in ('a0000000-0000-4000-8000-000000000001','a0000000-0000-4000-8000-000000000002','a0000000-0000-4000-8000-000000000003');
insert into auth.sessions(id,user_id,aal,not_after) values
 ('d0000000-0000-4000-8000-000000000001','a0000000-0000-4000-8000-000000000001','aal1',now()+interval '1 hour'),
 ('d0000000-0000-4000-8000-000000000002','a0000000-0000-4000-8000-000000000002','aal1',now()+interval '1 hour'),
 ('d0000000-0000-4000-8000-000000000003','a0000000-0000-4000-8000-000000000003','aal1',now()+interval '1 hour'),
 ('e0000000-0000-4000-8000-000000000003','a0000000-0000-4000-8000-000000000003','aal2',now()+interval '1 hour');
insert into public.profiles(id,display_name) values
 ('a0000000-0000-4000-8000-000000000001','test A'),
 ('a0000000-0000-4000-8000-000000000002','test B'),
 ('a0000000-0000-4000-8000-000000000003','test staff');
insert into public.posts(id,author_id,body) values
 ('b0000000-0000-4000-8000-000000000001','a0000000-0000-4000-8000-000000000001','fixture A'),
 ('b0000000-0000-4000-8000-000000000002','a0000000-0000-4000-8000-000000000002','fixture B');
insert into public.staff_roles(user_id,role) values ('a0000000-0000-4000-8000-000000000003','moderator');
set local role anon;
do $$ begin
  if (select count(*) from public.posts where id in ('b0000000-0000-4000-8000-000000000001','b0000000-0000-4000-8000-000000000002')) <> 2 then raise exception 'anonymous public read failed'; end if;
  begin insert into public.posts(body) values('unauthorized'); raise exception 'anonymous insert unexpectedly allowed'; exception when insufficient_privilege then null; end;
  begin perform 1 from public.reports; raise exception 'anonymous reports access unexpectedly allowed'; exception when insufficient_privilege then null; end;
end $$;
reset role;
set local role authenticated;
select set_config('request.jwt.claims','{"sub":"a0000000-0000-4000-8000-000000000001","role":"authenticated","aal":"aal1","session_id":"d0000000-0000-4000-8000-000000000001"}',true);
do $$ declare affected integer; begin
  insert into public.posts(body) values('own authorized test');
  update public.posts set body='owned edit' where id='b0000000-0000-4000-8000-000000000001';
  get diagnostics affected=row_count; if affected<>1 then raise exception 'own update failed';end if;
  update public.posts set body='forbidden edit' where id='b0000000-0000-4000-8000-000000000002';
  get diagnostics affected=row_count; if affected<>0 then raise exception 'cross-user edit allowed';end if;
  delete from public.posts where id='b0000000-0000-4000-8000-000000000002';
  get diagnostics affected=row_count; if affected<>0 then raise exception 'cross-user delete allowed';end if;
  begin insert into public.posts(author_id,body) values('a0000000-0000-4000-8000-000000000002','spoof');raise exception 'author spoof allowed';exception when insufficient_privilege then null;end;
  begin insert into public.staff_roles(user_id,role) values('a0000000-0000-4000-8000-000000000001','admin');raise exception 'role escalation allowed';exception when insufficient_privilege then null;end;
  insert into public.reports(post_id,reason) values('b0000000-0000-4000-8000-000000000002','fixture report');
  insert into public.follows(followed_id) values('a0000000-0000-4000-8000-000000000002');
end $$;
select set_config('request.jwt.claims','{"sub":"a0000000-0000-4000-8000-000000000002","role":"authenticated","aal":"aal1","session_id":"d0000000-0000-4000-8000-000000000002"}',true);
do $$ begin
  if exists(select 1 from public.reports where post_id='b0000000-0000-4000-8000-000000000002') then raise exception 'report leaked to reported user';end if;
  if exists(select 1 from public.follows where follower_id='a0000000-0000-4000-8000-000000000001') then raise exception 'private follow leaked';end if;
end $$;
select set_config('request.jwt.claims','{"sub":"a0000000-0000-4000-8000-000000000003","role":"authenticated","aal":"aal1","session_id":"d0000000-0000-4000-8000-000000000003"}',true);
do $$ declare affected integer;begin
  if exists(select 1 from public.reports where post_id='b0000000-0000-4000-8000-000000000002') then raise exception 'staff read without MFA allowed';end if;
  delete from public.posts where id='b0000000-0000-4000-8000-000000000002';get diagnostics affected=row_count;
  if affected<>0 then raise exception 'staff delete without MFA allowed';end if;
end $$;
select set_config('request.jwt.claims','{"sub":"a0000000-0000-4000-8000-000000000003","role":"authenticated","aal":"aal2","session_id":"e0000000-0000-4000-8000-000000000003"}',true);
do $$ declare affected integer;begin
  update public.reports set status='reviewed' where post_id='b0000000-0000-4000-8000-000000000002';
  get diagnostics affected=row_count;if affected<>1 then raise exception 'MFA moderation update failed';end if;
  delete from public.posts where id='b0000000-0000-4000-8000-000000000002';get diagnostics affected=row_count;
  if affected<>1 then raise exception 'MFA moderation delete failed';end if;
end $$;
reset role;
rollback;
