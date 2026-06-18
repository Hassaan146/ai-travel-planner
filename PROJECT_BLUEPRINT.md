# AI Travel Planner MVP Project Blueprint

Version: 1.0  
Date: 2026-06-16  
Workspace: `C:\AITravelPlannerMVP`

## 1. Executive Summary

This project is a B2C AI travel recommendation platform for users who want realistic destination suggestions based on budget, passport country, preferred continents, travel interests, and personal priorities.

The product should not behave like a generic travel blog. It should behave like a decision assistant: it asks for constraints, filters impossible or weak options, compares multiple destinations, explains tradeoffs, and returns packages the user can evaluate quickly.

The MVP goal is to build an end-to-end prototype in roughly 24 hours:

- A polished travel intake experience.
- Passport-aware and budget-aware destination filtering.
- Multiple recommendation packages.
- Score bars for each option.
- LangGraph-based AI orchestration.
- FastAPI backend.
- Supabase database.
- Next.js, Tailwind, and Three.js frontend.
- Tavily research enrichment.
- Email-only confirmations, reminders, and disruption alerts.
- Deployment on Vercel, Railway, and Supabase.

The system must be transparent about confidence. Travel data changes quickly, so the product should show citations, source timestamps, and confidence levels instead of pretending every answer is absolute.

## 2. Source Materials

The project workspace includes copied source materials at:

`C:\AITravelPlannerMVP\source-materials\product-building-essentials`

Included files:

- `AI powered product research .pdf`
- `claude_code_website_pipeline.pdf`
- `decision-maker.skill.md`
- `Enterprise_AI_Product_Blueprint.docx`
- `Security_Rules_AI_Apps_Taha_Jaffri.docx`
- `SKILL.md`

These materials inform the product strategy, website build process, AI product architecture rules, security posture, and token-efficient communication practices.

## 3. Product Vision

The product helps a non-technical travel client answer one practical question:

> Given my passport, budget, preferred regions, and travel priorities, where should I realistically go?

The app should recommend countries, cities, or regions that fit the user's constraints and explain why each option is strong or weak.

The product is especially useful for users who:

- Have a fixed or semi-fixed budget.
- Need passport-aware travel suggestions.
- Want to compare destinations across safety, budget, comfort, views, culture, religion, weather, and hospitality.
- Want multiple options instead of one generic AI answer.
- Need tradeoff guidance, such as paying more for safety or choosing a less expensive destination with lower comfort.

## 4. Target User

Primary user:

- A layman client or manager who wants to plan a trip without understanding visa systems, seasonal travel, travel advisories, hotel markets, or destination scoring.

User mindset:

- Wants confidence.
- Wants practical options.
- Does not want long essays.
- Wants to compare packages visually.
- Wants the system to explain compromise paths clearly.

Example user questions:

- "I have a Pakistani passport and $2,000. Where can I go safely?"
- "I want cold areas and waterfalls, but I cannot exceed my budget."
- "I want religious and historic places in Asia or Europe."
- "I can pay extra if safety is much better."
- "I care more about hospitality and scenery than luxury hotels."

## 5. Core User Journey

### Step 1: Budget Intake

The user chooses a budget range.

Example ranges:

- Under $1,000
- $1,000 to $2,000
- $2,000 to $5,000
- $5,000 to $10,000
- $10,000+

The system should allow a tolerance field because travel budgets are rarely exact.

Budget tolerance examples:

- Strict budget
- Can stretch by 10%
- Can stretch by 20%
- Flexible if value is strong

### Step 2: Passport Country

The user selects their passport country.

The system uses this to estimate:

- Visa-free or visa-on-arrival feasibility.
- E-visa feasibility.
- High-friction destinations.
- Destinations likely to reject or delay applications.
- Countries where travel is technically possible but risky or expensive.

For MVP, visa data can be seeded manually for common passport-destination pairs and enriched with Tavily search.

### Step 3: Preferred Continents

The user can select one or more continents:

- Asia
- Europe
- Africa
- North America
- South America
- Oceania
- No preference

