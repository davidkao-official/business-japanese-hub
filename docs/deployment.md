# Production deployment runbook

This runbook keeps the public frontend deployable while payment, entitlement,
auth, legal, email, refund, and reconciliation paths remain server-authoritative
and fail closed.

## 0. Production admission boundary

A repository change can pass source review without being authorized for production. Treat these as separate gates:

| Gate | What it proves | What it does **not** prove |
| --- | --- | --- |
| Code admission | Exact source/tests/review are acceptable | Production release is authorized |
| Production release | Exact migration/Edge/frontend effects are approved and verified | Private content is published or recurring billing is live |
| Content publication | Exact approved private revision is imported/published through its publication contract | Billing is enabled or learning value is proven |
| Billing activation | Exact admitted provider/customer/legal/receipt lifecycle is ready for real recurring charges | Product launch acceptance |

Until the deployment owner verifies a separate release control, **every `main` merge is production-sensitive, including docs-only merges**. #181 demonstrated a docs-only merge that redeployed 17 production Edge Functions. Follow [#186](https://github.com/davidkao-official/business-japanese-hub/issues/186), [#97](https://github.com/davidkao-official/business-japanese-hub/issues/97), and the current [#166](https://github.com/davidkao-official/business-japanese-hub/issues/166) handoff before any merge.

Keep evidence categories distinct: source/unit/DB tests; exact hosted build; canonical frontend served SHA; live migration ledger; live Edge inventory/source attribution; authenticated production behavior; and real recurring-payment evidence. `Supabase Preview: SKIPPED` is never deployment proof.

### Historical Book operations

The PayPal/USD Book catalog, Book checkout, finance, email/outbox, scheduler, first-revenue and Book golden-path commands later in this runbook are retained as **historical one-time Book operational procedures and audit context**. They are not a Business Japanese Hub Plus recurring-membership activation recipe. Do not migrate historical Book Orders/Payments/Refunds/Entitlements into memberships or infer Plus access from them.

