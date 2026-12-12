begin;
insert into public.site_news(id,title,body,published) values
 ('d0c0b0a0-1111-4111-8111-000000000001','QA draft','Synthetic rollback-only draft',false),
 ('d0c0b0a0-1111-4111-8111-000000000002','QA published','Synthetic rollback-only news',true);
set local role anon;
do $$
begin
 if exists(select 1 from public.site_news where id='d0c0b0a0-1111-4111-8111-000000000001') then raise exception 'draft visible to guest';end if;
 if not exists(select 1 from public.site_news where id='d0c0b0a0-1111-4111-8111-000000000002') then raise exception 'published news unavailable';end if;
 if has_table_privilege('anon','public.support_messages','SELECT') or has_table_privilege('anon','public.member_records','SELECT') or has_table_privilege('anon','public.staff_email_directory','SELECT') then raise exception 'private data exposed to guests';end if;
 if has_table_privilege('anon','public.site_news','DELETE') then raise exception 'guest deletion allowed';end if;
 if not exists(select 1 from public.site_settings where id=1) then raise exception 'public settings unavailable';end if;
end $$;
reset role;
select 'guest visibility and access checks passed' as result;
rollback;