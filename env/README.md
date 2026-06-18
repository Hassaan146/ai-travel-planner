# Environment Configuration

This folder contains example environment files that define how the app connects to external services.

## Quick Start

### 1. Copy example files to your deployment

**Windows (PowerShell):**
```powershell
copy env\backend.env.example backend\.env
copy env\frontend.env.example frontend\.env.local
```

**macOS / Linux (Bash):**
```bash
cp env/backend.env.example backend/.env
cp env/frontend.env.example frontend/.env.local
```

### 2. Fill in your values

Edit `backend/.env` and `frontend/.env.local` with real API keys and URLs. See the table below for what each variable does and where to obtain it.

### 3. Never commit `.env` or `.env.local`

Both `.env` files are gitignored — they hold real secrets and should **never** be committed to version control. Only the `.example` files in this folder should be committed.

## Backend Environment Variables

| Variable | Required? | Purpose | Where to Get |
|----------|-----------|---------|--------------|
| **APP_ENV** | No | Runtime environment: `development` or `production`. Controls CORS and logging. Defaults to `development`. | Set to `production` on Railway. |
| **FRONTEND_ORIGIN** | No | URL of the frontend (for CORS headers). Defaults to `http://localhost:3000`. | Use production frontend URL on Railway. |
| **EXTRA_ALLOWED_ORIGINS** | No | Comma-separated list of additional allowed origins for CORS. Defaults to empty. | Add production domains separated by commas. |
| **SUPABASE_URL** | No (Optional) | Postgres database URL. If unset, app uses in-memory persistence and demo data. | Create a Supabase project at https://supabase.com — copy the project URL. |
| **SUPABASE_SERVICE_ROLE_KEY** | No (Optional) | Supabase service role key for admin queries. Required if `SUPABASE_URL` is set. | Found in Supabase dashboard under Settings → API. |
| **TAVILY_API_KEY** | No (Optional) | Tavily research API key. If unset, research node uses mock/cached data. | Create an account at https://tavily.com and generate an API key. |
| **RESEND_API_KEY** | No (Optional) | Resend email API key. If unset, email routes return mock success. | Create an account at https://resend.com and generate an API key. |
| **EMAIL_FROM** | No | Sender email address for transactional emails. Defaults to `AI Travel Planner <onboarding@resend.dev>`. | Use a verified domain in Resend; ensure it matches your Resend sender identity. |
| **ANTHROPIC_API_KEY** | No (Optional) | Anthropic Claude API key for AI synthesis. If unset, fallback to `AI_MODEL_PROVIDER_KEY`. | Create an account at https://console.anthropic.com and generate an API key. |
| **AI_MODEL_PROVIDER_KEY** | No (Optional) | Legacy fallback for `ANTHROPIC_API_KEY` (for backwards compatibility). | Not recommended — use `ANTHROPIC_API_KEY` instead. |
| **AI_MODEL** | No | LLM model ID. Defaults to `claude-haiku-4-5-20251001`. | See https://docs.anthropic.com/en/docs/about-claude/models/latest for current model names. |
| **AI_MAX_TOKENS** | No | Max tokens per AI synthesis call. Defaults to `600` (cost protection). | Keep at 600 unless you need longer responses; token usage costs money. |
| **AI_MAX_CALLS_PER_REQUEST** | No | Hard ceiling on AI synthesis calls per travel request. Defaults to `8` (security). | Controls spending; do not set above 8 without a business reason. |
| **RATE_LIMIT_DEFAULT** | No | Rate limit for normal endpoints. Defaults to `60/minute`. | Format: `<count>/<unit>` (e.g., `60/minute`, `1000/hour`). |
| **RATE_LIMIT_AI** | No | Rate limit for AI-heavy endpoints. Defaults to `10/minute`. | Keep AI limits stricter than defaults to prevent runaway costs. |
| **RATE_LIMIT_ENABLED** | No | Enable/disable rate limiting globally. Defaults to `true`. | Set to `false` only during local development. |

## Frontend Environment Variables

| Variable | Required? | Purpose | Where to Get |
|----------|-----------|---------|--------------|
| **NEXT_PUBLIC_API_BASE_URL** | No | Backend API URL. Defaults to `http://localhost:8000`. | Local: `http://localhost:8000`. Production: Railway URL or custom domain. |

## How the App Runs

### Zero External Keys (Default)
If you don't set any external API keys, the app **will still run** with:
- In-memory travel request storage (no persistence across restarts).
- Mock destination data.
- Demo recommendations without live web research.
- Email routes returning success without sending real emails.
- AI synthesis using mock responses (not real Claude API calls).

This is perfect for **local development and testing**.

### Progressive Feature Enablement
Each API key progressively unlocks a feature:
- **SUPABASE_URL + SUPABASE_SERVICE_ROLE_KEY** → Travel requests persist to a real database.
- **TAVILY_API_KEY** → Research node fetches live web data for destination enrichment.
- **RESEND_API_KEY + EMAIL_FROM** → Email routes send real transactional emails.
- **ANTHROPIC_API_KEY** → Recommendations use real Claude AI instead of mock responses.

You can enable any subset of these. The app degrades gracefully if a key is missing.

## Deployment Notes

**Railway (Backend):**
1. Create a Railway service from the `backend/` folder.
2. Set the start command: `uvicorn app.main:app --host 0.0.0.0 --port $PORT`
3. Add environment variables from the table above.
4. Railway automatically picks up `APP_ENV=production` for the environment variable list.

**Vercel (Frontend):**
1. Import the repository and set root to `frontend/`.
2. Add `NEXT_PUBLIC_API_BASE_URL=<railway-backend-url>`.
3. Deploy.

**Example Railway environment setup:**
```
APP_ENV=production
FRONTEND_ORIGIN=https://your-frontend.vercel.app
SUPABASE_URL=https://your-project.supabase.co
SUPABASE_SERVICE_ROLE_KEY=<key>
TAVILY_API_KEY=<key>
RESEND_API_KEY=<key>
EMAIL_FROM=AI Travel Planner <noreply@your-domain.com>
ANTHROPIC_API_KEY=<key>
AI_MODEL=claude-haiku-4-5-20251001
AI_MAX_TOKENS=600
AI_MAX_CALLS_PER_REQUEST=8
RATE_LIMIT_DEFAULT=60/minute
RATE_LIMIT_AI=10/minute
RATE_LIMIT_ENABLED=true
```