For current Plus admission, use [#107](https://github.com/davidkao-official/business-japanese-hub/issues/107) and [#112](https://github.com/davidkao-official/business-japanese-hub/issues/112), together with [`docs/payments/plus-recurring-admission.md`](payments/plus-recurring-admission.md) and [`docs/payments/plus-stage8a-provider-preflight.md`](payments/plus-stage8a-provider-preflight.md); do not duplicate that provider preflight here.

**Supabase production release control is proposed and inactive.** Before any
production migration or Edge Function release, use the owner-authorized
[controlled release contract](supabase-release-control.md); its toggle-only
decision does not authorize a release.

### Pre-merge compatibility while Supabase production auto-deploy is disabled

Before admitting a `main` candidate during this period, record an explicit
pre-merge disposition proving it is safe with the **currently active** Supabase
backend, identified by its production migration ledger and full deployed
function/version/config inventory, and the actual active Library and Career
Game production SHAs and publication floors. If separately authorized reads
cannot establish that baseline, hold the merge. This check must precede the
merge because both Cloudflare projects continue to deploy from `main`; a later
backend-release check cannot prevent an incompatible frontend from going live.
If a candidate needs new backend behavior, split it into a backward-compatible
expand merge, separately authorized backend release and verification, then a
separately authorized frontend-activation merge. Keep Cloudflare automatic
deployment enabled and its project settings unchanged.

## 1. Canonical frontends: two Cloudflare Pages projects

The canonical production frontends are:

```text
Library      https://business-japanese-hub.pages.dev/
Career Game  https://business-japanese-career-game.pages.dev/
```

GitHub Pages is **not** a deployment target for this project. Do not reintroduce
a repository project-path build, a copied top-level `404.html`, or a GitHub Pages
deploy workflow unless a later explicit deployment decision supersedes this
runbook.

Both projects use the same repository and committed `pnpm` version, with
production branch `main` and repository root as the build root:

| Pages project | Build command | Output | Root/base |
| --- | --- | --- | --- |
| `business-japanese-hub` | `pnpm build:library:deploy` | `dist` | repository root / `/` |
| `business-japanese-career-game` | `pnpm build:career-game:deploy` | `dist-career-game` | repository root / `/` |

The existing Library project and URL are preserved. The second project avoids a
custom gateway/path multiplexer and provides a separate deployment history and
rollback surface. Each Pages project validates and builds only its own product,
so a product-specific build failure cannot block the counterpart's deployment.
Either artifact can also be rolled back without replacing the other or changing
shared platform data.
`DEPLOY_BASE_PATH` remains unset for Library; Career Game also builds for `/`.
The named deploy scripts are the canonical Pages command contract and are
exercised by `src/test/frontend-builds.test.ts`. The Library command verifies
released Books and the Library TypeScript graph before building; the Game
command verifies the Career Game TypeScript graph before building.

### Frontend artifact-admission authority

**Clean hosted checkout is the frontend artifact-admission authority.** GitHub
exact-head and PR merge-result CI are clean-checkout source/test gates;
Cloudflare Pages clean-checkout builds, previews, and production are the
authoritative frontend artifact builds for this topology. The two canonical
Pages projects must use only this public repository checkout and its locked
dependencies: they must not mount, check out, copy, or otherwise make the
private canonical content repository available. This is an external Cloudflare
project-setting/hosted-environment fact; owner confirmation and the resulting
hosted build evidence are required before artifact admission.

`pnpm build:library:deploy` and `pnpm build:career-game:deploy` both begin with
`pnpm check:public-content-boundary`; CI runs the same guard in both exact-head
and merge-result clean checkouts. The guard protects public source admission
(including disclosed legacy inventory and reserved/contract-shaped Practice
authoring artifacts). It does not claim to prove that arbitrary files visible
to a developer's machine cannot be read by a local bundler. Local builds remain
functional/visual/smoke QA only and must not be used as private-content
artifact-isolation evidence. Do not reintroduce local Vite/Rollup provenance or
Vite/CSS/HTML/module parser heuristics as a substitute for the hosted boundary.

GitHub CI retains the combined root build as the cross-product gate for every
pull request and `main` push:

```text
pnpm build
├── verify committed Library Book releases and learning catalog
├── typecheck all projects
├── build Library → dist/
└── build Career Game → dist-career-game/
```

Each project uploads only its own artifact. Neither output may contain a
top-level `404.html`: Cloudflare then serves the corresponding SPA root for an
unmatched history route. Library owns its Book/Reader routes; Career Game owns
`/cases/:slug` and its stable `/case-link?scenarioId=...` resolver. Unknown or
removed stable targets render the owning product's unavailable surface rather
than redirecting to unrelated content.

Cloudflare Pages treats a project without a top-level `404.html` as a SPA and
serves the root application for unmatched history routes. The production build
therefore deliberately does **not** generate the old GitHub Pages `404.html`
artifact.

Frontend production environment variables:

- `VITE_SUPABASE_URL`
- `VITE_SUPABASE_ANON_KEY`
- optional `VITE_EDGE_FUNCTIONS_BASE_URL` (otherwise derived from the Supabase URL)
- Library `VITE_CAREER_GAME_ORIGIN=https://business-japanese-career-game.pages.dev/`
- Career Game `VITE_LIBRARY_ORIGIN=https://business-japanese-hub.pages.dev/`

Both frontend builds consume the same repository-root public Supabase values;
Career Game's Vite config sets `envDir` accordingly. Only `VITE_` values are
browser-public. Service-role, payment-provider, email and scheduler credentials
must never enter either artifact; `src/test/frontend-builds.test.ts` enforces
that boundary with build sentinels.

Without the Supabase variables, the live frontend intentionally serves only the
free/public catalog and paid purchase remains unavailable.

The authenticated checkout and order-status functions accept browser CORS only
from the exact server-side `PUBLIC_SITE_URL`. For the current canonical origin,
set:

```text
PUBLIC_SITE_URL=https://business-japanese-hub.pages.dev/
```

Keep Supabase Auth Site URL aligned with the Library origin. Career Game supports
existing-account password login without an auth redirect. Because the products
have separate origins, browser session storage is intentionally isolated: users
reauthenticate with the same `auth.users` identity on Career Game. Do not add
cross-origin SSO, widen payment CORS, or change `PUBLIC_SITE_URL`. A future
redirect-based Game flow must explicitly allow-list only the exact Game origin.
See `docs/shared-backend-and-identity.md` for the full session matrix.

The authenticated `career-game-progress` function has its own exact
`CAREER_GAME_SITE_URL` CORS seam. Set it to
`https://business-japanese-career-game.pages.dev/` for production; if absent or
different, authenticated Game persistence fails closed while anonymous play
remains device-local. Do not add the Game origin to payment CORS or repurpose
`PUBLIC_SITE_URL`. The
`library-learning-evidence` function continues to use the canonical Library
`PUBLIC_SITE_URL` and independently verifies paid-chapter entitlement. The
anonymous `product-analytics` function accepts either exact product origin and
only the bounded vocabulary in `docs/product-validation-analytics.md`; its logs
are never identity, progress, payment or entitlement evidence.
If a custom domain later becomes canonical, update Cloudflare, `PUBLIC_SITE_URL`,
Auth redirects, CORS evidence, payment return URLs, email links, and this runbook
together rather than running two canonical origins.

Before opening a PR, build and smoke both served artifacts from one checkout:

```bash
pnpm build
pnpm smoke:built-frontends
```

After a product preview or production deployment, run its profile-specific
smoke. The Library smoke covers representative free, paid/gated, purchase-result
and stable-reference routes; the Career Game smoke covers its root, stable Case
route and graceful unknown Case:

```bash
pnpm smoke:deployment https://business-japanese-hub.pages.dev/ library
pnpm smoke:deployment https://business-japanese-career-game.pages.dev/ career-game
```

The smoke verifies product identity, HTML/content types, emitted assets, direct
SPA routes for all three Career Game cases, the deployed Career Game runtime
catalog markers for the two new cases, and that deep-link requests were not
redirected to another URL. The full case-specific validation and the evidence
boundary for #59 are documented in `docs/career-game-validation.md`.
The commercial Book itself should additionally be checked manually through its
current catalog route as part of the paid golden path.

Keep three deployment facts separate: a GitHub merge makes a commit reachable
from `main`; a successful Cloudflare Pages build reports that a project deployed;
and production exact-head active means the canonical origin serves that intended
commit. The first two facts do not establish the third. After Cloudflare reports
the intended `main` deployment successful, check out that exact commit and run
the two profile-specific commands above. They default to the checkout's Git
HEAD and verify the deployed HTML marker, `build-info.json`, cache contract,
loadable same-origin assets, and representative SPA routes. The exact identity/cache
contract, including independent Library and Career Game rollback revisions, is
defined in `docs/deployment-cache-safety.md`.

Cloudflare PR previews use dynamic origins. They are valid for anonymous UI,
route/reload and cross-link QA, but authenticated Edge Functions remain exact-
origin and fail closed on arbitrary preview hosts. Do not introduce wildcard
CORS merely to make a preview session persistent.

The historical, already-disclosed legacy Book releases can be inspected in the
browser bundle (`docs/accounts-and-entitlement.md` §7). Server-authoritative
ownership and in-product access gates still are not DRM for those releases.
This does not apply to future proprietary/member content: its source and
delivery boundary are defined in `docs/private-content-delivery.md`.

## 2. Production Supabase activation

Do not perform production writes until the intended Supabase project and
credentials are explicitly identified. Never use `supabase db reset --linked`
on production.

For controlled production migrations and Edge Function releases, follow the
proposed, inactive [Supabase release-control contract](supabase-release-control.md).
The commands below are legacy launch-runbook examples: they are conditional
procedures, not an authorization or a complete release plan. Do not execute
them as a batch for a governed release; use only the exact commands and scope
separately authorized for that release.

### 2.1 Exact-head local gates

From an exact reviewed `main`:

```bash
pnpm typecheck
deno check supabase/functions/*/index.ts
pnpm lint
pnpm test
pnpm build
pnpm test:db-guard
pnpm validate:db
```

The DB gate must use the [owned disposable validation runbook](db-validation.md).
Never substitute raw local reset/start/stop commands when the guard refuses.

### 2.2 Link and preflight the intended project

These link and dry-run examples are conditional read/preflight steps. A
production link or authenticated read still requires owner authorization for
the exact project, operator and read scope under the release-control contract.
The local `project_id` is not proof of the linked target.

```bash
supabase login
supabase link --project-ref <production-project-ref>
supabase migration list --linked
supabase db push --linked --dry-run
```

If the first-sale migration reports duplicate pending Orders or another
financial inconsistency, stop and reconcile those facts manually. Migrations
must never guess or discard financial state merely to proceed.

### 2.3 Server-only secrets

For the smallest first-revenue profile, enable PayPal/USD plus Resend only:

- `PAYPAL_CLIENT_ID`
- `PAYPAL_CLIENT_SECRET`
- `PAYPAL_ENV=prod`
- `PAYPAL_WEBHOOK_ID`
- `DEPLOYMENT_ENV=production`
- `ORDER_EMAIL_PROVIDER=resend`
- `RESEND_API_KEY`
- verified `ORDER_EMAIL_FROM`
- `PUBLIC_SITE_URL=https://business-japanese-hub.pages.dev/`
- `CAREER_GAME_SITE_URL=https://business-japanese-career-game.pages.dev/`
- `SUPPORT_EMAIL`
- `LEGAL_SELLER_NAME`
- generated `SCHEDULED_JOB_SECRET`

`CAREER_GAME_SITE_URL` is not a payment-provider secret and never changes
`PUBLIC_SITE_URL`. It is required only when authenticated Career Game persistence
and product validation are activated at the canonical Game origin; if absent,
those browser-origin requests fail closed without affecting anonymous play or the
Library paid path.

Supabase supplies `SUPABASE_URL` and `SUPABASE_SERVICE_ROLE_KEY`. Never expose a
service-role / secret key in Cloudflare Pages, GitHub repository variables, or
client code.

`DEPLOYMENT_ENV=production` is required. Missing, misspelled, or non-production
values disable live providers. A production deployment paired with
`PAYPAL_ENV=sandbox` or `ECPAY_ENV=stage` is rejected before checkout.

ECPay credentials may remain absent for the PayPal/USD first launch. Do not
release a TWD catalog row until its production operational evidence is ready.

### 2.4 Commerce-data preflight

Before applying migrations to a database that contains commerce data, run this
read-only preflight. Every query must return zero rows:

```sql
select payment_id, count(*)
  from public.refunds
 group by payment_id having count(*) > 1;

select provider, provider_refund_ref, count(*)
  from public.refunds
 where provider_refund_ref is not null
 group by provider, provider_refund_ref having count(*) > 1;

select source_order_id, count(*)
  from public.book_entitlement
 where source_order_id is not null
 group by source_order_id having count(*) > 1;

select id
  from public.payment_events
 where (
   processing_result is not null
   and processing_result not in (
     'succeeded', 'failed', 'verification_pending', 'refund_succeeded',
     'refund_pending', 'refund_failed', 'refund_mismatch',
     'unknown_reference', 'processing_error'
   )
 ) or (processed_at is null) <> (processing_result is null);
```

Stop on any result. Never delete financial rows merely to make a migration pass.
For an empty or quiesced first-revenue database, the committed unique-index
migrations are appropriate. If a target already has sustained writes or a large
ledger, prepare a separately reviewed online migration rather than improvising
inside `db push`.

### 2.5 Plus membership lifecycle bootstrap preflight

Before applying any #164/#165 lifecycle migration to a production target,
quiesce every existing membership projection writer and keep lifecycle writers
quiesced until the entire migration chain completes. Then run this read-only
preflight against the intended project before the first migration. Any nonzero
row count stops the rollout for separate review. This query is documentation
only and must not be run against production as part of this PR.

```sql
do $membership_preflight$
declare
  table_name text;
  row_count bigint;
begin
  foreach table_name in array array[
    'plus_membership_event',
    'plus_membership_subscription',
    'plus_membership_state',
    'plus_membership_access'
  ] loop
    if to_regclass(format('public.%I', table_name)) is not null then
      execute format('select count(*) from public.%I', table_name)
        into row_count;
      if row_count > 0 then
        raise exception 'Stop: lifecycle table % contains % rows', table_name, row_count;
      end if;
    end if;
  end loop;
end;
$membership_preflight$;
```

The first #164 migration acquires a writer-conflicting lock without waiting and
checks these tables before changing schema or privileges. It aborts if a writer
is active or any table is populated. A later migration repeats the empty-table
check as defense in depth; it cannot roll back earlier migrations that already
committed. Do not activate the new lifecycle RPC between migrations. The plan
catalog is excluded because it is configuration, not lifecycle evidence.

### 2.6 Apply migrations and deploy Edge Functions

These are conditional command examples, not release authority. The migration
dry run must match the entire separately approved pending delta; deploy Edge
Functions with one explicitly approved slug per command. Do not use a blanket
`functions deploy` command.

```bash
supabase db push --linked
supabase functions deploy <approved-slug> \
  --project-ref <production-project-ref> --use-api --jobs 1
```

Deploy using the JWT settings committed in `supabase/config.toml`. Both
`career-game-progress` and `library-learning-evidence` require verified JWTs;
their service-role persistence RPCs are not browser-executable.
`product-analytics` deliberately uses `verify_jwt=false` for anonymous Phase A
events, validates an exact non-authoritative vocabulary, and writes only
sanitized logs.

`plus-launch-notice` uses `verify_jwt=false` because a visitor's `GET` only asks
whether the feature is available; every account read or write verifies the
bearer in the handler. Apply its migration before deploying it. Until it is
deployed, the Plus page hides the notice.

The app records requests but does not send the notice. When applications open,
an operator lists the confirmed recipients in server-only SQL, sends the one
notice through the approved mail sender, then deletes the requests:

```sql
select u.email
from public.plus_launch_notice n
join auth.users u on u.id = n.user_id
where u.email_confirmed_at is not null
order by n.requested_at;
```

The page and the privacy policy promise one email and no other use, so do not
add these addresses to any other list.

### 2.6 Configure scheduled jobs

In server-only SQL/operator context, replace placeholder rows in
`scheduled_job_config` with this project's deployed `repair-reconcile`,
`order-email`, and `plus-period-reconcile` function URLs. Create Vault secret
`scheduled_job_secret` with the same value as `SCHEDULED_JOB_SECRET`.

Backend deploy must set `plus_period_reconcile_function_url`
(`https://<project-ref>.supabase.co/functions/v1/plus-period-reconcile`) after
deploying the `plus-period-reconcile` Edge Function; until it is set, the hourly
job logs and skips.

Keep these active jobs:

| Job | Schedule | Command |
| --- | --- | --- |
| `payments-repair-layer-b` | `*/10 * * * *` | `select public.scheduled_repair_call();` |
| `payments-recon-layer-c` | `0 3 * * *` | `select public.scheduled_reconciliation_call();` |
| `order-email-outbox` | `* * * * *` | `select public.scheduled_order_email_call();` |
| `plus-period-reconcile` | `17 * * * *` | `select public.scheduled_plus_period_reconcile_call();` |

Compute only the scheduled-job secret digest in a trusted shell:

```bash
read -r -s -p 'Scheduled job secret: ' BJH_SCHEDULED_JOB_SECRET
printf '\n'
BJH_SCHEDULED_JOB_SECRET_SHA256="$(
  printf %s "$BJH_SCHEDULED_JOB_SECRET" | openssl dgst -sha256 | awk '{print $2}'
)"
unset BJH_SCHEDULED_JOB_SECRET
printf 'SHA-256: %s\n' "$BJH_SCHEDULED_JOB_SECRET_SHA256"
```

Then pass only the digest to the readiness RPC:

```sql
select public.is_paid_launch_scheduler_ready(
  'https://<project-ref>.supabase.co/functions/v1/repair-reconcile',
  'https://<project-ref>.supabase.co/functions/v1/order-email',
  '<SCHEDULED_JOB_SECRET_SHA256>'
);
```

It must remain `false` until the deployed workers have produced fresh durable
success heartbeats.

### 2.7 Seed the released catalog

Review the dry run first, then sync the committed release ledger:

```bash
pnpm exec tsx scripts/update-catalog.ts --dry-run
```

Use the production invocation documented by the script only after confirming the
intended project and released prices. The browser cannot provide trusted amount,
currency, provider, or success state.

For the first-revenue profile, keep ECPay credentials absent and do not release
a TWD catalog row. `FUNDING_RECON_CSV` is an operator-supplied parser seam, not
an automated fresh report feed; ECPay/TWD requires separate dated settlement
report evidence before activation.

### 2.8 Auth, PayPal, and email external configuration

Configure Supabase Auth Site URL and redirect allow-list for:

```text
https://business-japanese-hub.pages.dev/
```

Current Career Game authentication is password-based and does not initiate a
redirect, so no Game redirect entry is needed. A future redirect flow must add
only `https://business-japanese-career-game.pages.dev/`; dynamic Pages preview
wildcards are not permitted.

Configure the PayPal production webhook as:

```text
https://<project-ref>.supabase.co/functions/v1/paypal-webhook
```

Subscribe the exact capture/refund event catalog in
`docs/payments/implementation-contract.md`. Browser return parameters never
replace authoritative webhook/provider evidence.

Verify the Resend sender used by `ORDER_EMAIL_FROM` and retain evidence of a
real matching order-confirmation delivery before closing the email launch gate.

### 2.9 Named finance access

Provision finance roles only for verified operator user IDs:

```sql
insert into public.finance_roles (user_id, role)
values ('<verified auth.users id>'::uuid, 'finance_admin')
on conflict do nothing;
```

`GET /functions/v1/finance` with that user's bearer JWT returns bounded samples
for Orders, Payments, Refunds, Entitlements, callbacks, email and audit state.
Reconciliation and actionable-failure totals come from the server-only
`finance_status_counts()` RPC.

`finance_viewer` is read-only and receives redacted outbox/audit samples;
`finance_admin` can inspect the privileged operational fields and request a full
refund. No operator action may declare a refund successful without provider
evidence.

### 2.10 Prime worker health

Before checkout can become available, invoke:

1. `repair-reconcile` with `{"mode":"repair"}`
2. `repair-reconcile` with `{"mode":"reconcile"}`
3. `order-email` with the configured `X-Scheduled-Job-Secret`

Confirm 2xx responses in Edge Function logs and retain the resulting counts.
Each authenticated worker invocation records `scheduled_job_health`.

Checkout fails closed when repair, reconciliation, or email health is stale,
when the latest run failed, or while a newer run has no result. A cron row alone
proves scheduling, not successful execution.

## 3. Paid-launch activation gates

Before accepting a real payment, all enabled-jurisdiction gates must have real
evidence:

- canonical Cloudflare frontend is reachable and its production environment
  points to the intended Supabase project;
- Supabase migrations/functions/auth redirects are live;
- released USD catalog price matches the committed release;
- real seller identity/contact fields are supplied and match the merchant setup;
- exact legal documents have received the required human/professional approval;
- PayPal merchant/KYC eligibility and live credentials are confirmed;
- PayPal webhook is configured with the exact event catalog;
- Resend sender and delivery are verified;
- scheduler readiness is `true`;
- named finance access works without shared merchant credentials.

Japan tax status is required before enabling JP checkout. It does not block the
current USD-first launch where otherwise lawful. JPY adapter work remains a
separate follow-up and must not delay first revenue.

## 4. Production golden path

Activate the remaining fail-closed gates in a controlled window and execute one
low-value real purchase:

```text
Cloudflare Storefront
→ 会議の日本語
→ free preview
→ authenticated checkout
→ PayPal approval/capture
→ authoritative webhook
→ exactly-one Entitlement
→ Library / Reader access
→ order result / receipt
→ real confirmation email
→ finance visibility
→ full refund
→ entitlement revocation
→ reconciliation
```

Also exercise duplicate/replayed webhook evidence. Do not mark a gate passed
without external evidence.

After the transaction, rerun both product smokes:

```bash
pnpm smoke:deployment:production
```

Inspect finance state, payment events, outbox state, scheduler health, and logs.

## 5. Rollback and observability

Before any Cloudflare rollback, consult the latest reviewed backend release
receipt and its per-product minimum compatible frontend rollback target and
publication revision/floor. Review the proposed Library or Career Game target
against the **current** database schema, Edge API/function versions and
publication state. Do not use ordinary rollback for a target below that floor
or when the floor/target is unknown. Stop and require a fresh compatibility
review and specific owner authorization for any such rollback; otherwise use a
separately authorized forward repair. Exact-SHA and cache smoke checks establish
frontend identity and availability, not backend compatibility.

- **Cloudflare Pages / Library:** use the `business-japanese-hub` production
  history to roll back only `dist/`, then smoke both products and the cross-links.
- **Cloudflare Pages / Career Game:** use the
  `business-japanese-career-game` production history to roll back only
  `dist-career-game/`. Do not roll back the shared database merely because the
  Game UI rolled back; its version/CAS contract must fail closed against an
  incompatible authoritative scenario.
- **Repository reconciliation:** production is sourced from `main`. Prefer a
  normal revert PR to the last known-good commit. Cloudflare deployment history
  is an emergency surface only; reconcile `main` immediately afterward so Git
  remains canonical. Preview deployments are not production rollback targets.
  A revert to a commit from before the named deploy scripts existed is also a
  Pages-settings compatibility change: a project whose build command still
  names an absent script will fail before it can produce an artifact. Before
  deploying such a revert, either retain `build:library:deploy` and
  `build:career-game:deploy` as compatibility shims in the revert PR, or move
  each Pages project temporarily to its equivalent product-only inline command:

  ```text
  Library      pnpm workflow:verify-releases && pnpm exec tsc -p tsconfig.app.json && pnpm build:library
  Career Game  pnpm exec tsc -p tsconfig.career-game.json && pnpm build:career-game
  ```

  Change one project, deploy the intended Git SHA, and run its production smoke
  before changing the other. Restore the canonical named command with the same
  one-project-at-a-time deploy-and-smoke sequence once `main` contains the
  script again. Never leave Pages configured to invoke a command absent from the
  deployed revision.
- **Edge Functions:** inspect Supabase Edge Function logs. A function-only
  rollback may redeploy a known-good Git SHA only after confirming compatibility
  with the current forward-only database schema.
- **Database:** inspect migration history, Postgres logs, `cron.job`,
  `payment_events`, `payments`, `orders`, `refunds`, `book_entitlement`,
  `order_email_outbox`, `scheduled_job_health`, and `admin_audit_log`. Never use
  `db reset` on production and never delete financial rows as rollback. Use a
  reviewed forward repair migration or the provider/database backup procedures
  for a genuine data incident.
- **Payments/email:** correlate provider event IDs with local
  Payment/Order/Refund IDs through the finance read model. Treat processing
  errors, unprocessed events, duplicate payments, requested/processing/failed
  refunds, dead/manual email jobs, reconciliation mismatches, and
  verification-pending attempts as actionable operator work. Never log secrets
  or customer email bodies.

Canonical payment details remain in `docs/payments/implementation-contract.md`
and `docs/payments/decision-record.md`.
