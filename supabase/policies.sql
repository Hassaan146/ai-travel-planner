-- =============================================================================
-- AI Travel Planner — Row Level Security Policies
-- Run order: (2) after schema.sql, before seed.sql
--
-- IMPORTANT: The FastAPI backend uses the Supabase SERVICE-ROLE key, which
-- bypasses RLS entirely. These policies protect any direct anon / authenticated
-- client access (e.g. a future frontend calling Supabase JS directly).
--
-- Pattern used for idempotency: DROP POLICY IF EXISTS before CREATE POLICY.
-- =============================================================================


-- ---------------------------------------------------------------------------
-- destinations  — public read-only catalogue; anyone may SELECT
-- ---------------------------------------------------------------------------
drop policy if exists "destinations_public_select" on public.destinations;
create policy "destinations_public_select"
  on public.destinations
  for select
  using (true);

-- Prevent direct inserts/updates/deletes from non-service clients.
drop policy if exists "destinations_deny_write" on public.destinations;
create policy "destinations_deny_write"
  on public.destinations
  for all
  using (false)
  with check (false);

-- Enable RLS on destinations so the policies above actually apply.
alter table public.destinations enable row level security;


-- ---------------------------------------------------------------------------
-- users  — each authenticated user may read/update their own row only
-- ---------------------------------------------------------------------------
drop policy if exists "users_select_own" on public.users;
create policy "users_select_own"
  on public.users
  for select
  using (auth.uid() = id);

drop policy if exists "users_insert_own" on public.users;
create policy "users_insert_own"
  on public.users
  for insert
  with check (auth.uid() = id);

drop policy if exists "users_update_own" on public.users;
create policy "users_update_own"
  on public.users
  for update
  using (auth.uid() = id)
  with check (auth.uid() = id);


-- ---------------------------------------------------------------------------
-- travel_requests  — owner-scoped (user_id = auth.uid())
-- ---------------------------------------------------------------------------
drop policy if exists "travel_requests_select_own" on public.travel_requests;
create policy "travel_requests_select_own"
  on public.travel_requests
  for select
  using (auth.uid() = user_id);

drop policy if exists "travel_requests_insert_own" on public.travel_requests;
create policy "travel_requests_insert_own"
  on public.travel_requests
  for insert
  with check (auth.uid() = user_id);

drop policy if exists "travel_requests_update_own" on public.travel_requests;
create policy "travel_requests_update_own"
  on public.travel_requests
  for update
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);


-- ---------------------------------------------------------------------------
-- recommendations  — owner-scoped via the parent travel_request
-- ---------------------------------------------------------------------------
drop policy if exists "recommendations_select_own" on public.recommendations;
create policy "recommendations_select_own"
  on public.recommendations
  for select
  using (
    exists (
      select 1
      from public.travel_requests tr
      where tr.id = recommendations.request_id
        and tr.user_id = auth.uid()
    )
  );

drop policy if exists "recommendations_insert_own" on public.recommendations;
create policy "recommendations_insert_own"
  on public.recommendations
  for insert
  with check (
    exists (
      select 1
      from public.travel_requests tr
      where tr.id = recommendations.request_id
        and tr.user_id = auth.uid()
    )
  );


-- ---------------------------------------------------------------------------
-- recommendation_sources  — owner-scoped via the parent recommendation
-- ---------------------------------------------------------------------------
drop policy if exists "recommendation_sources_select_own" on public.recommendation_sources;
create policy "recommendation_sources_select_own"
  on public.recommendation_sources
  for select
  using (
    exists (
      select 1
      from public.recommendations r
      join public.travel_requests tr on tr.id = r.request_id
      where r.id = recommendation_sources.recommendation_id
        and tr.user_id = auth.uid()
    )
  );

drop policy if exists "recommendation_sources_insert_own" on public.recommendation_sources;
create policy "recommendation_sources_insert_own"
  on public.recommendation_sources
  for insert
  with check (
    exists (
      select 1
      from public.recommendations r
      join public.travel_requests tr on tr.id = r.request_id
      where r.id = recommendation_sources.recommendation_id
        and tr.user_id = auth.uid()
    )
  );


-- ---------------------------------------------------------------------------
-- email_notifications  — owner-scoped (user_id = auth.uid())
-- ---------------------------------------------------------------------------
drop policy if exists "email_notifications_select_own" on public.email_notifications;
create policy "email_notifications_select_own"
  on public.email_notifications
  for select
  using (auth.uid() = user_id);

drop policy if exists "email_notifications_insert_own" on public.email_notifications;
create policy "email_notifications_insert_own"
  on public.email_notifications
  for insert
  with check (auth.uid() = user_id);


-- ---------------------------------------------------------------------------
-- trip_alerts  — owner-scoped (user_id = auth.uid())
-- ---------------------------------------------------------------------------
drop policy if exists "trip_alerts_select_own" on public.trip_alerts;
create policy "trip_alerts_select_own"
  on public.trip_alerts
  for select
  using (auth.uid() = user_id);

drop policy if exists "trip_alerts_insert_own" on public.trip_alerts;
create policy "trip_alerts_insert_own"
  on public.trip_alerts
  for insert
  with check (auth.uid() = user_id);


-- ---------------------------------------------------------------------------
-- audit_logs  — deny all direct client access; service role writes only
-- ---------------------------------------------------------------------------
drop policy if exists "audit_logs_deny_all" on public.audit_logs;
create policy "audit_logs_deny_all"
  on public.audit_logs
  for all
  using (false)
  with check (false);