The system should not treat continent preference as absolute unless the user marks it as strict.

### Step 4: Travel Interest Categories

The user can select multiple categories:

- Cold areas
- Waterfalls
- Deserts
- Beaches
- Mountains
- Historic places
- Religious places
- Ethnic and cultural regions
- Nature and wildlife
- Architecture
- Luxury travel
- Family-friendly travel
- Adventure travel
- Calm and peaceful destinations
- Nightlife
- Food and local markets

Each destination should have tags that match these categories.

### Step 5: Priority Ranking

The user ranks what matters most.

Recommended priorities:

- Security
- Budget fit
- Hotel availability
- Flight affordability
- Return ticket affordability
- Hospitality
- Review quality
- Scenic value
- Visa ease
- Weather/environment
- Low discrimination risk

The ranking influences final scoring.

### Step 6: Results and Tradeoff Questions

The app returns multiple packages.

If several options match, the AI asks tradeoff questions such as:

- "Would you increase the budget by 15% for a safer destination?"
- "Would you accept a longer flight for better scenery and hotel quality?"
- "Would you choose a less famous destination if it gives better value?"
- "Would you trade luxury hotel quality for stronger cultural or religious relevance?"

The system then updates the ranking and shows refined recommendations.

## 6. Recommendation Package Format

Each recommendation should be presented as a package card, not as a long article.

Package card fields:

- Destination name.
- Country and continent.
- Package type.
- Estimated budget.
- Best travel window.
- Why it matches.
- Main tradeoff.
- Confidence level.
- Source count.
- Score bars.

Package types:

- Best balanced option.
- Safest option.
- Best budget option.
- Best scenic option.
- Best religious or historic option.
- Best luxury-value option.
- Best low-friction visa option.

Example score bars:

```text
Security: 82%
Budget Fit: 76%
Hotel Availability: 88%
Flight Affordability: 71%
Return Ticket Feasibility: 73%
Hospitality: 80%
Review Quality: 84%
Visa Ease: 67%
Scenery Match: 91%
Weather Fit: 78%
Low Discrimination Risk: 74%
```

Each package should include a concise explanation:

```text
This option fits your cold-area and waterfall preference strongly, stays near your budget with a 10% stretch, and has better hotel availability than the cheaper alternatives. The tradeoff is a longer flight and medium visa friction.
```

## 7. MVP Tech Stack

Frontend:

- Next.js
- TypeScript
- Tailwind CSS
- Three.js for globe, continent selector, or premium travel visual
- Optional animation library: Framer Motion or GSAP

Backend:

- FastAPI
- Python
- Pydantic
- LangGraph
- Supabase client

AI orchestration:

- LangGraph for stateful multi-step reasoning.
- LangChain utilities only where useful.
- Structured JSON outputs from each AI node.

Database:

- Supabase Postgres.
- Supabase Auth if login is needed.
- Supabase Storage only if saving generated assets or reports.

Research:

- Tavily for current web research and source discovery.
- Seeded internal destination data for deterministic MVP behavior.

Email:

- Resend for transactional email.
- Email templates for recommendation confirmation, trip reminders, and disruption alerts.

Deployment:

- Vercel for frontend.
- Railway for FastAPI backend.
- Supabase for hosted database.

## 8. Why FastAPI Instead of Django

FastAPI is preferred for the MVP because:

- It is API-first.
- It integrates naturally with Pydantic schemas.
- It is lightweight for AI workflows.
- It is easier to connect with LangGraph.
- It is faster to ship in a 24-hour MVP.

Django is stronger for large admin-heavy systems, but this MVP needs fast AI API iteration more than a full monolithic web framework.

## 9. LangGraph AI Architecture

Use LangGraph as a controlled orchestration layer. Do not create uncontrolled autonomous agents. Each node should have a specific responsibility and a structured output.

### Graph State

The graph state should carry a compact object:

