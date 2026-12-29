<a href="https://ai-travel-planner-crig.vercel.app"><img src="https://raw.githubusercontent.com/Hassaan146/Hassaan146/main/assets/work-skyelite.svg" width="100%" alt="SkyElite rules out trips you can't take, then ranks the ones you can" /></a>

**[Open the live app](https://ai-travel-planner-crig.vercel.app)**

# AI Travel Planner

[![GitHub stars](https://img.shields.io/github/stars/Hassaan146/ai-travel-planner?style=flat)](https://github.com/Hassaan146/ai-travel-planner/stargazers)
[![FastAPI](https://img.shields.io/badge/FastAPI-LangGraph-009688.svg)](backend/)
[![Next.js 15](https://img.shields.io/badge/Next.js-15-black.svg)](frontend/)

A passport-aware, budget-aware **AI travel recommendation MVP**. Instead of a generic travel
blog, it behaves like a decision assistant: it takes your constraints (passport, budget,
continents, interests, priorities), filters impossible options, scores destinations across
safety / budget / visa / hotels / scenery and more, and returns ranked **packages** with score
bars, tradeoffs, sources, and honest confidence levels.

> Full product & engineering spec: [`PROJECT_BLUEPRINT.md`](PROJECT_BLUEPRINT.md).
> Living build log: [`implementation.md`](implementation.md).

---

## Highlights

- **LangGraph orchestration** — a real 7-node `StateGraph` (intake → filter → visa → research →
  scoring → tradeoff → final) with compact GCF state passed between nodes.
- **Runs with zero API keys.** In-memory persistence, mock email, and deterministic synthesis are
  the default. Adding keys progressively upgrades the app (see [Configuration](#configuration)).
- **Honest confidence.** Every recommendation carries `confidence_level`, `source_count`,
  `data_origin` (seed/live/mixed), `freshness`, and `visa_feasibility`.
- **Security-first** (per the included security checklist): CORS allow-list, security headers,
  rate limiting, prompt-injection sanitizing of web content, generic error responses, RLS policies.
- **GRASP + GoF patterns**: Repository, Abstract Factory, Adapter, Strategy, Facade, Template
  Method, Null Object — see [`implementation.md`](implementation.md) §2 for the full map.

## Tech stack

| Layer | Technology |
|---|---|
| Frontend | Next.js 15 (App Router), TypeScript, Tailwind CSS, Three.js |
| Backend | FastAPI, Pydantic v2, LangGraph |
| AI synthesis | Claude (Haiku 4.5) via Anthropic API — optional, graceful fallback |
| Research | Tavily web search — optional |
| Database / Auth | Supabase (Postgres + RLS) — optional, in-memory fallback |
| Email | Resend — optional, mock fallback |
| Deployment | Vercel (frontend) · Railway (backend) · Supabase (DB) |

## Project structure

```
ai-travel-planner/
├── backend/                 # FastAPI + LangGraph API
│   ├── app/
│   │   ├── agents/          # LangGraph state, nodes, compiled graph, GCF
│   │   ├── core/            # config, logging, errors, security, rate limiting
│   │   ├── domain/          # interfaces (Repository / LLM / Research / Email)
│   │   ├── models/          # Pydantic models (travel, email, alerts)
│   │   ├── repositories/    # in-memory + Supabase repos, factory
│   │   ├── routers/         # HTTP controllers
│   │   ├── services/        # AI, research, email, visa, pricing, scoring, facade
│   │   └── data/            # seed destinations + visa rules
│   ├── tests/               # pytest suite (offline, no keys needed)
│   ├── railway.toml         # Railway deploy config
│   └── requirements.txt
├── frontend/                # Next.js app
│   ├── app/                 # routes: intake, results, package detail, dashboard
│   ├── components/          # ScoreBar, RefinePanel, TripAlertPanel, 3D scenes
│   ├── lib/                 # API client
│   └── vercel.json          # Vercel deploy config
├── supabase/                # schema.sql, policies.sql (RLS), seed.sql, README
├── env/                     # documented env templates (no secrets)
├── PROJECT_BLUEPRINT.md     # full product/engineering spec
├── implementation.md        # living build log
└── DEPLOYMENT.md            # deployment runbook
```

## Quickstart (local)

Prerequisites: **Python 3.12** and **Node.js 18+**.

### 1. Backend

```powershell
cd backend
py -m venv .venv
.\.venv\Scripts\Activate.ps1
pip install -r requirements.txt
copy ..\env\backend.env.example .env   # optional — runs with zero keys
uvicorn app.main:app --reload
```

Backend runs at `http://localhost:8000`. Check it:

```text
GET http://localhost:8000/api/health   ->  {"status":"ok",...}
GET http://localhost:8000/api/ready    ->  shows which integrations are active
```

### 2. Frontend

```powershell
cd frontend
npm install
copy ..\env\frontend.env.example .env.local   # sets NEXT_PUBLIC_API_BASE_URL
npm run dev
```

Open `http://localhost:3000`.

## Configuration

The app boots with **no environment variables**. Each key unlocks a capability:

| Variable | Enables | Without it |
|---|---|---|
| `SUPABASE_URL` + `SUPABASE_SERVICE_ROLE_KEY` | Postgres persistence | in-memory store |
| `ANTHROPIC_API_KEY` | Claude qualitative synthesis | deterministic copy |
| `TAVILY_API_KEY` | live web research enrichment | seed data only |
| `RESEND_API_KEY` + `EMAIL_FROM` | real email delivery | mock (logged) |
| `FRONTEND_ORIGIN` / `EXTRA_ALLOWED_ORIGINS` | production CORS allow-list | localhost |

Full reference: [`env/README.md`](env/README.md). Never commit real `.env` files (gitignored).

## Supabase setup

In the Supabase SQL editor, run in order (all idempotent):

1. `supabase/schema.sql` — tables, columns, indexes
2. `supabase/policies.sql` — Row Level Security
3. `supabase/seed.sql` — 6 destinations

The backend uses the service-role key, which bypasses RLS; the policies protect any direct
anon/authenticated client access. Details in [`supabase/README.md`](supabase/README.md).

## API endpoints

| Method | Path | Purpose |
|---|---|---|
| GET | `/api/health` | Liveness |
| GET | `/api/ready` | Readiness + active integrations |
| POST | `/api/travel-requests` | Create a travel request |
| GET | `/api/travel-requests/{id}` | Fetch a request |
| POST | `/api/recommendations/run/{request_id}` | Run the LangGraph pipeline |
| GET | `/api/recommendations/{request_id}` | Fetch recommendations |
| POST | `/api/recommendations/{recommendation_id}/refine` | Re-rank from tradeoff answers |
| POST | `/api/email/send-confirmation` | Send a confirmation email |
| POST | `/api/trip-alerts/check` | Create a disruption alert (+ optional email) |

Interactive docs at `http://localhost:8000/docs` when the backend is running.

## Testing

```powershell
cd backend
.\.venv\Scripts\python.exe -m pytest -q     # 45 tests, fully offline
```

The suite runs with no external keys — every dependency degrades to its mock/null/in-memory form.

## Deployment

See [`DEPLOYMENT.md`](DEPLOYMENT.md) for the full runbook. In short:

- **Backend → Railway**: service Root Directory = `backend` (config auto-detected from
  `railway.toml`); add env vars; healthcheck at `/api/health`.
- **Frontend → Vercel**: Root Directory = `frontend`; set `NEXT_PUBLIC_API_BASE_URL` to the
  Railway URL.
- **Database → Supabase**: run the three SQL files; then point the backend at it via env vars.
- After both are live, set Railway's `FRONTEND_ORIGIN` to the Vercel URL and redeploy.

## Security & non-goals

Security follows the included checklist (`source-materials/`): no secrets in code, server-side
keys only, input validation via Pydantic, parameterized DB access, rate limiting, security
headers, sanitized AI/research input, and generic error responses.

Out of scope for the MVP (see blueprint §21): real booking/payment, full visa database, airline/
hotel integrations, mobile app, multi-language, enterprise analytics.

---

Built as a 24-hour MVP. The strongest version isn't the largest system — it's the one that gives a
user a few realistic destinations, explains tradeoffs clearly, and shows confidence honestly.
