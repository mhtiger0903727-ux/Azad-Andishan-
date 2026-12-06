begin;
insert into auth.users(id,email,email_confirmed_at,is_anonymous) values
 ('a0000000-0000-4000-8000-000000000091','azad-health-a@example.invalid',now(),false),
 ('a0000000-0000-4000-8000-000000000092','azad-health-admin@example.invalid',now(),false);
insert into auth.sessions(id,user_id,aal,not_after) values
 ('d0000000-0000-4000-8000-000000000091','a0000000-0000-4000-8000-000000000091','aal1',now()+interval '1 hour'),
 ('d0000000-0000-4000-8000-000000000092','a0000000-0000-4000-8000-000000000092','aal2',now()+interval '1 hour');
insert into public.staff_roles(user_id,role) values('a0000000-0000-4000-8000-000000000092','admin');
set local role authenticated;
select set_config('request.jwt.claims','{"sub":"a0000000-0000-4000-8000-000000000091","role":"authenticated","aal":"aal1","session_id":"d0000000-0000-4000-8000-000000000091"}',true);
insert into public.health_events(area,error_class) values('feed','network');
do $$ begin
 if (select summary from public.site_health) is not null then raise exception 'health metrics leaked';end if;
 begin perform * from public.health_events;raise exception 'raw diagnostics exposed';exception when insufficient_privilege then null;end;
end $$;
select set_config('request.jwt.claims','{"sub":"a0000000-0000-4000-8000-000000000092","role":"authenticated","aal":"aal2","session_id":"d0000000-0000-4000-8000-000000000092"}',true);
do $$ declare j jsonb;begin
 select summary into j from public.site_health;
 if j is null or (j->>'recent_errors')::int<1 or j->>'public_tables'<>j->>'rls_tables' or (j->>'private_media_buckets')::int<>2 then raise exception 'health summary mismatch';end if;
 if j->>'backup_verified'<>'false' then raise exception 'unverified backup reported as verified';end if;
end $$;
reset role;rollback;