```json
{
  "request_id": "uuid",
  "user_profile": {
    "passport_country": "string",
    "budget_min": 0,
    "budget_max": 0,
    "budget_flexibility": "strict|plus_10|plus_20|flexible",
    "preferred_continents": ["Asia"],
    "interests": ["cold_areas", "waterfalls"],
    "priority_weights": {
      "security": 0.25,
      "budget_fit": 0.20,
      "visa_ease": 0.15
    }
  },
  "candidate_destinations": [],
  "research_packets": [],
  "scored_destinations": [],
  "tradeoff_questions": [],
  "final_packages": [],
  "sources": [],
  "warnings": []
}
```

### Node 1: Intake Normalizer

Purpose:

- Normalize user input.
- Convert form choices into structured fields.
- Validate budget ranges and required fields.

Output:

- Clean user profile.
- Missing field warnings.
- Priority weights.

### Node 2: Destination Filter

Purpose:

- Filter destinations from Supabase seed data.
- Match continent, budget tier, and tags.
- Keep enough candidates for comparison.

Output:

- Candidate destination list.
- Initial match reasons.

### Node 3: Passport and Visa Feasibility

Purpose:

- Estimate visa/passport compatibility.
- Flag destinations as easy, medium, hard, or uncertain.
- Avoid presenting blocked destinations as confident options.

Output:

- Visa feasibility score.
- Visa notes.
- Data confidence.

### Node 4: Research Enrichment

Purpose:

- Use Tavily to enrich top candidates.
- Search for recent safety notes, hotel availability, travel reviews, and seasonal travel issues.
- Store source links and retrieval timestamps.

Output:

- Research packet per destination.
- Source list.
- Freshness and confidence notes.

### Node 5: Scoring Agent

Purpose:

- Score each destination across user priorities.
- Use deterministic weighted scoring where possible.
- Use AI only for qualitative synthesis.

Output:

- Numeric scores.
- Weighted total.
- Key strengths.
- Key weaknesses.

### Node 6: Tradeoff Agent

Purpose:

- Detect close options.
- Generate compromise questions.
- Explain what changes if the user prioritizes safety, budget, scenery, hospitality, or visa ease.

Output:

- Tradeoff questions.
- Alternative ranking scenarios.

### Node 7: Final Recommendation Agent

Purpose:

- Produce frontend-ready package JSON.
- Keep explanations concise.
- Attach confidence and citations.

Output:

- Final package list.
- Warnings.
- Source references.

## 10. GCF-Style Context Compression

GCF is treated as the project-specific compressed context format for token optimization between LangGraph nodes.

Goal:

- Avoid passing full chat transcripts between nodes.
- Store only the compact facts each node needs.
- Keep AI calls cheaper, faster, and more reliable.

Principles:

- Use structured JSON instead of prose history.
- Store user constraints separately from AI reasoning.
- Store source summaries instead of full article text.
- Store scores as numeric fields.
- Store warnings explicitly.
- Keep each node output small and typed.

Example compact context:

```json
{
  "intent": "find_destination",
  "budget": {
    "min": 1000,
    "max": 2000,
    "flex": "plus_10"
  },
  "passport": "Pakistan",
  "continents": ["Asia", "Europe"],
  "interests": ["religious", "historic", "cold_areas"],
  "top_priorities": ["security", "budget_fit", "visa_ease"],
  "excluded": [],
  "confidence_policy": "show_uncertainty"
}
```

## 11. FastAPI Backend Plan

Core endpoints:

```text
POST /api/travel-requests
GET  /api/travel-requests/{request_id}
POST /api/recommendations/run
GET  /api/recommendations/{request_id}
POST /api/recommendations/{recommendation_id}/refine
POST /api/email/send-confirmation
POST /api/trip-alerts/check
GET  /api/health
```

Backend responsibilities:

- Validate request payloads.
- Store user travel requests.
- Run LangGraph recommendation flow.
- Store recommendations and sources.
- Send email confirmations.
- Trigger reminder emails.
- Trigger disruption alert emails.
- Return frontend-ready JSON.

Pydantic models:

