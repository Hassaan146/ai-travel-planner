# Deployment Checklist

## Supabase

1. Create a Supabase project.
2. Run `supabase/schema.sql`.
3. Run `supabase/seed.sql`.
4. Enable Row Level Security policies before real users.
5. Copy project URL and service role key into Railway environment variables.

## Railway Backend

1. Create a Railway service from the backend folder.
2. Set start command:

```text
uvicorn app.main:app --host 0.0.0.0 --port $PORT
```

3. Add environment variables from `backend/.env.example`.
4. Test `/api/health`.

## Vercel Frontend

1. Import the repository.
2. Set root directory to `frontend`.
3. Add `NEXT_PUBLIC_API_BASE_URL` pointing to Railway.
4. Deploy.

## Resend Email

1. Create a Resend API key.
2. Add it to Railway as `RESEND_API_KEY`.
3. Set `EMAIL_FROM`.
4. Test `/api/email/send-confirmation`.

## Tavily Research

1. Create a Tavily API key.
2. Add it to Railway as `TAVILY_API_KEY`.
3. Wire live enrichment into the research node after the demo path is stable.

