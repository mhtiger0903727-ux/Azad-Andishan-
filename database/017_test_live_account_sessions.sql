begin;
insert into auth.users(id,email,email_confirmed_at,is_anonymous) values
 ('a0000000-0000-4000-8000-000000000051','azad-session-confirmed@example.invalid',now(),false),
 ('a0000000-0000-4000-8000-000000000052','azad-session-unconfirmed@example.invalid',null,false);
insert into auth.sessions(id,user_id,aal,not_after) values
 ('d0000000-0000-4000-8000-000000000051','a0000000-0000-4000-8000-000000000051','aal1',now()+interval '1 hour'),
 ('d0000000-0000-4000-8000-000000000052','a0000000-0000-4000-8000-000000000052','aal1',now()+interval '1 hour'),
 ('d0000000-0000-4000-8000-000000000053','a0000000-0000-4000-8000-000000000051','aal1',now()-interval '1 hour');
insert into public.profiles(id,display_name) values ('a0000000-0000-4000-8000-000000000051','Session fixture'),('a0000000-0000-4000-8000-000000000052','Unconfirmed fixture');
insert into public.account_preferences(user_id,allow_messages) values ('a0000000-0000-4000-8000-000000000051',true),('a0000000-0000-4000-8000-000000000052',true);
set local role authenticated;
select set_config('request.jwt.claims','{"sub":"a0000000-0000-4000-8000-000000000051","role":"authenticated","aal":"aal1","session_id":"d0000000-0000-4000-8000-000000000051"}',true);
do $$ begin
 if (select count(*) from public.account_preferences)<>1 then raise exception 'valid session rejected';end if;
 insert into public.posts(body) values('valid session fixture');
end $$;
select set_config('request.jwt.claims','{"sub":"a0000000-0000-4000-8000-000000000052","role":"authenticated","aal":"aal1","session_id":"d0000000-0000-4000-8000-000000000052"}',true);
do $$ begin
 if exists(select 1 from public.account_preferences) then raise exception 'unconfirmed session read allowed';end if;
 begin insert into public.posts(body) values('unconfirmed write');raise exception 'unconfirmed write allowed';exception when insufficient_privilege then null;end;
end $$;
select set_config('request.jwt.claims','{"sub":"a0000000-0000-4000-8000-000000000051","role":"authenticated","aal":"aal1","session_id":"d0000000-0000-4000-8000-000000000053"}',true);
do $$ begin if exists(select 1 from public.account_preferences) then raise exception 'expired session allowed';end if;end $$;
select set_config('request.jwt.claims','{"sub":"a0000000-0000-4000-8000-000000000051","role":"authenticated","aal":"aal1","session_id":"d0000000-0000-4000-8000-000000000052"}',true);
do $$ begin if exists(select 1 from public.account_preferences) then raise exception 'foreign session allowed';end if;end $$;
reset role;
delete from auth.sessions where id='d0000000-0000-4000-8000-000000000051';
set local role authenticated;
select set_config('request.jwt.claims','{"sub":"a0000000-0000-4000-8000-000000000051","role":"authenticated","aal":"aal1","session_id":"d0000000-0000-4000-8000-000000000051"}',true);
do $$ begin if exists(select 1 from public.account_preferences) then raise exception 'revoked session allowed';end if;end $$;
reset role;rollback;