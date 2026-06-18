# AI Travel Planner — Backend Implementation Log

> Living document. Updated continuously during the backend build. Source of truth for
> "what is done, what is in progress, what is next, and why." Companion to
> `PROJECT_BLUEPRINT.md` (the product/engineering bible).

**Last updated:** 2026-06-17
**Owner:** AI Project Manager (Claude) + agent team (Sonnet / Haiku)
**Scope:** Backend only. Frontend is treated as a fixed consumer — its API contract
(`frontend/lib/api.ts`) must not break.

---

## 1. Operating principles (non-negotiable)

Derived directly from `PROJECT_BLUEPRINT.md` and the two source documents
(`Security_Rules_AI_Apps_Taha_Jaffri.docx`, `Enterprise_AI_Product_Blueprint.docx`).

- **No secrets in code.** All config via env. `env/` folder + `.env.example` with
  placeholder names only. Nothing real committed.
- **Runs with zero keys.** In-memory persistence + deterministic synthesis are the
  fallback. Adding Supabase / Anthropic / Tavily / Resend keys progressively upgrades it.
- **Honest confidence.** Every recommendation carries source count, freshness, data
  origin (seed | live | mixed) and a confidence level. No fake certainty.
- **AI output is untrusted.** Tavily content is sanitized for prompt injection; LLM
  output is validated against Pydantic before it touches the DB or the client.
- **No stack traces to clients.** Generic messages out, full structured context logged
  with a request id.
- **GRASP + GoF applied deliberately**, documented in §4.

---

## 2. Design patterns map (GRASP + Gang of Four)

| Concern | Pattern | Where |
|---|---|---|
| Swap in-memory ↔ Supabase storage | **Repository** + **Abstract Factory** (GoF), **Protected Variations** (GRASP) | `app/domain/interfaces.py`, `app/repositories/` |
| Choose persistence/LLM/research/email backend at runtime | **Factory** | `app/repositories/factory.py`, `app/services/*` |
| Weighted scoring variants | **Strategy** | `app/services/scoring/` |
| Email body per notification type | **Strategy** + **Factory** | `app/services/email_templates.py` |
| Wrap Tavily / Resend / Anthropic / Supabase SDKs | **Adapter** | `app/services/*`, `app/repositories/supabase_repository.py` |
| One entry point orchestrating graph + persistence | **Facade** | `app/services/recommendation_service.py` |
| Uniform LangGraph node lifecycle | **Template Method** | `app/agents/nodes.py` |
| HTTP entry points hold no business logic | **Controller** (GRASP) | `app/routers/*` |
| Services own behavior, models own data | **Information Expert / Pure Fabrication** (GRASP) | `app/services/*` |

---

## 3. LangGraph node pipeline (blueprint §9)

GCF compact state flows between nodes (blueprint §10). Each node is small, typed, and
single-responsibility.

1. **Intake Normalizer** — validate + normalize the profile, derive priority weights.
2. **Destination Filter** — continent / budget / interest filtering over seed data.
3. **Visa Feasibility** — passport-aware visa scoring (easy/medium/hard/uncertain).
4. **Research Enrichment** — Tavily enrichment of top candidates, with injection-stripping.
5. **Scoring** — deterministic weighted scoring (Strategy).
6. **Tradeoff** — detect close options, generate compromise questions.
7. **Final Recommendation** — assemble frontend-ready packages; AI qualitative synthesis
   (graceful fallback to deterministic copy).

---

## 4. Status board

Legend: ☐ todo · ◐ in progress · ☑ done

### Foundation  ☑ (main agent)
- ☑ Extended `core/config.py` (Anthropic, rate limits, env detection, derived helpers)
- ☑ `core/logging.py` — structured logging + request id
- ☑ `core/errors.py` — error hierarchy + exception handlers
- ☑ `core/security.py` — security headers + prompt-injection sanitizer
- ☑ `core/rate_limit.py` — slowapi limiter (+ no-op fallback)
- ☑ `domain/interfaces.py` — Repository / LLM / Research / Email ABCs
- ☑ models: `travel.py` (additive fields + RefineRequest), `email.py`, `alerts.py`

