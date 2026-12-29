-- =============================================================================
-- AI Travel Planner — SaaS Domain Schema
-- Run order: (4) saas_schema.sql  (5) saas_policies.sql
-- Idempotent: safe to re-run in the Supabase SQL editor at any time.
--
-- NOTE: This file uses `app_users` (not `users`) to avoid colliding with the
-- existing travel-domain `users` table defined in schema.sql.
-- The service-role key used by the FastAPI backend bypasses RLS entirely.
-- =============================================================================

-- Ensure uuid extension is available (already enabled by schema.sql, but safe to repeat).
create extension if not exists "uuid-ossp";

-- ---------------------------------------------------------------------------
-- TABLE: app_users
-- Stores registered accounts for the SaaS domain.
-- password_hash is stored here and is only accessible via the service-role key.
-- ---------------------------------------------------------------------------
create table if not exists public.app_users (
  id            uuid        primary key default uuid_generate_v4(),
  email         text        unique not null,
  full_name     text        not null,
  password_hash text        not null,
  role          text        not null default 'user'
                            check (role in ('user', 'business', 'admin')),
  plan          text        not null default 'free'
                            check (plan in ('free', 'pro')),
  created_at    timestamptz not null default now()
);

-- Add columns idempotently (for existing deployments that may have partial schema).
do $$ begin
  if not exists (
    select 1 from information_schema.columns
    where table_schema = 'public' and table_name = 'app_users' and column_name = 'full_name'
  ) then
    alter table public.app_users add column full_name text not null default '';
  end if;
end $$;

do $$ begin
  if not exists (
    select 1 from information_schema.columns
    where table_schema = 'public' and table_name = 'app_users' and column_name = 'password_hash'
  ) then
    alter table public.app_users add column password_hash text not null default '';
  end if;
end $$;

create index if not exists app_users_email_idx on public.app_users (lower(email));

-- ---------------------------------------------------------------------------
-- TABLE: subscriptions
-- One row per billing period per user. Many rows per user (history).
-- ---------------------------------------------------------------------------
create table if not exists public.subscriptions (
  id                  uuid        primary key default uuid_generate_v4(),
  user_id             uuid        not null references public.app_users(id) on delete cascade,
  plan                text        not null check (plan in ('free', 'pro')),
  status              text        not null default 'active'
                                  check (status in ('active', 'canceled')),
  price_usd           integer     not null,
  provider            text        not null default 'simulated',
  provider_ref        text,
  started_at          timestamptz not null default now(),
  current_period_end  timestamptz not null,
  created_at          timestamptz not null default now()
);

create index if not exists subscriptions_user_id_idx    on public.subscriptions (user_id);
create index if not exists subscriptions_user_status_idx on public.subscriptions (user_id, status);

-- ---------------------------------------------------------------------------
-- TABLE: invoices
-- One row per billing event.
-- ---------------------------------------------------------------------------
create table if not exists public.invoices (
  id              uuid        primary key default uuid_generate_v4(),
  user_id         uuid        not null references public.app_users(id) on delete cascade,
  subscription_id uuid        references public.subscriptions(id) on delete set null,
  amount_usd      integer     not null,
  plan            text        not null check (plan in ('free', 'pro')),
  status          text        not null default 'paid',
  provider        text        not null default 'simulated',
  period_start    timestamptz not null default now(),
  period_end      timestamptz not null,
  created_at      timestamptz not null default now()
);

create index if not exists invoices_user_id_idx on public.invoices (user_id);

-- ---------------------------------------------------------------------------
-- TABLE: usage_records
-- Daily quota tracking. Composite PK (user_id, day) ensures at-most-one row.
-- `day` is stored as text in YYYY-MM-DD format (timezone-local date from caller).
-- ---------------------------------------------------------------------------
create table if not exists public.usage_records (
  user_id  uuid    not null references public.app_users(id) on delete cascade,
  day      text    not null,
  count    integer not null default 0,
  primary key (user_id, day)
);

create index if not exists usage_records_user_id_idx on public.usage_records (user_id);

-- ---------------------------------------------------------------------------
-- TABLE: businesses
-- B2B sponsor profiles submitted by business-role users.
-- ai_assessment is stored as jsonb for arbitrary AI-generated metadata.
-- ---------------------------------------------------------------------------
create table if not exists public.businesses (
  id                  uuid        primary key default uuid_generate_v4(),
  owner_user_id       uuid        not null references public.app_users(id) on delete cascade,
  name                text        not null,
  website             text,
  category            text        not null default 'hotel'
                                  check (category in ('hotel', 'flight', 'tour', 'other')),
  description         text        not null,
  contact_email       text        not null,
  country             text        not null,
  city                text,
  sponsorship_status  text        not null default 'draft'
                                  check (sponsorship_status in ('draft', 'under_review', 'approved', 'rejected')),
  quality_score       integer,
  ai_assessment       jsonb,
  reviewed_by         uuid        references public.app_users(id) on delete set null,
  reviewed_at         timestamptz,
  review_note         text,
  created_at          timestamptz not null default now()
);

create index if not exists businesses_owner_user_id_idx      on public.businesses (owner_user_id);
create index if not exists businesses_sponsorship_status_idx on public.businesses (sponsorship_status);
create index if not exists businesses_country_idx            on public.businesses (lower(country));
create index if not exists businesses_category_idx           on public.businesses (category);
