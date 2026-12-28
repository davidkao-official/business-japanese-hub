begin;
select plan(7);

insert into auth.users (id, aud, role) values
  ('31200000-0000-4000-8000-000000000001', 'authenticated', 'authenticated'),
  ('31200000-0000-4000-8000-000000000002', 'authenticated', 'authenticated');

select ok((select relrowsecurity from pg_class where oid = 'public.plus_launch_notice'::regclass), 'launch notice has RLS enabled');
select ok(not has_table_privilege('anon', 'public.plus_launch_notice', 'select,insert,update,delete')
  and not has_table_privilege('authenticated', 'public.plus_launch_notice', 'select,insert,update,delete'), 'browser roles cannot read or change requests');
select ok(not has_table_privilege('service_role', 'public.plus_launch_notice', 'update,truncate'), 'service role cannot rewrite requests');

set local role service_role;
insert into public.plus_launch_notice (user_id) values ('31200000-0000-4000-8000-000000000001');
insert into public.plus_launch_notice (user_id) values ('31200000-0000-4000-8000-000000000001') on conflict (user_id) do nothing;
insert into public.plus_launch_notice (user_id) values ('31200000-0000-4000-8000-000000000002');
select is((select count(*) from public.plus_launch_notice), 2::bigint, 'a repeated request keeps one row per account');
delete from public.plus_launch_notice where user_id = '31200000-0000-4000-8000-000000000001';
select is((select count(*) from public.plus_launch_notice), 1::bigint, 'an account can withdraw its request');
select throws_ok($$ insert into public.plus_launch_notice (user_id) values ('31200000-0000-4000-8000-000000000009') $$,
  '23503', null, 'a request needs an existing account');
reset role;

delete from auth.users where id = '31200000-0000-4000-8000-000000000002';
select is((select count(*) from public.plus_launch_notice), 0::bigint, 'deleting the account deletes its request');

select * from finish();
rollback;
