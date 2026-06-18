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