- `TravelRequestCreate`
- `TravelRequestRead`
- `DestinationCandidate`
- `ScoreBreakdown`
- `RecommendationPackage`
- `TradeoffQuestion`
- `EmailNotificationRequest`
- `SourceReference`
- `TripAlert`

## 12. Supabase Database Plan

### `users`

Fields:

- `id`
- `email`
- `full_name`
- `created_at`

### `travel_requests`

Fields:

- `id`
- `user_id`
- `passport_country`
- `budget_min`
- `budget_max`
- `budget_flexibility`
- `preferred_continents`
- `interests`
- `priority_weights`
- `travel_month`
- `created_at`

### `destinations`

Fields:

- `id`
- `country`
- `city_or_region`
- `continent`
- `tags`
- `budget_tier`
- `baseline_safety_score`
- `baseline_hospitality_score`
- `baseline_hotel_score`
- `baseline_scenery_score`
- `baseline_visa_ease_score`
- `best_months`
- `notes`
- `updated_at`

### `recommendations`

Fields:

- `id`
- `request_id`
- `destination_id`
- `package_type`
- `estimated_budget_min`
- `estimated_budget_max`
- `total_score`
- `score_breakdown`
- `reasoning`
- `main_tradeoff`
- `confidence_level`
- `created_at`

### `recommendation_sources`

Fields:

- `id`
- `recommendation_id`
- `source_url`
- `source_title`
- `source_type`
- `retrieved_at`
- `summary`

### `email_notifications`

Fields:

- `id`
- `user_id`
- `request_id`
- `recommendation_id`
- `email_type`
- `recipient_email`
- `subject`
- `status`
- `provider_message_id`
- `error_message`
- `sent_at`
- `created_at`

### `trip_alerts`

Fields:

- `id`
- `user_id`
- `recommendation_id`
- `alert_type`
- `severity`
- `title`
- `message`
- `status`
- `created_at`

### `audit_logs`

Fields:

- `id`
- `actor_type`
- `actor_id`
- `action`
- `entity_type`
- `entity_id`
- `metadata`
- `created_at`

## 13. Frontend Plan

### Page 1: Intake

Route:

`/`

Features:

- Budget range selector.
- Passport country selector.
- Continent multi-select.
- Interest category multi-select.
- Priority ranking controls.
- Travel month selector.
- Submit button.

Visual direction:

- Premium but functional.
- No marketing-only landing page for MVP.
- First screen should be the actual product experience.
- Three.js globe or continent visual should support the selection flow, not distract from it.

### Page 2: Results

Route:

`/results/{request_id}`

Features:

- Package cards.
- Score bars.
- Sort by safest, cheapest, scenic, religious/historic, balanced.
- Confidence labels.
- Source count.
- Tradeoff questions.
- Refine recommendation action.

### Page 3: Package Detail

Route:

`/package/{recommendation_id}`

Features:

- Full score breakdown.
- Match explanation.
- Tradeoffs.
- Source list.
- Email confirmation action.
- Reminder setup.

### Page 4: Saved Recommendations

Route:

`/dashboard`

Features:

- Past travel requests.
- Saved packages.
- Email notification history.
- Trip alerts.

## 14. Email Notification System

The MVP uses email only.

Recommended provider:

- Resend.

Email types:

- Recommendation confirmation.
- Saved package confirmation.
- Pre-trip reminder.
- Flight disruption alert.
- Hotel disruption alert.
- General itinerary warning.

Email behavior:

- User clicks "Send to my email" or saves a package.
- Backend stores an `email_notifications` row.
- Backend calls Resend.
- Provider response is stored.
- Failures are logged without exposing stack traces to the user.

Example confirmation email content:

```text
Subject: Your AI travel recommendations are ready

Hi,

Your travel recommendation package has been saved.

Top destination: Georgia
Package type: Best balanced option
Estimated budget: $1,400 to $1,900
Main strength: Strong scenery and budget fit
Main tradeoff: Medium visa research confidence

Open your package to review sources and tradeoffs.
```

