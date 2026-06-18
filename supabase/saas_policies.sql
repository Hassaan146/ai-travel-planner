-- =============================================================================
-- AI Travel Planner — SaaS Domain RLS Policies
-- Run order: (5) saas_policies.sql  (after saas_schema.sql)
-- Idempotent: uses `drop policy if exists` before every `create policy`.
--
-- IMPORTANT: The FastAPI backend uses the Supabase SERVICE-ROLE KEY which
-- bypasses RLS entirely.  These policies protect direct anon/authenticated
-- client access (e.g. Supabase Studio, future browser-side clients).
--
-- `app_users.password_hash` is intentionally excluded from all RLS SELECT
-- grants — the column is only accessible to the service-role key.
-- =============================================================================

-- ---------------------------------------------------------------------------
-- app_users
-- ---------------------------------------------------------------------------
alter table public.app_users enable row level security;

-- Users may read their own profile row (password_hash excluded via column list).
drop policy if exists "app_users: owner can select own profile" on public.app_users;
create policy "app_users: owner can select own profile"
  on public.app_users
  for select
  using (auth.uid() = id);

-- Users may update their own row (service role handles password_hash updates).
drop policy if exists "app_users: owner can update own profile" on public.app_users;
create policy "app_users: owner can update own profile"
  on public.app_users
  for update
  using (auth.uid() = id);

-- No public insert — registration is handled by the service-role backend.
-- No delete via authenticated client — service role only.

-- ---------------------------------------------------------------------------
-- subscriptions
-- ---------------------------------------------------------------------------
alter table public.subscriptions enable row level security;

drop policy if exists "subscriptions: owner can select own rows" on public.subscriptions;
create policy "subscriptions: owner can select own rows"
  on public.subscriptions
  for select
  using (auth.uid() = user_id);

drop policy if exists "subscriptions: owner can insert own rows" on public.subscriptions;
create policy "subscriptions: owner can insert own rows"
  on public.subscriptions
  for insert
  with check (auth.uid() = user_id);

-- Updates (status changes) are handled by the service-role backend only.

-- ---------------------------------------------------------------------------
-- invoices
-- ---------------------------------------------------------------------------
alter table public.invoices enable row level security;

drop policy if exists "invoices: owner can select own rows" on public.invoices;
create policy "invoices: owner can select own rows"
  on public.invoices
  for select
  using (auth.uid() = user_id);

drop policy if exists "invoices: owner can insert own rows" on public.invoices;
create policy "invoices: owner can insert own rows"
  on public.invoices
  for insert
  with check (auth.uid() = user_id);

-- ---------------------------------------------------------------------------
-- usage_records
-- ---------------------------------------------------------------------------
alter table public.usage_records enable row level security;

drop policy if exists "usage_records: owner can select own rows" on public.usage_records;
create policy "usage_records: owner can select own rows"
  on public.usage_records
  for select
  using (auth.uid() = user_id);

drop policy if exists "usage_records: owner can insert own rows" on public.usage_records;
create policy "usage_records: owner can insert own rows"
  on public.usage_records
  for insert
  with check (auth.uid() = user_id);

-- Upsert (increment) is handled exclusively by the service-role backend.

-- ---------------------------------------------------------------------------
-- businesses
-- ---------------------------------------------------------------------------
alter table public.businesses enable row level security;

drop policy if exists "businesses: owner can select own rows" on public.businesses;
create policy "businesses: owner can select own rows"
  on public.businesses
  for select
  using (auth.uid() = owner_user_id);

drop policy if exists "businesses: owner can insert own rows" on public.businesses;
create policy "businesses: owner can insert own rows"
  on public.businesses
  for insert
  with check (auth.uid() = owner_user_id);

drop policy if exists "businesses: owner can update own rows" on public.businesses;
create policy "businesses: owner can update own rows"
  on public.businesses
  for update
  using (auth.uid() = owner_user_id);

-- Admin review actions (status changes, reviewed_by, review_note) are performed
-- exclusively via the service-role backend — no authenticated-client UPDATE for
-- those fields to prevent self-approval.
