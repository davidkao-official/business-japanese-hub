/**
 * Shared Plus period-charge ingest path.
 *
 * Both the ECPay PeriodReturnURL callback and the scheduled read-back
 * (`plus-period-reconcile`) feed every successful authorization through this
 * one function, so receipts stay idempotent on `source_event_id` and lifecycle
 * events are written exactly once.
 */
import { parseFormUrlEncoded, type EcpayTransport } from '../../../src/lib/payments/ecpay/adapter.ts';
import {
  buildPeriodCancelFields,
  buildPeriodQueryFields,
  paidPeriodFor,
  parsePeriodQueryResponse,
  type EcpayPeriodAuthorization,
} from '../../../src/lib/payments/ecpay/period.ts';
import { sha256Hex, verifyCheckMac } from '../../../src/lib/payments/ecpay/checkmac.ts';
import { ECPAY_URLS } from '../../../src/lib/payments/ecpay/urls.ts';
import type { DbClient } from './db.ts';
import type { Env } from './env.ts';
import type { Logger } from './log.ts';
import { resolvePlusMembershipAccess } from './membership.ts';

export interface PlusEcpayOrder {
  merchant_trade_no: string;
  user_id: string;
  plan_code: string;
  environment: string;
  period_amount_twd: number;
}

export interface IngestDeps {
  env: Env;
  db: DbClient;
  log: Logger;
  transport: EcpayTransport;
  now: () => Date;
}

/** Only a signed, order-bound Cancel acknowledgement can release a local order.
 * ECPay: https://developers.ecpay.com.tw/2900/ (1 success; 90100149 disabled).
 */
export interface PlusStopConfirmation {
  fields: Record<string, string>;
  confirmedAt: Date;
}

export async function requestPlusEcpayStop(
  { env, transport, now, log }: IngestDeps,
  merchantTradeNo: string,
): Promise<PlusStopConfirmation | null> {
  try {
    const fields = await buildPeriodCancelFields({
      merchantId: env.ecpayMerchantId!, merchantTradeNo, now: now(),
      hashKey: env.ecpayHashKey!, hashIV: env.ecpayHashIV!,
    });
    const response = await transport.post(
      ECPAY_URLS[env.ecpayEnv!].creditCardPeriodAction, fields, 15_000,
    );
    const result = parseFormUrlEncoded(response.body);
    if (response.status !== 200 || result.MerchantID !== env.ecpayMerchantId ||
      result.MerchantTradeNo !== merchantTradeNo ||
      !['1', '90100149'].includes(result.RtnCode) ||
      !await verifyCheckMac(result, env.ecpayHashKey!, env.ecpayHashIV!, result.CheckMacValue)) {
      throw new Error(`Cancel rejected: ${result.RtnCode}`);
    }
    return { fields: result, confirmedAt: now() };
  } catch (error) {
    log.error({ merchantTradeNo, error: String(error) }, 'ecpay plus stop unconfirmed; order kept open');
    return null;
  }
}

export async function stopPlusEcpayOrder(deps: IngestDeps, merchantTradeNo: string): Promise<boolean> {
  return (await requestPlusEcpayStop(deps, merchantTradeNo)) !== null;
}

/** The input is a verified Cancel response, never browser-supplied fields. */
export async function persistPlusCustomerCancel(
  { db, log }: Pick<IngestDeps, 'db' | 'log'>,
  merchantTradeNo: string,
  confirmation: PlusStopConfirmation,
): Promise<boolean> {
  const result = await db.rpc('confirm_plus_ecpay_customer_cancel', {
    p_merchant_trade_no: merchantTradeNo,
    p_rtn_code: confirmation.fields.RtnCode,
    p_facts_sha256: await sha256Hex(JSON.stringify(Object.entries(confirmation.fields).sort())),
    p_confirmed_at: confirmation.confirmedAt.toISOString(),
  });
  if (result.error || typeof result.data?.provider_canceled_at !== 'string' ||
    !Number.isFinite(Date.parse(result.data.provider_canceled_at))) {
    log.error({ merchantTradeNo }, 'ecpay plus verified stop could not be persisted');
    return false;
  }
  return true;
}

