begin;
insert into auth.users(id,email) values
 ('a0000000-0000-4000-8000-000000000011','azad-audit-a@example.invalid'),
 ('a0000000-0000-4000-8000-000000000012','azad-audit-mod@example.invalid'),
 ('a0000000-0000-4000-8000-000000000013','azad-audit-admin@example.invalid');
update auth.users set email_confirmed_at=now() where id in ('a0000000-0000-4000-8000-000000000011','a0000000-0000-4000-8000-000000000012','a0000000-0000-4000-8000-000000000013');
insert into auth.sessions(id,user_id,aal,not_after) values
 ('d0000000-0000-4000-8000-000000000011','a0000000-0000-4000-8000-000000000011','aal1',now()+interval '1 hour'),
 ('d0000000-0000-4000-8000-000000000012','a0000000-0000-4000-8000-000000000012','aal1',now()+interval '1 hour'),
 ('e0000000-0000-4000-8000-000000000012','a0000000-0000-4000-8000-000000000012','aal2',now()+interval '1 hour'),
 ('e0000000-0000-4000-8000-000000000013','a0000000-0000-4000-8000-000000000013','aal2',now()+interval '1 hour');
insert into public.profiles(id,display_name) values ('a0000000-0000-4000-8000-000000000011','fixture author');
insert into public.staff_roles(user_id,role) values ('a0000000-0000-4000-8000-000000000012','moderator'),('a0000000-0000-4000-8000-000000000013','admin');
set local role authenticated;
select set_config('request.jwt.claims','{"sub":"a0000000-0000-4000-8000-000000000011","role":"authenticated","aal":"aal1","session_id":"d0000000-0000-4000-8000-000000000011"}',true);
do $$ begin
 for i in 1..5 loop insert into public.posts(body) values('rate test '||i); end loop;
 begin insert into public.posts(body) values('sixth'); raise exception 'rate limiter failed' using errcode='XX000'; exception when sqlstate 'P0001' then null; end;
 if exists(select 1 from public.moderation_audit) then raise exception 'audit leaked';end if;
 begin insert into public.moderation_audit(actor_id,action,target_id) values(auth.uid(),'post_delete',gen_random_uuid()); raise exception 'audit forge allowed';exception when insufficient_privilege then null;end;
end $$;
select set_config('request.jwt.claims','{"sub":"a0000000-0000-4000-8000-000000000012","role":"authenticated","aal":"aal1","session_id":"d0000000-0000-4000-8000-000000000012"}',true);
do $$ declare n int;begin
 delete from public.posts where body='rate test 1';get diagnostics n=row_count;if n<>0 then raise exception 'aal1 deletion allowed';end if;
end $$;
select set_config('request.jwt.claims','{"sub":"a0000000-0000-4000-8000-000000000012","role":"authenticated","aal":"aal2","session_id":"e0000000-0000-4000-8000-000000000012"}',true);
do $$ declare n int;begin
 delete from public.posts where body='rate test 1';get diagnostics n=row_count;if n<>1 then raise exception 'aal2 deletion failed';end if;
 if (select count(*) from public.moderation_audit where actor_id=auth.uid() and action='post_delete')<>1 then raise exception 'audit missing';end if;
end $$;
select set_config('request.jwt.claims','{"sub":"a0000000-0000-4000-8000-000000000013","role":"authenticated","aal":"aal2","session_id":"e0000000-0000-4000-8000-000000000013"}',true);
do $$ begin if (select count(*) from public.moderation_audit where actor_id='a0000000-0000-4000-8000-000000000012')<>1 then raise exception 'admin audit read failed';end if;end $$;
reset role;
rollback;