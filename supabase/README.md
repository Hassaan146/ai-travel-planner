# Supabase SQL — Run Order and Notes

## Run Order

Execute the three files in the Supabase SQL editor **in this exact order**:

| Step | File | Purpose |
|------|------|---------|
| 1 | `schema.sql` | Creates extensions, all tables, adds missing columns, creates indexes, enables RLS |
| 2 | `policies.sql` | Applies Row Level Security policies for anon/authenticated clients |
| 3 | `seed.sql` | Upserts all 6 destination rows |

All three files are **idempotent** — safe to re-run without data loss or errors.

---

## Key Design Notes

### Service-Role Key Bypasses RLS

The FastAPI backend (Railway) uses the Supabase **service-role key** (`SUPABASE_SERVICE_KEY`), which bypasses RLS entirely. RLS policies exist to protect any direct anon or authenticated client calls (e.g. a future browser-side Supabase JS integration or the Supabase Studio table editor with an authenticated session).

### `package_snapshot` Column on `recommendations`

The `recommendations` table includes a `package_snapshot jsonb` column that stores the full serialized `RecommendationPackage.model_dump(mode="json")`. This provides a lossless round-trip for all additive fields (`visa_feasibility`, `data_origin`, `freshness`, `requires_budget_stretch`, `budget_overage_pct`, `ai_generated`, `cost_breakdown_usd`, `cost_breakdown_local`, etc.) without requiring schema migrations for every new field. Typed columns (`score_breakdown`, `reasoning`, `main_tradeoff`, `confidence_level`, `total_score`) remain for query/index efficiency.

### RLS Policy Summary

| Table | Public SELECT | Authenticated SELECT | Write |
|-------|--------------|---------------------|-------|
| `destinations` | Yes (all rows) | Yes | Denied (service role only) |
| `users` | No | Own row only (`auth.uid() = id`) | Own row only |
| `travel_requests` | No | Own rows (`user_id = auth.uid()`) | Own rows only |
| `recommendations` | No | Via parent request ownership | Via parent request ownership |
| `recommendation_sources` | No | Via grandparent request ownership | Via grandparent request ownership |
| `email_notifications` | No | Own rows (`user_id = auth.uid()`) | Own rows only |
| `trip_alerts` | No | Own rows (`user_id = auth.uid()`) | Own rows only |
| `audit_logs` | No | Denied | Denied (service role only) |

### MVP Grade

This schema is MVP-grade. Production hardening checklist:
- Add `check` constraints on `email_type`, `alert_type`, `severity`, and `confidence_level` columns (currently stored as free text matching enum values).
- Add a `deleted_at` soft-delete column if data retention is required.
- Consider partitioning `audit_logs` by month at high volume.
- Rotate service-role key regularly and never expose it to the browser.

---

## Environment Variables Required

```
SUPABASE_URL=https://<project-ref>.supabase.co
SUPABASE_SERVICE_KEY=<service-role-key>   # backend only — never expose to browser
SUPABASE_ANON_KEY=<anon-key>             # frontend (public) — safe to expose
```

---

## SaaS Tables

Five additional tables support the SaaS domain (users, subscriptions, invoices, usage quotas, and B2B business sponsors). These are defined in two new files and must be applied **after** the travel-domain files.

### Run Order (full, including SaaS)

| Step | File | Purpose |
|------|------|---------|
| 1 | `schema.sql` | Travel-domain tables, extensions, RLS |
| 2 | `policies.sql` | Travel-domain RLS policies |
| 3 | `seed.sql` | Destination seed data |
| 4 | `saas_schema.sql` | SaaS tables: `app_users`, `subscriptions`, `invoices`, `usage_records`, `businesses` |
| 5 | `saas_policies.sql` | RLS policies for all five SaaS tables |

All files are **idempotent** — safe to re-run without data loss.

### Table Summary

| Table | Primary Key | Notes |
|-------|-------------|-------|
| `app_users` | `id uuid` | Named `app_users` (not `users`) to avoid colliding with the travel-domain `users` table. `password_hash` column is service-role-only. |
| `subscriptions` | `id uuid` | FK → `app_users.id`. Multiple rows per user (billing history). |
| `invoices` | `id uuid` | FK → `app_users.id`, optional FK → `subscriptions.id`. |
| `usage_records` | `(user_id, day)` composite | `day` stored as `YYYY-MM-DD` text. Incremented via service-role upsert. |
| `businesses` | `id uuid` | FK → `app_users.id` (`owner_user_id`). `ai_assessment` stored as `jsonb`. |

### RLS Policy Summary (SaaS Tables)

All five tables have RLS **enabled**. The service-role key used by the FastAPI backend bypasses RLS. Policies govern direct authenticated-client access only.

| Table | SELECT | INSERT | UPDATE |
|-------|--------|--------|--------|
| `app_users` | Own row (`auth.uid() = id`); `password_hash` excluded | Service role only | Own row only |
| `subscriptions` | Own rows (`user_id = auth.uid()`) | Own rows only | Service role only |
| `invoices` | Own rows (`user_id = auth.uid()`) | Own rows only | Service role only |
| `usage_records` | Own rows (`user_id = auth.uid()`) | Own rows only | Service role only (upsert) |
| `businesses` | Own rows (`owner_user_id = auth.uid()`) | Own rows only | Own rows only (non-review fields) |