### Persistence
- ☑ `repositories/memory_repository.py` (main)
- ◐ `repositories/supabase_repository.py`  *(agent: Sonnet — running)*
- ☑ `repositories/factory.py` (main)

### AI / orchestration
- ☑ `agents/state.py` — typed GraphState (main)
- ◐ `agents/nodes.py` — 7 nodes (Template Method)  *(agent: Sonnet — running)*
- ◐ `agents/recommendation_graph.py` — real LangGraph StateGraph  *(agent: Sonnet — running)*
- ☑ `services/ai_service.py` — Claude synthesis + degradation (main)
- ☑ `services/scoring/` — Strategy scoring engine (main)
- ☑ `services/visa_service.py` + `data/visa_rules.json` (main)
- ☑ `services/pricing.py` (main)

### Services / routers  ☑ (main agent — the "put it together" layer)
- ☑ `services/recommendation_service.py` — Facade (create/run/get/refine)
- ☑ `services/alert_service.py` — trip alerts
- ☑ `services/email_service.py` (gateway + dispatch) + `email_templates.py`
- ☑ `services/research_service.py` (Adapter + injection-strip)
- ☑ `routers/`: health(+ready), travel_requests, recommendations(+refine), email(+send), trip_alerts
- ☑ `dependencies.py`, `main.py` wiring (middleware, handlers, lifespan, rate limit, CORS)

### Data / SQL / tests
- ☑ Supabase `schema.sql` + `policies.sql` (RLS) + `seed.sql` (6 destinations) + README  *(agent: Sonnet ✔)*
  - `package_snapshot jsonb` added to `recommendations` for lossless round-trips.
- ☑ `env/` folder + `.env.example` refresh + README/DEPLOYMENT  *(agent: Haiku ✔)*
- ☑ `tests/test_api.py` (e2e through TestClient) (main)
- ☑ `tests/test_graph.py` *(agent: Sonnet ✔)*, `tests/test_supabase_repository.py` *(agent: Sonnet ✔, 23 tests)*

## 7. Verification — all green

- **44/44 pytest** pass offline (no external keys): graph, API e2e, Supabase repo (fake client).
- **Live server smoke test** (uvicorn): create → run (4 packages, data_origin=seed) → refine →
  email (mocked) → trip-alert (created + mocked email) → 404 path. Security headers present
  (`X-Frame-Options: DENY`, `X-Content-Type-Options: nosniff`, `X-Request-ID`).
- **No secrets** committed; `.venv/` gitignored.

### Integration fixes the main agent applied during assembly
- `GraphState._repo` channel added so LangGraph preserves the injected repository between
  nodes (root cause of an initial "0 packages" result).
- `RequestContextMiddleware`: `MutableHeaders` has no `.pop()` → guarded `del`.
- 422 handler: wrap Pydantic `exc.errors()` in `jsonable_encoder` (errors embed exceptions).
- `datetime.utcnow()` → timezone-aware `datetime.now(UTC)` in alert/email models.
- Dependency pins relaxed to compatible ranges (langgraph 1.x, fastapi 0.137, supabase 2.31).

## 8. How to run

```powershell
cd "F:\AI Hackthon 26\ai-travel-planner\backend"
.\.venv\Scripts\Activate.ps1            # venv already created + installed
copy ..\env\backend.env.example .env    # optional — app runs with zero keys
python -m pytest -q                      # 44 passing
uvicorn app.main:app --reload            # http://localhost:8000/api/health
```

Supabase: run `supabase/schema.sql` → `policies.sql` → `seed.sql` in the SQL editor.

---

## 5. Decisions & rationale

- **Claude Haiku 4.5** for synthesis: cheap, fast, good enough for short qualitative
  copy; configurable via `AI_MODEL`. Fully optional.