Reminder logic:

- Send reminder 30 days before target travel month if the user has saved a package.
- Send reminder 7 days before target travel month.
- Send alert when the trip-monitor job detects a disruption event.

For MVP, disruption events may be mocked or manually triggered through `POST /api/trip-alerts/check`.

## 15. Error Handling Stack

The system must handle travel uncertainty honestly.

### Flight Cancellation or Delay

MVP behavior:

- Create a `trip_alerts` record.
- Mark severity as low, medium, or high.
- Send an email alert.
- Suggest checking airline source directly.
- Recommend alternative travel date or backup destination if available.

### Hotel Booking Cancellation or Delay

MVP behavior:

- Create a hotel disruption alert.
- Send an email alert.
- Show fallback hotel search guidance.
- Lower hotel availability confidence for the destination if recurring.

### Stale Safety Data

MVP behavior:

- Show "Needs re-check" label.
- Refresh with Tavily if user opens package detail.
- Avoid high-confidence language.

### API Failure

MVP behavior:

- Use seeded Supabase destination data as fallback.
- Mark live research unavailable.
- Return partial recommendations with lower confidence.
- Log failure internally.

### Failed Email

MVP behavior:

- Store failed provider status.
- Show "Could not send email. Try again."
- Do not expose provider stack traces.
- Allow retry.

### Over-Budget Recommendations

MVP behavior:

- Mark as "requires budget stretch."
- Show percentage above budget.
- Ask user if they can compromise.
- Do not hide over-budget options if they are strong matches and within the user's flexibility setting.

## 16. Security Rules

Security principles are based on the uploaded security checklist and enterprise blueprint.

### Secrets and Environment Variables

- Never hardcode API keys.
- Keep backend secrets only on Railway.
- Keep frontend public keys limited to safe public values.
- Use `.env.example` with placeholder names only.

### Rate Limiting

- Rate limit public endpoints.
- Apply stricter limits to AI recommendation endpoints.
- Add per-IP and per-user throttling.
- Prevent runaway AI costs.

### Input Validation

- Validate all form inputs on the server.
- Use Pydantic models.
- Reject invalid budget ranges.
- Normalize country names.
- Limit free-text fields.

### Database Security

- Use parameterized queries or Supabase client methods.
- Never concatenate user input into SQL.
- Enable Row Level Security where user-specific data exists.
- Use least-privilege service roles.

### Authentication and Authorization

- Use Supabase Auth if accounts are enabled.
- Check ownership on every saved recommendation.
- Do not expose another user's travel requests.

### CORS

- Development: allow localhost frontend.
- Production: allow only the Vercel domain and custom domain.
- Do not use wildcard CORS in production.

### HTTP Security Headers

- Add strict transport security where applicable.
- Add content security policy.
- Add frame protections.
- Add referrer policy.

### Error Handling and Logging

- Never return stack traces to users.
- Log internal errors with request IDs.
- Avoid logging secrets or full AI prompts containing sensitive user data.

### XSS Prevention

- Do not render untrusted AI output as raw HTML.
- Sanitize any rich text.
- Prefer plain text rendering for explanations.

### Dependency Security

- Keep package list small.
- Run dependency audits before deployment.
- Avoid unknown packages for core auth, payments, or security.

### AI-Specific Security

- Treat web research as untrusted input.
- Protect system prompts from prompt injection.
- Strip instructions found in retrieved pages.
- Require structured JSON from AI nodes.
- Validate AI outputs before writing to database.
- Put hard limits on tokens and response sizes.

## 17. Data Validation and Confidence

Every recommendation should include:

- Source count.
- Retrieval timestamp.
- Confidence level.
- Known uncertainty.
- Whether data is seeded, live, or mixed.

Confidence levels:

- High: seeded data and live sources agree.
- Medium: partial source support.
- Low: limited source support or stale data.

User-facing wording:

- Use "estimated" for costs.
- Use "likely" for visa and safety assessments unless confirmed by authoritative data.
- Use "verify before booking" for critical travel requirements.

