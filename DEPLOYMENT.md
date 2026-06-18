# Deployment Checklist

## Environment Configuration

Before deploying, set up environment variables in each environment. See `env/README.md` for complete documentation of all variables and their purposes.

Copy the example files:
- `env/backend.env.example` → `backend/.env` (local) or Railway env variables (production)
- `env/frontend.env.example` → `frontend/.env.local` (local) or Vercel env variables (production)

The app runs with zero API keys (demo mode). Each API key progressively enables a feature:
- **SUPABASE_URL + SUPABASE_SERVICE_ROLE_KEY** → Database persistence
- **TAVILY_API_KEY** → Live research enrichment
- **RESEND_API_KEY + EMAIL_FROM** → Real email delivery
- **ANTHROPIC_API_KEY** → Real AI synthesis

## Supabase

1. Create a Supabase project at https://supabase.com.
2. In the SQL editor, run the files in this order (idempotent — safe to re-run):
   1. `supabase/schema.sql` — tables, columns, indexes.
   2. `supabase/policies.sql` — Row Level Security policies.
   3. `supabase/seed.sql` — destination catalogue (6 rows).
   See `supabase/README.md` for details. Note: the backend uses the service-role key,
   which bypasses RLS; the policies protect any direct anon/authenticated client access.
3. Copy project URL and service role key into your deployment environment variables:
   - `SUPABASE_URL` = Project URL
   - `SUPABASE_SERVICE_ROLE_KEY` = Service role key (from Settings → API)

## Railway Backend

1. Create a Railway service from this repo and set its **Root Directory** to `backend`.
   `backend/railway.toml` (start command + `/api/health` healthcheck), `backend/Procfile`,
   and `backend/runtime.txt` (Python 3.12) are auto-detected by Nixpacks — no manual start
   command needed. If you prefer to set it manually:

```text
uvicorn app.main:app --host 0.0.0.0 --port $PORT
```

2. Add environment variables from the table in `env/README.md`. At minimum:
   - `APP_ENV=production`
   - `FRONTEND_ORIGIN=<your-vercel-frontend-url>`
   - Optionally: `SUPABASE_URL`, `SUPABASE_SERVICE_ROLE_KEY`, `TAVILY_API_KEY`, `RESEND_API_KEY`, `ANTHROPIC_API_KEY`, etc.

4. Test health check:

```text
GET https://<railway-backend-url>/api/health
```

## Vercel Frontend

1. Import the repository into Vercel.
2. Set the **Root Directory** to `frontend`. `frontend/vercel.json` pins the Next.js
   framework preset, build, and install commands; Vercel otherwise auto-detects Next.js.
3. Add environment variables:
   - `NEXT_PUBLIC_API_BASE_URL=https://<railway-backend-url>` (no trailing slash)
4. Deploy. After the backend is live, set Railway's `FRONTEND_ORIGIN` to the resulting
   Vercel URL so production CORS allows it, then redeploy the backend.

## Resend Email

1. Create a Resend account at https://resend.com.
2. Generate an API key.
3. Verify a sender domain (e.g., `noreply@your-domain.com`).
4. Add to your deployment environment variables:
   - `RESEND_API_KEY=<api-key>`
   - `EMAIL_FROM=AI Travel Planner <noreply@your-domain.com>`
5. Test email endpoint:

```text
POST https://<railway-backend-url>/api/email/send-confirmation
Content-Type: application/json
{
  "recipient_email": "test@example.com",
  "email_type": "recommendation_confirmation"
}
```

## Tavily Research

1. Create a Tavily account at https://tavily.com.
2. Generate an API key.
3. Add to your deployment environment variables:
   - `TAVILY_API_KEY=<api-key>`
4. The research node will automatically enrich destination data on `/api/recommendations/run/{request_id}`.

## Anthropic AI

1. Create an Anthropic account at https://console.anthropic.com.
2. Generate an API key.
3. Add to your deployment environment variables:
   - `ANTHROPIC_API_KEY=<api-key>`
   - Optionally: `AI_MODEL=claude-haiku-4-5-20251001` (or a newer model)
   - Optionally: `AI_MAX_TOKENS=600` (cost protection)
   - Optionally: `AI_MAX_CALLS_PER_REQUEST=8` (security limit)
4. The recommendation engine will use real Claude AI for synthesis instead of mock responses.

## API Endpoints (for testing)

After deployment, verify these endpoints work:

- `GET /api/health` - Returns 200 OK
- `POST /api/travel-requests` - Create travel request
- `GET /api/travel-requests/{id}` - Fetch request
- `POST /api/recommendations/run/{request_id}` - Generate recommendations
- `GET /api/recommendations/{request_id}` - Fetch recommendations
- `POST /api/recommendations/{recommendation_id}/refine` - Refine with tradeoffs
- `POST /api/email/send-confirmation` - Send confirmation email
- `POST /api/trip-alerts/check` - Check for disruptions

## Security

- Enable CORS properly: `FRONTEND_ORIGIN` and `EXTRA_ALLOWED_ORIGINS` control allowed origins.
- Set `APP_ENV=production` on Railway to enable production-mode security headers.
- Enable Supabase Row Level Security on the database.
- Rotate API keys regularly.
- Do not commit `.env` or `.env.local` files.
