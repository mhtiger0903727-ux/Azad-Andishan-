begin;
insert into auth.users(id,email,email_confirmed_at,is_anonymous) values ('a0000000-0000-4000-8000-000000000061','azad-mfa-test@example.invalid',now(),false);
insert into auth.sessions(id,user_id,aal,not_after) values
 ('d0000000-0000-4000-8000-000000000061','a0000000-0000-4000-8000-000000000061','aal1',now()+interval '1 hour'),
 ('d0000000-0000-4000-8000-000000000062','a0000000-0000-4000-8000-000000000061','aal2',now()+interval '1 hour');
insert into auth.mfa_factors(id,user_id,factor_type,status,created_at,updated_at) values ('e0000000-0000-4000-8000-000000000061','a0000000-0000-4000-8000-000000000061','totp','verified',now(),now());
insert into public.profiles(id,display_name) values ('a0000000-0000-4000-8000-000000000061','MFA fixture');
insert into public.account_preferences(user_id,allow_messages) values ('a0000000-0000-4000-8000-000000000061',true);
set local role authenticated;
select set_config('request.jwt.claims','{"sub":"a0000000-0000-4000-8000-000000000061","role":"authenticated","aal":"aal1","session_id":"d0000000-0000-4000-8000-000000000061"}',true);
do $$ begin
 if exists(select 1 from public.account_preferences) then raise exception 'MFA required private read allowed';end if;
 begin insert into public.posts(body) values('fixture');raise exception 'MFA required write allowed';exception when insufficient_privilege then null;end;
end $$;
select set_config('request.jwt.claims','{"sub":"a0000000-0000-4000-8000-000000000061","role":"authenticated","aal":"aal2","session_id":"d0000000-0000-4000-8000-000000000061"}',true);
do $$ begin if exists(select 1 from public.account_preferences) then raise exception 'session assurance mismatch allowed';end if;end $$;
select set_config('request.jwt.claims','{"sub":"a0000000-0000-4000-8000-000000000061","role":"authenticated","aal":"aal2","session_id":"d0000000-0000-4000-8000-000000000062"}',true);
do $$ begin if (select count(*) from public.account_preferences)<>1 then raise exception 'verified MFA access denied';end if;insert into public.posts(body) values('verified MFA fixture');end $$;
reset role;rollback;