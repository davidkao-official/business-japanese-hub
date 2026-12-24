-- Accounts that asked to be told once when Plus applications open.
-- The address stays in auth.users; this table only records the request.
create table public.plus_launch_notice (
  user_id uuid primary key references auth.users (id) on delete cascade,
  requested_at timestamptz not null default now()
);

comment on table public.plus_launch_notice is
  'One-time Plus opening notice requests. Not marketing consent, membership, or purchase evidence. Delete rows once the notice is sent.';

alter table public.plus_launch_notice enable row level security;
revoke all on public.plus_launch_notice from public, anon, authenticated, service_role;
grant select, insert, delete on public.plus_launch_notice to service_role;
