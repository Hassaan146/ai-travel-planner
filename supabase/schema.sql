-- =============================================================================
-- AI Travel Planner — Supabase Schema
-- Run order: (1) schema.sql  (2) policies.sql  (3) seed.sql
-- Idempotent: safe to re-run in the Supabase SQL editor at any time.
-- =============================================================================

-- ---------------------------------------------------------------------------
-- Extensions
-- ---------------------------------------------------------------------------
create extension if not exists "uuid-ossp";

-- ---------------------------------------------------------------------------
-- TABLE: users
-- ---------------------------------------------------------------------------
create table if not exists public.users (
  id          uuid        primary key default uuid_generate_v4(),
  email       text        unique not null,
  full_name   text,
  created_at  timestamptz not null default now()
);

-- ---------------------------------------------------------------------------
-- TABLE: travel_requests
-- Every field from TravelRequestCreate (backend/app/models/travel.py) must
-- have a column here.
-- ---------------------------------------------------------------------------
create table if not exists public.travel_requests (
  id                      uuid        primary key default uuid_generate_v4(),
  user_id                 uuid        references public.users(id) on delete set null,
  -- passport / visa
  passport_country        text        not null,
  visa_country            text,
  -- travel window
  start_date              text,
  end_date                text,
  travel_month            text,
  -- party composition
  total_people            integer     not null default 1  check (total_people  between 1 and 30),
  male_count              integer     not null default 1  check (male_count    between 0 and 30),
  female_count            integer     not null default 0  check (female_count  between 0 and 30),
  child_count             integer     not null default 0  check (child_count   between 0 and 30),
  -- budget
  budget_min              integer     not null check (budget_min >= 0),
  budget_max              integer     not null check (budget_max >= budget_min),
  budget_currency         text        not null default 'USD',
  local_currency          text        not null default 'PKR',
  budget_flexibility      text        not null default 'plus_10',
  -- preferences
  preferred_continents    jsonb       not null default '[]'::jsonb,
  interests               jsonb       not null default '[]'::jsonb,
  priority_weights        jsonb       not null default '{}'::jsonb,
  travel_style            text,
  accommodation_preference text,
  food_preference         text,
  accessibility_needs     text,
  special_requirements    text,
  -- optional contact (may be null for anonymous MVP usage)
  email                   text,
  created_at              timestamptz not null default now()
);

-- ---------------------------------------------------------------------------
-- TABLE: destinations  (public catalogue — no RLS restriction on SELECT)
-- ---------------------------------------------------------------------------
create table if not exists public.destinations (
  id                          text        primary key,
  country                     text        not null,
  city_or_region              text        not null,
  continent                   text        not null,
  tags                        jsonb       not null default '[]'::jsonb,
  budget_tier                 text        not null,
  estimated_budget_min        integer     not null,
  estimated_budget_max        integer     not null,
  baseline_safety_score       integer     not null check (baseline_safety_score       between 0 and 100),
  baseline_hospitality_score  integer     not null check (baseline_hospitality_score  between 0 and 100),
  baseline_hotel_score        integer     not null check (baseline_hotel_score         between 0 and 100),
  baseline_scenery_score      integer     not null check (baseline_scenery_score       between 0 and 100),
  baseline_visa_ease_score    integer     not null check (baseline_visa_ease_score     between 0 and 100),
  baseline_flight_score       integer     not null check (baseline_flight_score        between 0 and 100),
  baseline_review_score       integer     not null check (baseline_review_score        between 0 and 100),
  baseline_weather_score      integer     not null check (baseline_weather_score       between 0 and 100),
  baseline_discrimination_score integer   not null check (baseline_discrimination_score between 0 and 100),
  best_months                 jsonb       not null default '[]'::jsonb,
  notes                       text,
  updated_at                  timestamptz not null default now()
);

-- ---------------------------------------------------------------------------
-- TABLE: recommendations
-- package_snapshot stores a lossless RecommendationPackage.model_dump(mode="json")
-- so round-trips never lose additive fields (visa_feasibility, data_origin, etc.).
-- ---------------------------------------------------------------------------
create table if not exists public.recommendations (
  id                   uuid        primary key default uuid_generate_v4(),
  request_id           uuid        not null references public.travel_requests(id) on delete cascade,
  destination_id       text        not null references public.destinations(id),
  package_type         text        not null,
  estimated_budget_min integer     not null,
  estimated_budget_max integer     not null,
  total_score          integer     not null check (total_score between 0 and 100),
  -- typed columns for fast queries / API responses
  score_breakdown      jsonb       not null,
  reasoning            text        not null,
  main_tradeoff        text        not null,
  confidence_level     text        not null,
  -- lossless snapshot of the full RecommendationPackage (model_dump mode="json")
  package_snapshot     jsonb,
  created_at           timestamptz not null default now()
);

