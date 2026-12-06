begin;
insert into auth.users(id,email) values
 ('a0000000-0000-4000-8000-000000000021','azad-media-a@example.invalid'),
 ('a0000000-0000-4000-8000-000000000022','azad-media-b@example.invalid');
insert into public.profiles(id,display_name) values ('a0000000-0000-4000-8000-000000000021','fixture owner'),('a0000000-0000-4000-8000-000000000022','fixture visitor');
insert into public.posts(id,author_id,body) values ('b0000000-0000-4000-8000-000000000021','a0000000-0000-4000-8000-000000000021','media test');
insert into public.post_media(post_id,uploader_id,object_path,mime_type,bytes) values ('b0000000-0000-4000-8000-000000000021','a0000000-0000-4000-8000-000000000021','a0000000-0000-4000-8000-000000000021/b0000000-0000-4000-8000-000000000021/c0000000-0000-4000-8000-000000000021','image/png',100);
set local role authenticated;
select set_config('request.jwt.claims','{"sub":"a0000000-0000-4000-8000-000000000021","role":"authenticated","aal":"aal1"}',true);
do $$ begin
 if (select count(*) from public.post_media where post_id='b0000000-0000-4000-8000-000000000021')<>1 then raise exception 'owner read failed';end if;
 begin update public.post_media set scan_status='clean' where post_id='b0000000-0000-4000-8000-000000000021';raise exception 'scan forgery allowed';exception when insufficient_privilege then null;end;
end $$;
select set_config('request.jwt.claims','{"sub":"a0000000-0000-4000-8000-000000000022","role":"authenticated","aal":"aal1"}',true);
do $$ begin if exists(select 1 from public.post_media where post_id='b0000000-0000-4000-8000-000000000021') then raise exception 'staged media leaked';end if;end $$;
reset role;
set local role anon;
do $ begin if exists(select 1 from public.post_media where post_id='b0000000-0000-4000-8000-000000000021') then raise exception 'anonymous pending media access allowed';end if;end $;
reset role;
rollback;