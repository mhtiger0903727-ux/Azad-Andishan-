begin;
insert into auth.users(id,email) values
 ('a0000000-0000-4000-8000-000000000041','azad-final-a@example.invalid'),
 ('a0000000-0000-4000-8000-000000000042','azad-final-admin@example.invalid'),
 ('a0000000-0000-4000-8000-000000000043','azad-final-b@example.invalid');
insert into public.profiles(id,display_name) values ('a0000000-0000-4000-8000-000000000041','fixture A'),('a0000000-0000-4000-8000-000000000042','fixture admin'),('a0000000-0000-4000-8000-000000000043','fixture B');
insert into public.staff_roles(user_id,role) values('a0000000-0000-4000-8000-000000000042','admin');
insert into public.posts(id,author_id,body) values('b0000000-0000-4000-8000-000000000041','a0000000-0000-4000-8000-000000000041','media final fixture');
insert into public.post_media(post_id,uploader_id,object_path,mime_type,bytes,scan_status) values
 ('b0000000-0000-4000-8000-000000000041','a0000000-0000-4000-8000-000000000041','a0000000-0000-4000-8000-000000000041/b0000000-0000-4000-8000-000000000041/c0000000-0000-4000-8000-000000000041','image/png',100,'pending'),
 ('b0000000-0000-4000-8000-000000000041','a0000000-0000-4000-8000-000000000041','a0000000-0000-4000-8000-000000000041/b0000000-0000-4000-8000-000000000041/c0000000-0000-4000-8000-000000000042','image/png',100,'clean');
set local role anon;
do $$ begin
 if (select count(*) from public.post_media where post_id='b0000000-0000-4000-8000-000000000041')<>1 then raise exception 'public clean-only access failed';end if;
 begin perform * from public.site_activity;raise exception 'anonymous admin activity allowed';exception when insufficient_privilege then null;end;
end $$;
reset role;set local role authenticated;
select set_config('request.jwt.claims','{"sub":"a0000000-0000-4000-8000-000000000041","role":"authenticated","aal":"aal1"}',true);
do $$ declare pid uuid; n int;begin
 pid:=public.create_idea_poll('atomic valid poll','science',array['test'],array['one','two']);
 if not exists(select 1 from public.polls where post_id=pid) then raise exception 'atomic poll not created';end if;
 select count(*) into n from public.posts where author_id=auth.uid();
 begin perform public.create_idea_poll('invalid poll','science','{}',array['same','same']);raise exception 'duplicate options allowed';exception when check_violation then null;end;
 if (select count(*) from public.posts where author_id=auth.uid())<>n then raise exception 'poll rollback failed';end if;
 if exists(select 1 from public.site_activity) then raise exception 'normal member sees admin stats';end if;
 begin perform public.consume_media_upload(auth.uid());raise exception 'member can invoke service rate RPC';exception when insufficient_privilege then null;end;
 begin update public.post_media set scan_status='clean' where post_id='b0000000-0000-4000-8000-000000000041';raise exception 'scan status forged';exception when insufficient_privilege then null;end;
 insert into public.account_deletion_requests(user_id) values(auth.uid());
end $$;
select set_config('request.jwt.claims','{"sub":"a0000000-0000-4000-8000-000000000042","role":"authenticated","aal":"aal1"}',true);
do $$ begin
 if exists(select 1 from public.site_activity) then raise exception 'AAL1 admin metrics allowed';end if;
 begin insert into public.suspensions(user_id,until_at,reason) values('a0000000-0000-4000-8000-000000000041',now()+interval '1 day','fixture reason');raise exception 'AAL1 suspend allowed';exception when insufficient_privilege then null;end;
end $$;
select set_config('request.jwt.claims','{"sub":"a0000000-0000-4000-8000-000000000042","role":"authenticated","aal":"aal2"}',true);
insert into public.suspensions(user_id,until_at,reason) values('a0000000-0000-4000-8000-000000000041',now()+interval '1 day','fixture reason');
do $$ begin
 if not exists(select 1 from public.site_activity) or not exists(select 1 from public.account_deletion_requests where user_id='a0000000-0000-4000-8000-000000000041') then raise exception 'AAL2 admin visibility failed';end if;
 if not exists(select 1 from public.moderation_audit where action='suspend' and target_id='a0000000-0000-4000-8000-000000000041') then raise exception 'suspension audit missing';end if;
end $$;
select set_config('request.jwt.claims','{"sub":"a0000000-0000-4000-8000-000000000041","role":"authenticated","aal":"aal1"}',true);
do $$ begin begin insert into public.posts(body) values('suspended write');raise exception 'suspension bypass';exception when insufficient_privilege then null;end;end $$;
select set_config('request.jwt.claims','{"sub":"a0000000-0000-4000-8000-000000000043","role":"authenticated","aal":"aal1"}',true);
do $$ begin
 if exists(select 1 from public.account_deletion_requests where user_id='a0000000-0000-4000-8000-000000000041') then raise exception 'deletion request leaked';end if;
 if (select count(*) from public.post_media where post_id='b0000000-0000-4000-8000-000000000041')<>1 then raise exception 'pending media leaked';end if;
end $$;
reset role;rollback;