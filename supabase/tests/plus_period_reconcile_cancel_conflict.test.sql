begin;

select plan(3);

insert into auth.users (id, aud, role)
values ('65000000-0000-0000-0000-000000000299', 'authenticated', 'authenticated');

insert into public.plus_membership_ecpay_order (
  merchant_trade_no, environment, user_id, plan_code, period_amount_twd,
  exec_times, consent_revision, status, created_at
) values (
  'BJHP0000000000000299', 'stage', '65000000-0000-0000-0000-000000000299',
  'plus_early_access_monthly', 299, 99, 'consent-v1', 'active', '2026-11-01T00:00:00Z'
);

select public.end_plus_ecpay_order_if_status('BJHP0000000000000299', 'pending');
select is(
  (select status from public.plus_membership_ecpay_order where merchant_trade_no = 'BJHP0000000000000299'),
  'active', 'stale pending reconciliation preserves an order activated since the claim'
);

update public.plus_membership_ecpay_order
set status = 'cancel_requested'
where merchant_trade_no = 'BJHP0000000000000299';

select public.end_plus_ecpay_order_if_status('BJHP0000000000000299', 'active');
select is(
  (select status from public.plus_membership_ecpay_order where merchant_trade_no = 'BJHP0000000000000299'),
  'cancel_requested', 'stale active reconciliation preserves a cancellation requested since the claim'
);

insert into public.plus_membership_ecpay_receipt (
  source_event_id, merchant_trade_no, kind, rtn_code, process_at, facts_sha256
) values (
  'BJHP0000000000000299:provider-cancel', 'BJHP0000000000000299', 'cancel', '1',
  '2026-11-01T00:01:00Z', repeat('a', 64)
);

select throws_ok($$
  select public.confirm_plus_ecpay_customer_cancel(
    'BJHP0000000000000299', '90100149', repeat('b', 64), '2026-11-01T00:02:00Z'
  )
$$, 'P0001', 'conflicting customer cancel evidence',
  'conflicting cancel evidence aborts the close so its order remains queued');

select * from finish();
rollback;