-- Add package_snapshot if running against an existing DB that predates this column.
alter table public.recommendations
  add column if not exists package_snapshot jsonb;

-- ---------------------------------------------------------------------------
-- TABLE: recommendation_sources
-- ---------------------------------------------------------------------------
create table if not exists public.recommendation_sources (
  id                uuid        primary key default uuid_generate_v4(),
  recommendation_id uuid        not null references public.recommendations(id) on delete cascade,
  source_url        text        not null,
  source_title      text        not null,
  source_type       text        not null,
  retrieved_at      timestamptz not null default now(),
  summary           text        not null
);

-- ---------------------------------------------------------------------------
-- TABLE: email_notifications  (EmailNotificationRecord)
-- ---------------------------------------------------------------------------
create table if not exists public.email_notifications (
  id                   uuid        primary key default uuid_generate_v4(),
  user_id              uuid        references public.users(id) on delete set null,
  request_id           uuid        references public.travel_requests(id) on delete set null,
  recommendation_id    uuid        references public.recommendations(id) on delete set null,
  email_type           text        not null,   -- EmailType enum values
  recipient_email      text        not null,
  subject              text        not null,
  status               text        not null,   -- "sent" | "failed" | "pending"
  provider_message_id  text,
  error_message        text,
  sent_at              timestamptz,
  created_at           timestamptz not null default now()
);

-- ---------------------------------------------------------------------------
-- TABLE: trip_alerts  (TripAlert / AlertType / AlertSeverity)
-- ---------------------------------------------------------------------------
create table if not exists public.trip_alerts (
  id                uuid        primary key default uuid_generate_v4(),
  user_id           uuid        references public.users(id) on delete set null,
  recommendation_id uuid        references public.recommendations(id) on delete set null,
  alert_type        text        not null,   -- AlertType enum values
  severity          text        not null,   -- AlertSeverity enum values
  title             text        not null,
  message           text        not null,
  status            text        not null default 'open',
  created_at        timestamptz not null default now()
);

-- ---------------------------------------------------------------------------
-- TABLE: audit_logs
-- ---------------------------------------------------------------------------
create table if not exists public.audit_logs (
  id          uuid        primary key default uuid_generate_v4(),
  actor_type  text        not null,
  actor_id    text,
  action      text        not null,
  entity_type text        not null,
  entity_id   text,
  metadata    jsonb       not null default '{}'::jsonb,
  created_at  timestamptz not null default now()
);

-- ---------------------------------------------------------------------------
-- INDEXES
-- ---------------------------------------------------------------------------

-- travel_requests
create index if not exists idx_travel_requests_user_id
  on public.travel_requests(user_id);

-- destinations
create index if not exists idx_destinations_continent
  on public.destinations(continent);
create index if not exists idx_destinations_budget_tier
  on public.destinations(budget_tier);

-- recommendations
create index if not exists idx_recommendations_request_id
  on public.recommendations(request_id);
create index if not exists idx_recommendations_destination_id
  on public.recommendations(destination_id);

-- recommendation_sources
create index if not exists idx_recommendation_sources_recommendation_id
  on public.recommendation_sources(recommendation_id);

-- email_notifications
create index if not exists idx_email_notifications_user_id
  on public.email_notifications(user_id);
create index if not exists idx_email_notifications_request_id
  on public.email_notifications(request_id);
create index if not exists idx_email_notifications_recommendation_id
  on public.email_notifications(recommendation_id);
create index if not exists idx_email_notifications_status
  on public.email_notifications(status);

-- trip_alerts
create index if not exists idx_trip_alerts_user_id
  on public.trip_alerts(user_id);
create index if not exists idx_trip_alerts_recommendation_id
  on public.trip_alerts(recommendation_id);
create index if not exists idx_trip_alerts_status
  on public.trip_alerts(status);

-- audit_logs
create index if not exists idx_audit_logs_entity_type_id
  on public.audit_logs(entity_type, entity_id);
create index if not exists idx_audit_logs_created_at
  on public.audit_logs(created_at desc);

-- ---------------------------------------------------------------------------
-- ROW LEVEL SECURITY  (enable on every user-data table)
-- Actual policies live in policies.sql — run that file after this one.
-- The service-role key used by the FastAPI backend bypasses RLS entirely.
-- ---------------------------------------------------------------------------
alter table public.users                  enable row level security;
alter table public.travel_requests        enable row level security;
alter table public.recommendations        enable row level security;
alter table public.recommendation_sources enable row level security;
alter table public.email_notifications    enable row level security;
alter table public.trip_alerts            enable row level security;
alter table public.audit_logs             enable row level security;
-- destinations is a public catalogue; RLS is not required but can be set in policies.sql