- **Repository over direct Supabase calls in routers**: keeps the app runnable with no
  DB and satisfies Protected Variations.
- **Additive model changes only**: new fields are optional with defaults so the existing
  Next.js frontend keeps working unchanged.

---

## 8b. Frontend wiring (post-backend)

Existing Next.js flow (intake → `createTravelRequest` → `runRecommendations` → `/results`)
already matched the backend response contract — all card/detail fields render unchanged.
Added the two missing capabilities the backend now exposes:

- `lib/api.ts`: `refineRecommendations(recommendationId, answers, priorityAdjustments)` and
  `checkTripAlerts(recommendationId, alertType, {severity, notifyEmail})`.
- `components/RefinePanel.tsx` (client): accept/decline compromise questions → POST
  `/refine` → `router.refresh()` re-fetches the server component and re-ranks cards in place.
  Replaced the static "Compromise questions" block on the results page.
- `components/TripAlertPanel.tsx` (client): pick disruption type + optional email → POST
  `/trip-alerts/check`; added to the package-detail aside.
- Surfaced honest-confidence fields the backend added: per-card chips for
  `visa_feasibility`, `data_origin`, `requires_budget_stretch`/`budget_overage_pct`,
  `ai_generated`; detail page shows `visa_notes` and `freshness`.

## 8c. SaaS expansion (B2C plans + B2B sponsorship + admin)

Spec: `SAAS_SPEC.md`. Built foundation-first (main agent) then 5 parallel agents.

- **Foundation (main agent)**: built-in JWT auth (`core/auth.py`, `core/passwords.py`),
  `AccountRepository` (Interface Segregation — separate from `TravelRepository`) + in-memory
  impl + factory + **demo seed** (free/pro/owner/pending/admin), models (`accounts.py`,
  `business.py`), `BillingGateway` + `SimulatedBillingGateway` (Stripe seam), router wiring,
  frontend auth context (`lib/auth.tsx`, `lib/authClient.ts`) + provider.
- **Agents (Sonnet ×5)**: SaaS-core (plans/usage/billing + 402 enforcement), B2B
  (sponsorship AI assessment + admin), frontend auth/account/plans, frontend admin/business,
  Supabase account repo + `saas_schema.sql`/`saas_policies.sql`.
- **Verified integrated**: 162 backend tests pass; frontend `tsc` + build clean (14 routes);
  live smoke test — auth, public plans, free-plan **402 at 10/day**, simulated upgrade
  (plan→pro, $19 invoice, provider=simulated), B2B sponsored listing, admin stats + **live
  approval** of the under-review business, 403 on unauthorized admin access.
- Fix during integration: raised `rate_limit_ai` 10→30/min so the daily plan limit (402)
  surfaces before the per-minute rate limit (429). B2B agent fixed a missing `Role` import.
- **Demo accounts** (password `Demo1234!`): free@/pro@/owner@/pending@/admin@demo.com.

## 9. Changelog

- 2026-06-17 — Repo explored end to end. Gaps identified. Architecture set. Build started.
- 2026-06-17 — Foundation (config/logging/errors/security/rate-limit/interfaces/models) +
  in-memory repo + factory + AI/scoring/visa/pricing/research/email services + Facade +
  alert service + routers + main wiring written by main agent.
- 2026-06-17 — Agent team delivered: LangGraph nodes+graph (Sonnet), Supabase repo (Sonnet,
  23 tests), Supabase SQL+RLS+seed (Sonnet), env folder + docs (Haiku).
- 2026-06-17 — Main agent integrated all slices, fixed 4 integration issues, ran 44 tests +
  live smoke test. **Backend complete.**
- 2026-06-17 — Completeness audit (Sonnet) → all-minor gaps; remediation agent added
  `DestinationCandidate` model, `EmailNotificationRequest` alias, tightened CORS headers,
  fixed deprecated datetime in a test.
