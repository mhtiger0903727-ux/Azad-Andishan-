begin;
insert into auth.users(id,email,email_confirmed_at,is_anonymous) values
 ('a0000000-0000-4000-8000-000000000071','azad-attach-a@example.invalid',now(),false),
 ('a0000000-0000-4000-8000-000000000072','azad-attach-b@example.invalid',now(),false),
 ('a0000000-0000-4000-8000-000000000073','azad-attach-c@example.invalid',now(),false);
insert into auth.sessions(id,user_id,aal,not_after) values
 ('d0000000-0000-4000-8000-000000000071','a0000000-0000-4000-8000-000000000071','aal1',now()+interval '1 hour'),
 ('d0000000-0000-4000-8000-000000000072','a0000000-0000-4000-8000-000000000072','aal1',now()+interval '1 hour'),
 ('d0000000-0000-4000-8000-000000000073','a0000000-0000-4000-8000-000000000073','aal1',now()+interval '1 hour');
insert into public.profiles(id,display_name) values ('a0000000-0000-4000-8000-000000000071','Fixture A'),('a0000000-0000-4000-8000-000000000072','Fixture B'),('a0000000-0000-4000-8000-000000000073','Fixture C');
insert into public.direct_messages(id,sender_id,recipient_id,body) values ('b0000000-0000-4000-8000-000000000071','a0000000-0000-4000-8000-000000000071','a0000000-0000-4000-8000-000000000072','attachment fixture');
insert into public.message_media(direct_message_id,uploader_id,object_path,mime_type,bytes) values ('b0000000-0000-4000-8000-000000000071','a0000000-0000-4000-8000-000000000071','a0000000-0000-4000-8000-000000000071/b0000000-0000-4000-8000-000000000071/c0000000-0000-4000-8000-000000000071','audio/webm',100);
set local role authenticated;
select set_config('request.jwt.claims','{"sub":"a0000000-0000-4000-8000-000000000072","role":"authenticated","aal":"aal1","session_id":"d0000000-0000-4000-8000-000000000072"}',true);
do $$ begin
 if not (select ready from public.member_session_status) then raise exception 'valid session probe failed';end if;
 if (select count(*) from public.message_media)<>1 then raise exception 'recipient attachment unavailable';end if;
 if has_table_privilege('authenticated','public.message_media','INSERT') then raise exception 'unscanned client inserts allowed';end if;
end $$;
select set_config('request.jwt.claims','{"sub":"a0000000-0000-4000-8000-000000000073","role":"authenticated","aal":"aal1","session_id":"d0000000-0000-4000-8000-000000000073"}',true);
do $$ begin if exists(select 1 from public.message_media) then raise exception 'outsider attachment leaked';end if;end $$;
select set_config('request.jwt.claims','{"sub":"a0000000-0000-4000-8000-000000000072","role":"authenticated","aal":"aal1","session_id":"d0000000-0000-4000-8000-000000000073"}',true);
do $$ begin if (select ready from public.member_session_status) or exists(select 1 from public.message_media) then raise exception 'foreign session allowed';end if;end $$;
reset role;rollback;