export async function ingestPlusPeriodAuthorization(
  deps: IngestDeps,
  order: PlusEcpayOrder,
  auth: EcpayPeriodAuthorization,
): Promise<'ok' | 'retry'> {
  const { env, db, log } = deps;

  const receipt = await db.rpc('record_plus_ecpay_authorization', {
    p_source_event_id: auth.sourceEventId,
    p_merchant_trade_no: auth.merchantTradeNo,
    p_kind: 'authorization',
    p_rtn_code: auth.rtnCode,
    p_amount_twd: auth.amountTwd,
    p_gwsr: auth.gwsr,
    p_trade_no: auth.tradeNo,
    p_process_at: auth.processAt.toISOString(),
    p_total_success_times: auth.totalSuccessTimes,
    p_simulate_paid: auth.simulatePaid,
    p_facts_sha256: auth.factsSha256,
  });
  if (receipt.error) return 'retry';
  const bound = receipt.data as { status: string; source_event_id: string; total_success_times: number };
  const receiptStatus = bound.status;
  auth = { ...auth, sourceEventId: bound.source_event_id, totalSuccessTimes: bound.total_success_times };
  if (receiptStatus === 'conflict') {
    log.error({ sourceEventId: auth.sourceEventId }, 'ecpay plus receipt conflict');
    return 'ok';
  }
  if (receiptStatus === 'replayed') {
    const existing = await db.from('plus_membership_ecpay_receipt')
      .select('lifecycle_result')
      .eq('source_event_id', auth.sourceEventId)
      .maybeSingle();
    if (existing.error) return 'retry';
    if (existing.data?.lifecycle_result != null) return 'ok';
  }

  // A new charge on a duplicate or closed order must be visible to operators
  // and stopped at ECPay; it must never create an unqualified lifecycle stream.
  const current = await db.from('plus_membership_ecpay_order')
    .select('status,provider_canceled_at')
    .eq('merchant_trade_no', order.merchant_trade_no)
    .maybeSingle();
  if (current.error || !current.data) return 'retry';
  const stopAt = typeof current.data.provider_canceled_at === 'string'
    ? Date.parse(current.data.provider_canceled_at) : NaN;
  // Cancel returns no provider timestamp. The persisted, verified acknowledgement
  // is our observed stop boundary; receipt arrival time is never charge time.
  const delayedPreStopCharge = current.data.status === 'canceled' &&
    Number.isFinite(stopAt) && auth.processAt.getTime() <= stopAt;
  if (!auth.simulatePaid && auth.rtnCode === '1' &&
    ['pending', 'canceled', 'ended'].includes(String(current.data.status)) && !delayedPreStopCharge) {
    log.error(
      { merchantTradeNo: order.merchant_trade_no, sourceEventId: auth.sourceEventId },
      'duplicate or closed plus subscription charged; refund this charge manually',
    );
    if (!await stopPlusEcpayOrder(deps, order.merchant_trade_no)) return 'retry';

    const saved = await db.rpc('set_plus_ecpay_receipt_result', {
      p_source_event_id: auth.sourceEventId,
      p_result: 'not_mapped',
    });
    if (saved.error) return 'retry';
    if (current.data?.status === 'pending') {
      const ended = await db.rpc('end_plus_ecpay_order_if_status', {
        p_merchant_trade_no: order.merchant_trade_no, p_expected_status: 'pending',
      });
      if (ended.error) return 'retry';
    }
    log.error(
      { merchantTradeNo: order.merchant_trade_no, sourceEventId: auth.sourceEventId },
      'duplicate plus subscription canceled at ECPay; refund this charge manually',
    );
    return 'ok';
  }

  const amountMismatch = auth.amountTwd !== order.period_amount_twd;
  if (amountMismatch) {
    log.error({ sourceEventId: auth.sourceEventId }, 'ecpay plus amount mismatch');
  }
  if (auth.simulatePaid || auth.rtnCode !== '1' || amountMismatch) {
    const saved = await db.rpc('set_plus_ecpay_receipt_result', {
      p_source_event_id: auth.sourceEventId,
      p_result: 'not_mapped',
    });
    if (saved.error) return 'retry';
    return 'ok';
  }

  const eventType = auth.totalSuccessTimes === 1 ? 'membership_started' : 'membership_renewed';
  let firstAuthorizationAt = auth.processAt;
  if (auth.totalSuccessTimes !== 1) {
    const first = await db.from('plus_membership_ecpay_receipt')
      .select('process_at')
      .eq('merchant_trade_no', order.merchant_trade_no)
      .eq('kind', 'authorization')
      .eq('total_success_times', 1)
      .eq('rtn_code', '1')
      .eq('simulate_paid', false)
      .eq('amount_twd', order.period_amount_twd)
      .maybeSingle();
    if (first.error || !first.data) {
      log.error({ sourceEventId: auth.sourceEventId }, 'ecpay plus first authorization unavailable');
      return 'retry';
    }
    firstAuthorizationAt = new Date(String(first.data.process_at));
  }
  const { start, end } = paidPeriodFor(auth.processAt, firstAuthorizationAt);
  let result: unknown;
  try {
    const written = await db.rpc('record_plus_membership_event', {
      p_source_system: `ecpay_aio_period:${env.ecpayEnv}`,
      p_source_customer_id: order.merchant_trade_no,
      p_source_subscription_id: order.merchant_trade_no,
      p_source_event_id: auth.sourceEventId,
      p_user_id: order.user_id,
      p_plan_code: order.plan_code,
      p_event_type: eventType,
      p_occurred_at: auth.processAt.toISOString(),
      p_period_start: start.toISOString(),
      p_period_end: end.toISOString(),
      p_cancel_at_period_end: false,
      p_metadata: { gwsr: auth.gwsr, total_success_times: auth.totalSuccessTimes },
    });
    if (written.error) throw new Error('membership event write failed');
    result = written.data;
  } catch {
    log.error({ sourceEventId: auth.sourceEventId }, 'ecpay plus membership event write failed');
    return 'retry';
  }
  if (result !== 'applied' && result !== 'replayed' && result !== 'stale' && result !== 'conflict') {
    return 'retry';
  }
  const saved = await db.rpc('set_plus_ecpay_receipt_result', {
    p_source_event_id: auth.sourceEventId,
    p_result: result,
  });
  if (saved.error) return 'retry';

  const access = await resolvePlusMembershipAccess(db, String(order.user_id));
  log.info({ sourceEventId: auth.sourceEventId, access }, 'ecpay plus membership access resolved');
  return 'ok';
}

