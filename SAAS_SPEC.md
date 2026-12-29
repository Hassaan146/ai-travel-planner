# SaaS Expansion Spec — B2C Plans + B2B Sponsorship + Admin

> Single source of truth for the B2C/B2B expansion. All agents build against THIS.
> Companion to `PROJECT_BLUEPRINT.md` (core product) and `implementation.md` (build log).
> Decisions locked by product owner: **built-in JWT auth + seeded demo accounts**;
> **simulated billing that looks real, with a Stripe-ready seam**.

---

## 1. Roles & plans

**Roles** (`Role` enum): `user` (B2C traveller), `business` (B2B sponsor), `admin` (full access).

**B2C plans** (`Plan` enum): `free`, `pro`.
- `free`: **10 recommendation runs/day**.
- `pro`: **200/day**, monthly fee **$19**.
- Limits/prices in `core/config.py` (`PLAN_LIMITS`, `PLAN_PRICES`) — never hardcode elsewhere.

**B2B (no free tier)**: subscription plans (free/pro) are **B2C only**. Businesses have **no free
option** — a `business` user MUST hold an active **$99/mo sponsorship subscription** (simulated)
before they can submit business details. After paying and submitting, the AI assesses quality;
only top-tier businesses are auto-approved to appear as sponsored hotel/flight suggestions.
Borderline cases go to an admin review queue. Submitting without an active sponsorship subscription
returns HTTP 402.

## 2. Auth (built-in JWT)

- Passwords hashed with `hashlib.pbkdf2_hmac` (salt + 200k iterations) — never plaintext.
- JWT (HS256, PyJWT) signed with `settings.jwt_secret`; `sub`=user id, `role`, `plan`, `exp`.
- `Authorization: Bearer <token>` header.
- FastAPI deps (in `app/core/auth.py`): `get_current_user`, `require_role(*roles)`, `require_admin`,
  `get_optional_user`.
- Works in zero-key mode (in-memory repo) AND with Supabase.

### Seeded demo accounts (created on startup if missing) — password for all: `Demo1234!`
| email | role | plan |
|---|---|---|
| `free@demo.com` | user | free |
| `pro@demo.com` | user | pro |
| `owner@demo.com` | business | pro |
| `admin@demo.com` | admin | pro |

## 3. Data model (Pydantic + Supabase tables)

- **User**: id, email(unique), full_name, password_hash, role, plan, created_at.
- **Subscription**: id, user_id, plan, status(active|canceled), price_usd, provider(`simulated`|`stripe`),
  provider_ref, started_at, current_period_end, created_at.
- **Invoice**: id, user_id, subscription_id, amount_usd, plan, status(`paid`), provider, period_start,
  period_end, created_at. (Makes billing "look real.")
- **UsageRecord**: per (user_id, yyyy-mm-dd) search counter.
- **Business**: id, owner_user_id, name, website, category(`hotel`|`flight`|`tour`|`other`),
  description, contact_email, country, city, created_at,
  sponsorship_status(`draft`|`under_review`|`approved`|`rejected`),
  quality_score(0-100|null), ai_assessment(json|null), reviewed_by, reviewed_at, review_note.
- **SponsoredListing** (derived): an approved Business of category hotel/flight, surfaced with
  recommendations whose destination country matches the business country.

## 4. AI sponsorship assessment (B2B core)

Service `app/services/sponsorship_service.py`:
1. Business submits details (must have an active sponsorship subscription first).
2. Status → `under_review`. AI assessment runs:
   - **Research**: reuse `ResearchGateway` (Tavily) to gather public info about the business
     (name + website + city). Sanitize results (untrusted).
   - **Score**: deterministic signal checks (has website, complete profile, category valid) +
     optional Claude (`LLMClient`) qualitative score of reputation/quality from the sanitized
     research. Produce `quality_score` 0-100 + `ai_assessment` json (signals, summary, confidence).
3. **Decision policy**:
   - `quality_score >= 80` AND research found → auto **`approved`**.
   - `quality_score < 50` → auto **`rejected`**.
   - otherwise (50–79, or low confidence / no research) → stays **`under_review`** for an admin.
4. Runs fully without keys: no Tavily → research empty → low confidence → routed to admin queue
   (graceful). Never crashes.

## 5. Plan enforcement

`POST /api/recommendations/run/{request_id}` now requires auth and consumes daily quota:
- Resolve current user → today's `UsageRecord`. If count >= plan limit → **HTTP 402** with a
  clear "Daily limit reached. Upgrade to Pro." message. Else increment and proceed.
- `GET /api/usage` returns `{plan, limit, used, remaining, resets_at}`.

## 6. Endpoints (new)

```
# Auth
POST   /api/auth/register      {email,password,full_name,role?}        -> {token, user}
POST   /api/auth/login         {email,password}                        -> {token, user}
GET    /api/auth/me                                                     -> user

# Plans / billing (simulated, Stripe-seam)
GET    /api/plans                                                       -> plans + prices + limits
GET    /api/usage                                                       -> usage snapshot
POST   /api/billing/subscribe  {plan}                                   -> {subscription, invoice}
POST   /api/billing/cancel                                              -> subscription(canceled)
GET    /api/billing/subscription                                       -> current subscription
GET    /api/billing/invoices                                           -> invoice list

# B2B business / sponsorship
POST   /api/business           {name,website,category,description,...}  -> business(draft)
GET    /api/business/me                                                 -> my business
POST   /api/business/{id}/submit                                        -> runs AI assessment
GET    /api/sponsored?country=Georgia                                   -> approved sponsored listings

# Admin (require_admin)
GET    /api/admin/stats                                                 -> counts + revenue
GET    /api/admin/users                                                 -> users list
GET    /api/admin/businesses?status=under_review                        -> review queue
POST   /api/admin/businesses/{id}/review  {decision,note}              -> approve|reject
```

## 7. Frontend

- **Auth context** (`lib/auth.tsx`): stores JWT (localStorage), exposes `user`, `login`, `register`,
  `logout`, `authedFetch`. Provided in root layout. `lib/api.ts` uses the token.
- **Pages**:
  - `/login`, `/register`
  - `/account` — profile (name/email/role), current plan, usage meter, billing history (invoices),
    cancel button.
  - `/plans` — Free vs Pro cards, "Upgrade" (simulated checkout that looks real → activates).
  - `/business` — business onboarding form + status (draft/under_review/approved/rejected) +
    "Subscribe to sponsor ($99/mo)" + submit-for-review.
  - `/admin` — stats dashboard (user/business/revenue counts), users table, **sponsorship review
    queue** with approve/reject (the manual fallback for borderline AI cases).
- Plan badge + usage shown in `PremiumNav`. Running a recommendation requires login (demo accounts
  make this smooth). Sponsored listings shown on the results/package pages when present.

## 8. Stripe-ready seam (billing looks real, swappable later)

- `BillingGateway` interface in `domain/interfaces.py`; `SimulatedBillingGateway` implementation now.
- Subscriptions/invoices carry `provider` + `provider_ref`. UI shows realistic checkout, plan
  status, renewal date, and invoice history. Swapping in `StripeBillingGateway` later requires no
  schema or UI change.

## 9. Non-negotiables (carry over)

GRASP + GoF (Repository/Adapter/Strategy/Factory/Facade), runs with zero external keys, no secrets
in code, generic errors, sanitized untrusted input, RLS on new tables, tests stay green.
