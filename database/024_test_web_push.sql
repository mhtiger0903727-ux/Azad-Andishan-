begin;
insert into auth.users(id,email,email_confirmed_at,is_anonymous) values
 ('a0000000-0000-4000-8000-000000000081','azad-push-a@example.invalid',now(),false),
 ('a0000000-0000-4000-8000-000000000082','azad-push-b@example.invalid',now(),false);
insert into auth.sessions(id,user_id,aal,not_after) values
 ('d0000000-0000-4000-8000-000000000081','a0000000-0000-4000-8000-000000000081','aal1',now()+interval '1 hour'),
 ('d0000000-0000-4000-8000-000000000082','a0000000-0000-4000-8000-000000000082','aal1',now()+interval '1 hour');
insert into public.profiles(id,display_name) values ('a0000000-0000-4000-8000-000000000081','Push fixture A'),('a0000000-0000-4000-8000-000000000082','Push fixture B');
set local role authenticated;
select set_config('request.jwt.claims','{"sub":"a0000000-0000-4000-8000-000000000081","role":"authenticated","aal":"aal1","session_id":"d0000000-0000-4000-8000-000000000081"}',true);
insert into public.push_subscriptions(endpoint,p256dh,auth_secret) values ('https://fcm.googleapis.com/fcm/send/fixture',repeat('A',87),repeat('B',22));
do $$ begin
 if (select count(*) from public.push_subscriptions)<>1 then raise exception 'own device not visible';end if;
 begin perform * from public.claim_push_jobs();raise exception 'member may claim private queue';exception when insufficient_privilege then null;end;
end $$;
reset role;
insert into public.notifications(user_id,kind) values ('a0000000-0000-4000-8000-000000000081','like'),('a0000000-0000-4000-8000-000000000081','comment');
do $$ begin if (select count(*) from azad_private.push_jobs)<>1 then raise exception 'queue not deduplicated';end if;end $$;
set local role authenticated;
select set_config('request.jwt.claims','{"sub":"a0000000-0000-4000-8000-000000000082","role":"authenticated","aal":"aal1","session_id":"d0000000-0000-4000-8000-000000000082"}',true);
do $$ begin if exists(select 1 from public.push_subscriptions) then raise exception 'foreign device data leaked';end if;end $$;
reset role;set local role service_role;
do $$ begin if (select count(*) from public.claim_push_jobs())<>1 then raise exception 'dispatch claim failed';end if;if (select count(*) from public.claim_push_jobs())<>0 then raise exception 'duplicate dispatch';end if;end $$;
reset role;rollback;