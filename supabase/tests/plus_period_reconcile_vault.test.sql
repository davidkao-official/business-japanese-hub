begin;

select plan(2);

update public.scheduled_job_config
set value = 'https://example.invalid/functions/v1/plus-period-reconcile'
where key = 'plus_period_reconcile_function_url';

update public.scheduled_job_config
set value = 'missing_plus_cron_test_secret'
where key = 'scheduled_job_secret_vault_name';

select throws_ok(
  'select public.scheduled_plus_period_reconcile_call()',
  'P0001',
  'scheduled_plus_period_reconcile_call: vault secret "missing_plus_cron_test_secret" is not set.',
  'cron reports a missing Vault secret as an error when its URL is configured'
);

create role plus_cron_vault_test nologin;
-- Postgres 17 does not give the role creator SET or INHERIT by default.
grant plus_cron_vault_test to current_user with set true, inherit true;
grant usage on schema public, vault to plus_cron_vault_test;
grant create on schema public to plus_cron_vault_test;
grant select on public.scheduled_job_config to plus_cron_vault_test;
create policy plus_cron_vault_test_read on public.scheduled_job_config
  for select to plus_cron_vault_test using (true);
alter function public.scheduled_plus_period_reconcile_call() owner to plus_cron_vault_test;

select throws_ok(
  'select public.scheduled_plus_period_reconcile_call()',
  '42501', null,
  'cron reports a Vault permission failure as an error'
);

select * from finish();
rollback;
