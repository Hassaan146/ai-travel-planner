# AI Travel Planner MVP

Passport-aware, budget-aware AI travel recommendation MVP.

## Structure

- `frontend/` - Next.js, Tailwind, Three.js UI.
- `backend/` - FastAPI API with LangGraph-style recommendation flow.
- `supabase/` - schema and seed SQL.
- `env/` - environment configuration examples and setup guide.
- `PROJECT_BLUEPRINT.md` - full product and engineering blueprint.
- `source-materials/` - copied planning/source files.

## Configuration

The app requires environment variables for external services. See `env/README.md` for the full setup guide.

**Quick start:**

Windows (PowerShell):
```powershell
copy env\backend.env.example backend\.env
copy env\frontend.env.example frontend\.env.local
```

macOS / Linux (Bash):
```bash
cp env/backend.env.example backend/.env
cp env/frontend.env.example frontend/.env.local
```

Then fill in `backend/.env` and `frontend/.env.local` with your API keys. The app runs with zero keys (demo mode) and progressively enables features as you add Supabase, Tavily, Resend, and Anthropic API keys.

## API Endpoints

The backend exposes the following REST API:

- `GET /api/health` - Health check.
- `POST /api/travel-requests` - Create a new travel request with user preferences.
- `GET /api/travel-requests/{id}` - Retrieve a travel request.
- `POST /api/recommendations/run/{request_id}` - Run the recommendation engine for a request.
- `GET /api/recommendations/{request_id}` - Get recommendations for a request.
- `POST /api/recommendations/{recommendation_id}/refine` - Refine recommendations with tradeoff answers.
- `POST /api/email/send-confirmation` - Send a confirmation or recommendation email.
- `POST /api/trip-alerts/check` - Check for trip disruptions or alerts.

## Local Backend

```powershell
cd backend
py -m venv .venv
.\.venv\Scripts\Activate.ps1
pip install -r requirements.txt
copy .env.example .env
uvicorn app.main:app --reload
```

Health check:

```text
http://localhost:8000/api/health
```

## Local Frontend

```powershell
cd frontend
npm install
copy .env.example .env.local
npm run dev
```

Open:

```text
http://localhost:3000
```

## Deployment

- Frontend: Vercel.
- Backend: Railway.
- Database: Supabase.
- Email: Resend.
- Research: Tavily.

See `DEPLOYMENT.md` for full deployment instructions. Do not commit real API keys.
