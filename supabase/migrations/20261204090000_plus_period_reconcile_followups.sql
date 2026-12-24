create or replace function public.scheduled_plus_period_reconcile_call()
returns void
language plpgsql
security definer
set search_path = public
as $$
declare
  function_url text;
  secret_name  text;
  job_secret   text;
begin
  select value into function_url from public.scheduled_job_config
    where key = 'plus_period_reconcile_function_url';
  select value into secret_name from public.scheduled_job_config
    where key = 'scheduled_job_secret_vault_name';

  if function_url is null or function_url like 'https://<project-ref>%' then
    raise notice 'scheduled_plus_period_reconcile_call: plus_period_reconcile_function_url is not configured; skipping.';
    return;
  end if;

  secret_name := coalesce(secret_name, 'scheduled_job_secret');
  select decrypted_secret into job_secret
    from vault.decrypted_secrets
    where name = secret_name
    limit 1;

  if job_secret is null then
    raise exception 'scheduled_plus_period_reconcile_call: vault secret "%" is not set.', secret_name;
  end if;

  perform net.http_post(
    url     := function_url,
    headers := jsonb_build_object(
      'Content-Type', 'application/json',
      'X-Scheduled-Job-Secret', job_secret
    ),
    body    := '{}'::jsonb
  );
end;
$$;

-- A provider request can outlast the order state that authorized the close.
create function public.end_plus_ecpay_order_if_status(
  p_merchant_trade_no text, p_expected_status text
)
returns void language sql security definer set search_path = public as $$
  update public.plus_membership_ecpay_order
  set status = 'ended', updated_at = now()
  where merchant_trade_no = p_merchant_trade_no
    and status = p_expected_status and status in ('pending', 'active');
$$;

revoke all on function public.end_plus_ecpay_order_if_status(text,text) from public, anon, authenticated;
grant execute on function public.end_plus_ecpay_order_if_status(text,text) to service_role;

create or replace function public.confirm_plus_ecpay_customer_cancel(
  p_merchant_trade_no text, p_rtn_code text, p_facts_sha256 text,
  p_confirmed_at timestamptz
)
returns jsonb language plpgsql security definer set search_path = public as $$
declare
  v_order public.plus_membership_ecpay_order%rowtype;
begin
  select * into v_order from public.plus_membership_ecpay_order
  where merchant_trade_no = p_merchant_trade_no for update;
  if not found then raise exception 'unknown ecpay order'; end if;
  if v_order.provider_canceled_at is not null then
    return jsonb_build_object('provider_canceled_at', v_order.provider_canceled_at);
  end if;
  if v_order.status not in ('active', 'cancel_requested')
    or p_rtn_code is null or p_rtn_code not in ('1', '90100149')
    or p_confirmed_at is null or not isfinite(p_confirmed_at)
    or p_confirmed_at < v_order.created_at
    or p_facts_sha256 is null or p_facts_sha256 !~ '^[0-9a-f]{64}$' then
    raise exception 'invalid customer cancel evidence';
  end if;
  if public.record_plus_ecpay_receipt(
    p_merchant_trade_no || ':provider-cancel', p_merchant_trade_no, 'cancel',
    p_rtn_code, null, null, null, p_confirmed_at, null, false, p_facts_sha256
  ) = 'conflict' then
    raise exception 'conflicting customer cancel evidence';
  end if;
  update public.plus_membership_ecpay_order
  set status = 'canceled', provider_canceled_at = p_confirmed_at,
      cancel_reconcile_pending = true, updated_at = clock_timestamp(),
      reconcile_after = least(reconcile_after, clock_timestamp())
  where merchant_trade_no = p_merchant_trade_no;
  return jsonb_build_object('provider_canceled_at', p_confirmed_at);
end;
$$;