export type PlusReadBack =
  | { kind: 'failed' }
  | { kind: 'done'; execStatus: string; authorizations: number; retry: boolean };

/**
 * Query one Plus order at ECPay (QueryCreditCardPeriodInfo) and ingest every
 * successful authorization it reports. The scheduled read-back and the
 * first-authorization callback both use this, so a charge found here has the
 * same `source_event_id` (`<MTN>:auth:<gwsr>`) and replays instead of
 * conflicting.
 */
export async function readBackPlusOrder(
  deps: IngestDeps,
  order: PlusEcpayOrder,
): Promise<PlusReadBack> {
  const { env, log, transport, now } = deps;
  const ecpayEnv = env.ecpayEnv;
  if (!env.ecpayMerchantId || !env.ecpayHashKey || !env.ecpayHashIV || !ecpayEnv) {
    log.warn({ merchantTradeNo: order.merchant_trade_no }, 'plus period query unavailable');
    return { kind: 'failed' };
  }

  let query: Awaited<ReturnType<typeof parsePeriodQueryResponse>>;
  try {
    const fields = await buildPeriodQueryFields({
      merchantId: env.ecpayMerchantId,
      merchantTradeNo: order.merchant_trade_no,
      now: now(),
      hashKey: env.ecpayHashKey,
      hashIV: env.ecpayHashIV,
    });
    const response = await transport.post(
      ECPAY_URLS[ecpayEnv].queryCreditCardPeriodInfo,
      fields,
      15_000,
    );
    if (response.status !== 200) throw new Error(`unexpected query status ${response.status}`);
    query = await parsePeriodQueryResponse(response.body, order.merchant_trade_no);
  } catch (error) {
    log.warn(
      {
        merchantTradeNo: order.merchant_trade_no,
        error: error instanceof Error ? error.message : 'unknown error',
      },
      'plus period query failed',
    );
    return { kind: 'failed' };
  }

  let retry = false;
  for (const auth of query.authorizations) {
    const outcome = await ingestPlusPeriodAuthorization(deps, order, auth);
    if (outcome === 'retry') retry = true;
  }
  return {
    kind: 'done',
    execStatus: query.execStatus,
    authorizations: query.authorizations.length,
    retry,
  };
}
