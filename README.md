# AI Travel Planner MVP

Passport-aware, budget-aware AI travel recommendation MVP.

## Structure

- `frontend/` - Next.js, Tailwind, Three.js UI.
- `backend/` - FastAPI API with LangGraph-style recommendation flow.
- `supabase/` - schema and seed SQL.
- `PROJECT_BLUEPRINT.md` - full product and engineering blueprint.
- `source-materials/` - copied planning/source files.

## Local Backend

```powershell
cd C:\AITravelPlannerMVP\backend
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
cd C:\AITravelPlannerMVP\frontend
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

Do not commit real API keys.