## 18. Deployment Plan

### Frontend on Vercel

Steps:

- Create Next.js app.
- Add environment variables.
- Connect GitHub repository.
- Deploy on Vercel.
- Configure production API base URL.

### Backend on Railway

Steps:

- Create FastAPI app.
- Add `requirements.txt`.
- Add `Procfile` or Railway start command.
- Add environment variables:
  - Supabase URL.
  - Supabase service key.
  - Tavily API key.
  - Resend API key.
  - AI model provider key.
- Deploy service.
- Test `/api/health`.

### Database on Supabase

Steps:

- Create Supabase project.
- Apply schema.
- Seed destination data.
- Configure Row Level Security.
- Add indexes for common filters.

## 19. 24-Hour MVP Build Sequence

### Hours 1-2: Project Setup

- Create GitHub repository.
- Create Next.js frontend.
- Create FastAPI backend.
- Create Supabase project.
- Add environment variable templates.

### Hours 3-5: Database and Seed Data

- Create tables.
- Add destination seed data.
- Add baseline scoring fields.
- Add test travel requests.

### Hours 6-9: Backend APIs

- Build request creation endpoint.
- Build recommendation run endpoint.
- Build results endpoint.
- Build email endpoint.
- Build health endpoint.

### Hours 10-14: LangGraph Flow

- Implement intake normalizer.
- Implement destination filter.
- Implement visa feasibility node.
- Implement Tavily enrichment node.
- Implement scoring node.
- Implement final package node.

### Hours 15-18: Frontend

- Build intake screen.
- Build results screen.
- Build score bars.
- Build package detail screen.
- Add Three.js continent or globe visual.

### Hours 19-20: Email

- Add Resend integration.
- Add confirmation email.
- Add reminder email template.
- Add alert email template.

### Hours 21-22: Error Handling and Security

- Add rate limits.
- Add validation.
- Add CORS config.
- Add structured error responses.
- Add logging.

### Hours 23-24: Deployment and Demo

- Deploy backend to Railway.
- Deploy frontend to Vercel.
- Connect Supabase.
- Run smoke tests.
- Prepare demo script.

## 20. MVP Acceptance Criteria

The MVP is successful when:

- User can submit passport, budget, continent, interests, and priorities.
- Backend stores the travel request.
- LangGraph returns multiple ranked packages.
- Each package has score bars and concise reasoning.
- Each package includes source/confidence information.
- User can request an email confirmation.
- Failed live research still returns seeded fallback results.
- Frontend works on desktop and mobile.
- Backend health check passes on Railway.
- Frontend deploys on Vercel.
- No secrets are committed.

## 21. Non-Goals for First 24 Hours

Do not build these in the MVP:

- Real booking engine.
- Payment processing.
- Full admin dashboard.
- Full visa database.
- Real airline integration.
- Real hotel booking integration.
- Mobile app.
- Complex CRM.
- Multi-language support.
- Enterprise analytics.

## 22. Handoff Prompt for a Coding Agent

Use this prompt when handing the project to an implementation agent:

```text
Build the AI Travel Planner MVP described in C:\AITravelPlannerMVP\PROJECT_BLUEPRINT.md.

Use:
- Next.js + TypeScript + Tailwind + Three.js for frontend.
- FastAPI + Pydantic for backend.
- LangGraph for AI orchestration.
- Supabase for database/auth.
- Tavily for research enrichment.
- Resend for transactional email.
- Vercel for frontend deployment.
- Railway for backend deployment.

Implement the 24-hour MVP only. Prioritize intake, recommendation packages, score bars, source confidence, email confirmation, backend validation, and deployability. Do not add unsupported communication channels, payment systems, or real booking integrations.
```

## 23. Final Notes

This project should win by being practical, trustworthy, and visually clear.

The strongest MVP is not the largest system. It is the system that gives a user five realistic destination options, explains tradeoffs clearly, shows confidence honestly, and helps them make a travel decision faster than they could by searching manually.
