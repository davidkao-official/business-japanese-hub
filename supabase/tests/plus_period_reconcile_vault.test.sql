begin;

select plan(1);

update public.scheduled_job_config
set value = 'https://example.invalid/functions/v1/plus-period-reconcile'
where key = 'plus_period_reconcile_function_url';

create role plus_cron_vault_test nologin;
grant usage on schema public, vault to plus_cron_vault_test;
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
