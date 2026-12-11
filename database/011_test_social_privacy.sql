begin;
insert into auth.users(id,email) values
 ('a0000000-0000-4000-8000-000000000031','azad-social-a@example.invalid'),
 ('a0000000-0000-4000-8000-000000000032','azad-social-b@example.invalid'),
 ('a0000000-0000-4000-8000-000000000033','azad-social-c@example.invalid');
update auth.users set email_confirmed_at=now() where id in ('a0000000-0000-4000-8000-000000000031','a0000000-0000-4000-8000-000000000032','a0000000-0000-4000-8000-000000000033');
insert into auth.sessions(id,user_id,aal,not_after) values
 ('d0000000-0000-4000-8000-000000000031','a0000000-0000-4000-8000-000000000031','aal1',now()+interval '1 hour'),
 ('d0000000-0000-4000-8000-000000000032','a0000000-0000-4000-8000-000000000032','aal1',now()+interval '1 hour'),
 ('d0000000-0000-4000-8000-000000000033','a0000000-0000-4000-8000-000000000033','aal1',now()+interval '1 hour');
insert into public.profiles(id,display_name) values ('a0000000-0000-4000-8000-000000000031','A fixture'),('a0000000-0000-4000-8000-000000000032','B fixture'),('a0000000-0000-4000-8000-000000000033','C fixture');
insert into public.posts(id,author_id,body,kind) values ('b0000000-0000-4000-8000-000000000031','a0000000-0000-4000-8000-000000000031','poll fixture','poll');
insert into public.polls(post_id,options) values ('b0000000-0000-4000-8000-000000000031',array['yes','no']);
insert into public.chat_groups(id,owner_id,title) values ('c0000000-0000-4000-8000-000000000031','a0000000-0000-4000-8000-000000000031','group fixture');
set local role authenticated;
select set_config('request.jwt.claims','{"sub":"a0000000-0000-4000-8000-000000000031","role":"authenticated","aal":"aal1","session_id":"d0000000-0000-4000-8000-000000000031"}',true);
do $$ begin
 begin insert into public.direct_messages(recipient_id,body) values('a0000000-0000-4000-8000-000000000032','no opt in');raise exception 'unsolicited DM allowed';exception when insufficient_privilege then null;end;
end $$;
select set_config('request.jwt.claims','{"sub":"a0000000-0000-4000-8000-000000000032","role":"authenticated","aal":"aal1","session_id":"d0000000-0000-4000-8000-000000000032"}',true);
insert into public.account_preferences(allow_messages,allow_group_invites) values(true,true);
insert into public.poll_votes(post_id,choice) values('b0000000-0000-4000-8000-000000000031',2);
insert into public.bookmarks(post_id) values('b0000000-0000-4000-8000-000000000031');
do $$ begin
 if (select counts[2] from public.polls where post_id='b0000000-0000-4000-8000-000000000031')<>1 then raise exception 'tally failed';end if;
 begin insert into public.poll_votes(post_id,choice) values('b0000000-0000-4000-8000-000000000031',1);raise exception 'duplicate vote allowed';exception when unique_violation then null;end;
 begin update public.polls set counts=array[99,99,0,0] where post_id='b0000000-0000-4000-8000-000000000031';raise exception 'tally spoof allowed';exception when insufficient_privilege then null;end;
end $$;
select set_config('request.jwt.claims','{"sub":"a0000000-0000-4000-8000-000000000031","role":"authenticated","aal":"aal1","session_id":"d0000000-0000-4000-8000-000000000031"}',true);
insert into public.direct_messages(recipient_id,body) values('a0000000-0000-4000-8000-000000000032','consented DM');
insert into public.group_members(group_id,user_id) values('c0000000-0000-4000-8000-000000000031','a0000000-0000-4000-8000-000000000032');
insert into public.group_messages(group_id,body) values('c0000000-0000-4000-8000-000000000031','private group message');
do $$ begin if exists(select 1 from public.poll_votes where post_id='b0000000-0000-4000-8000-000000000031') then raise exception 'vote identity leaked';end if;if exists(select 1 from public.bookmarks where post_id='b0000000-0000-4000-8000-000000000031') then raise exception 'bookmark leaked';end if;end $$;
select set_config('request.jwt.claims','{"sub":"a0000000-0000-4000-8000-000000000032","role":"authenticated","aal":"aal1","session_id":"d0000000-0000-4000-8000-000000000032"}',true);
do $$ begin
 if (select count(*) from public.direct_messages where body='consented DM')<>1 then raise exception 'recipient cannot read';end if;
 if exists(select 1 from public.group_messages where group_id='c0000000-0000-4000-8000-000000000031') then raise exception 'pending invite can read';end if;
 if (select count(*) from public.notifications where kind in ('message','group_invite'))<>2 then raise exception 'notifications missing';end if;
end $$;
update public.group_members set accepted=true where group_id='c0000000-0000-4000-8000-000000000031';
do $$ begin if (select count(*) from public.group_messages where group_id='c0000000-0000-4000-8000-000000000031')<>1 then raise exception 'accepted member cannot read';end if;end $$;
insert into public.blocks(blocked_id) values('a0000000-0000-4000-8000-000000000031');
select set_config('request.jwt.claims','{"sub":"a0000000-0000-4000-8000-000000000031","role":"authenticated","aal":"aal1","session_id":"d0000000-0000-4000-8000-000000000031"}',true);
do $$ begin begin insert into public.direct_messages(recipient_id,body) values('a0000000-0000-4000-8000-000000000032','blocked DM');raise exception 'blocked DM allowed';exception when insufficient_privilege then null;end;end $$;
select set_config('request.jwt.claims','{"sub":"a0000000-0000-4000-8000-000000000033","role":"authenticated","aal":"aal1","session_id":"d0000000-0000-4000-8000-000000000033"}',true);
do $$ begin
 if exists(select 1 from public.direct_messages where body='consented DM') or exists(select 1 from public.group_messages where group_id='c0000000-0000-4000-8000-000000000031') or exists(select 1 from public.notifications) then raise exception 'outsider data leak';end if;
 begin insert into public.group_members(group_id,user_id) values('c0000000-0000-4000-8000-000000000031',auth.uid());raise exception 'self invite allowed';exception when insufficient_privilege then null;end;
end $$;
reset role;rollback;