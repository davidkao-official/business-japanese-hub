-- Paddle Billing one-time Plus Pass plans (30-day & 90-day) and idempotent receipt ledger.
-- Reuses the existing provider-neutral `plus_membership_event` / `record_plus_membership_event` lifecycle.

alter table public.plus_membership_plan
  drop constraint if exists plus_membership_plan_currency_check,
  add constraint plus_membership_plan_currency_check check (currency in ('TWD', 'USD'));

alter table public.plus_membership_plan
  drop constraint if exists plus_membership_plan_interval_check,
  add constraint plus_membership_plan_interval_check check (interval in ('month', 'pass_30d', 'pass_90d'));

insert into public.plus_membership_plan (plan_code, currency, amount_minor, interval, active)
values
  ('plus_pass_30d', 'USD', 999, 'pass_30d', true),
  ('plus_pass_90d', 'USD', 2499, 'pass_90d', true)
on conflict (plan_code) do nothing;

create table public.plus_membership_paddle_receipt (
  source_event_id text primary key,
  environment text not null check (environment in ('sandbox', 'live')),
  transaction_id text not null check (length(trim(transaction_id)) > 0),
  customer_id text not null check (length(trim(customer_id)) > 0),
  user_id uuid not null references auth.users(id),
  plan_code text not null references public.plus_membership_plan(plan_code),
  kind text not null check (kind in ('pass_completed', 'refund', 'chargeback')),
  consent_revision text not null check (length(consent_revision) between 1 and 64),
  price_id text not null check (length(trim(price_id)) > 0),
  currency_code text not null check (length(trim(currency_code)) = 3),
  total_amount_minor integer not null check (total_amount_minor >= 0),
  occurred_at timestamptz not null,
  period_start timestamptz not null,
  period_end timestamptz not null,
  facts_sha256 text not null check (facts_sha256 ~ '^[0-9a-f]{64}$'),
  lifecycle_result text check (lifecycle_result in ('applied', 'replayed', 'stale', 'conflict', 'not_mapped')),
  received_at timestamptz not null default now(),
  check (period_end > period_start)
);

create index plus_membership_paddle_receipt_tx_idx
  on public.plus_membership_paddle_receipt (transaction_id, environment, kind);

alter table public.plus_membership_paddle_receipt enable row level security;

revoke all on table public.plus_membership_paddle_receipt from public, anon, authenticated, service_role;
grant select on table public.plus_membership_paddle_receipt to service_role;

create or replace function public.record_plus_paddle_receipt(
  p_source_event_id text,
  p_environment text,
  p_transaction_id text,
  p_customer_id text,
  p_user_id uuid,
  p_plan_code text,
  p_kind text,
  p_consent_revision text,
  p_price_id text,
  p_currency_code text,
  p_total_amount_minor integer,
  p_occurred_at timestamptz,
  p_period_start timestamptz,
  p_period_end timestamptz,
  p_facts_sha256 text
)
returns text
language plpgsql
security definer
set search_path = public
as $$
declare
  v_existing public.plus_membership_paddle_receipt%rowtype;
begin
  insert into public.plus_membership_paddle_receipt (
    source_event_id, environment, transaction_id, customer_id, user_id,
    plan_code, kind, consent_revision, price_id, currency_code,
    total_amount_minor, occurred_at, period_start, period_end, facts_sha256
  ) values (
    p_source_event_id, p_environment, p_transaction_id, p_customer_id, p_user_id,
    p_plan_code, p_kind, p_consent_revision, p_price_id, p_currency_code,
    p_total_amount_minor, p_occurred_at, p_period_start, p_period_end, p_facts_sha256
  )
  on conflict (source_event_id) do nothing;

  if found then
    return 'recorded';
  end if;

  select r.* into v_existing
  from public.plus_membership_paddle_receipt r
  where r.source_event_id = p_source_event_id;

  if v_existing.facts_sha256 = p_facts_sha256
     and v_existing.transaction_id = p_transaction_id
     and v_existing.user_id = p_user_id
     and v_existing.plan_code = p_plan_code
     and v_existing.kind = p_kind then
    return 'replayed';
  end if;

  return 'conflict';
end;
$$;

create or replace function public.set_plus_paddle_receipt_result(
  p_source_event_id text,
  p_result text
)
returns void
language plpgsql
security definer
set search_path = public
as $$
begin
  update public.plus_membership_paddle_receipt
  set lifecycle_result = p_result
  where source_event_id = p_source_event_id
    and lifecycle_result is null;
end;
$$;

revoke all on function public.record_plus_paddle_receipt(
  text, text, text, text, uuid, text, text, text, text, text, integer, timestamptz, timestamptz, timestamptz, text
) from public, anon, authenticated, service_role;
grant execute on function public.record_plus_paddle_receipt(
  text, text, text, text, uuid, text, text, text, text, text, integer, timestamptz, timestamptz, timestamptz, text
) to service_role;

revoke all on function public.set_plus_paddle_receipt_result(text, text)
  from public, anon, authenticated, service_role;
grant execute on function public.set_plus_paddle_receipt_result(text, text)
  to service_role;
