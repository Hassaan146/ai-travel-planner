# AI Travel Planner — Speaker Notes
**AI Hackathon 2026**
Team: Muhammad Abdullah · Muhammad Hassaan-ul-Mustafa · Muhammad Ahmed Abbass

---

## Speaker assignment overview

| Slide | Primary speaker | Estimated time |
|---|---|---|
| 1 — Title | Hassaan | ~30 sec |
| 2 — Problem → Solution | Abdullah | ~70 sec |
| 3 — How It Works | Ahmed | ~80 sec |
| 4 — Engineering Quality | Hassaan | ~90 sec |
| 5 — Live Demo | Ahmed (narrate) + anyone (drives) | ~90 sec + demo |
| 6 — Impact & What's Next | Abdullah | ~60 sec |
| **Total** | | **~7 min + demo** |

Aim for **under 8 minutes** of talk. Leave 2 minutes for Q&A.

---

## Slide 1 — Title

**Speaker: Hassaan**
**Time: ~30 seconds**

### Talking points
1. Let the slide animate in — don't rush it. The tagline does the work.
2. "We built a travel decision engine. Not another AI that dumps a blog post at you."
3. "Given your passport, your budget, and what you care about — it returns ranked packages with score bars, honest confidence levels, and clear tradeoffs."
4. Say the team names once. Move on.

### What NOT to say
- Don't explain the tech stack yet.
- Don't apologize for anything on the slide.

### Transition line
"Let me start with the problem we're actually solving."

---

## Slide 2 — Problem → Solution

**Speaker: Abdullah**
**Time: ~70 seconds**

### Talking points
1. **Lead with the pain.** "You ask ChatGPT where to travel with a Pakistani passport and $1,500. It says 'Europe is beautiful in spring.' That's not an answer — it didn't check your visa situation, your flight budget, or your actual constraints."
2. **Problem bullet 1:** "Generic AI gives one answer. No ranked options, no comparison, no way to evaluate."
3. **Problem bullet 2:** "It ignores passport country. Some destinations are unrealistic for certain passports — the AI doesn't know or doesn't care."
4. **Problem bullet 3:** "It ignores your real budget. It rounds everything to 'mid-range.' You need to know if something costs $1,800 or $2,400."
5. **Solution pivot:** "We give you multiple ranked packages, each with a type — Safest, Best Budget, Best Scenic, Balanced, Cultural. Visa feasibility scored Easy, Medium, or Hard. Every card cites its sources and confidence."
6. **Close on the persona:** Point to the bottom of the slide. "A person with a Pakistani passport and $2,000 gets five realistic options with clear tradeoffs — in under 10 seconds."

### Transition line
"Here is how the engine that does this actually works."

---

## Slide 3 — How It Works

**Speaker: Ahmed**
**Time: ~80 seconds**

### Talking points
1. **The pipeline visual.** Walk it left to right — be brief on each node:
   - Node 1: "Intake normalizer — takes the form submission, validates it, converts it into a clean typed JSON profile with priority weights."
   - Node 2: "Destination filter — filters our seeded database by continent, budget tier, and interest tags."
   - Node 3: "Visa feasibility — passport-aware scoring. Easy, Medium, Hard, or Uncertain for each destination."
   - Node 4: "Research enrichment — Tavily fires live web searches on the top candidates. Safety notes, hotel availability, travel advisories."
   - Node 5: "Scoring agent — deterministic weighted scoring across 11 dimensions. AI is used only for qualitative synthesis, not for the math."
   - Node 6: "Tradeoff agent — detects close options and generates compromise questions."
   - Node 7: "Final packages — assembles the frontend-ready JSON. Confidence, sources, and explanations attached."
2. **GCF compact state:** "Between every node we pass a small structured JSON object — not a full chat transcript. This keeps token cost low and makes the pipeline fast and reliable."
3. **Stack chips:** "Next.js 15 on the frontend, FastAPI backend, LangGraph orchestration. Claude for qualitative synthesis, Tavily for live research, Supabase for persistence, Resend for email alerts."
4. **Deployment:** "Vercel, Railway, Supabase — fully deployed, not running on a laptop."

### Transition line
"What separates good AI products from great ones is the engineering underneath. Let's talk about that."

---

## Slide 4 — Engineering Quality (GRASP + GoF)

**Speaker: Hassaan**
**Time: ~90 seconds — this is the differentiator slide**

### Talking points
1. **Frame it first.** "We didn't just wire APIs together. We applied design patterns deliberately, from a requirement called 'GRASP + GoF' in our blueprint."
2. **Repository + Abstract Factory:** "You can run this entire application with no database. Set SUPABASE_URL in your environment and every router switches to Supabase persistence — zero code change. That's Protected Variations."
3. **Strategy:** "Scoring is a pluggable strategy. A different weighting formula is one class swap. Same for email body templates — each notification type is a strategy."
4. **Adapter:** "Claude, Tavily, Resend, Supabase — four different SDKs, four different APIs — all hidden behind the same interface. Replace any provider in minutes."
5. **Facade + Template Method:** "The recommendation router calls exactly one method. The entire 7-node LangGraph pipeline is behind a Facade. Every LangGraph node follows the same Template Method lifecycle — consistent, testable."
6. **GRASP chips:** "Controllers hold zero business logic — that's GRASP Controller. Services own behavior, models own data — Information Expert. Everything is low coupling and high cohesion."
7. **The stat:** "45 tests pass with no internet connection, no API keys. Pure deterministic logic. That's what well-structured code looks like."

### Transition line
"Let's see this in action."

---

## Slide 5 — Live Demo

**Speaker: Ahmed (narrates the steps); anyone can drive the mouse**
**Time: ~90 seconds narration + live demo (aim for demo under 2 minutes)**

### Talking points
1. "We'll walk you through the exact five-step flow you see on screen."
2. **Step 1 — Intake:** "Fill passport: Pakistan. Budget: $1,500. Continents: Asia and Europe. Interests: historic places, mountains, cold areas. Hit submit."
3. **Step 2 — Results:** "Four to five package cards come back. Each one has a type — Balanced, Safest, Budget, Scenic. Scroll to the score bars."
4. **Step 3 — Visa confidence:** "See the chip on the card — 'Medium confidence, E-visa available.' That's the visa node output. Honest, not confident."
5. **Step 4 — Refine:** "Click Refine. The system asks 'Would you stretch the budget by 15% for significantly better safety?' Answer yes. Cards re-rank in place — no page reload."
6. **Step 5 — Alert + Email:** "Fire a trip disruption alert on the package detail page. Show the alert created. Then show the email confirmation — sent via Resend."

### Score bar callout
Point to the mini score bars on the slide: "Security 82%, Scenery 91%, Visa Ease 67% — every number is computed by the scoring strategy node, not invented by the LLM."

### Fallback plan
If the live demo fails — show the score bar mockup on this slide and say:
"The backend is running — let me show you the API response directly at localhost:8000/docs." Then POST a quick curl from the terminal.

### Transition line
"So — what does this mean for impact, and where do we go from here?"

---

## Slide 6 — Impact & What's Next

**Speaker: Abdullah**
**Time: ~60 seconds**

### Talking points
1. **Security-first card:** "Security wasn't bolted on. CORS allow-list, rate limiting on AI endpoints, prompt-injection defense on Tavily content, Supabase RLS — these were in the requirements from day one, derived from a security checklist our team followed."
2. **Production-ready card:** "The app runs with zero API keys. Clone it, run pytest, see 45 tests pass. No Claude key, no Supabase, no Tavily. In-memory persistence and deterministic synthesis are the default. Each key you add unlocks a real capability."
3. **Honest by design card:** "We never say 'guaranteed.' We say 'estimated' and 'verify before booking.' A travel recommendation that hides its uncertainty is dangerous. Every card shows confidence level, source count, and data origin."
4. **What's next (15 seconds max):** "Live visa database, real booking links, mobile-first UI. The foundation is there."
5. **Close:** Say "We're happy to take questions" and stay on this slide.

### What NOT to say
- Don't ramble about future features. Pick two, say them fast, move on.
- Don't apologize for what's not built.

---

## 30-Second Elevator Demo Script

> Use this if a judge asks "just show me one thing."

"Okay — I'll type: Pakistani passport, $1,500, Asia and Europe, historic places. [Submit] — the LangGraph pipeline runs in under 3 seconds. Here are 4 packages. Georgia is 'Best Balanced' — security 82%, budget fit 76%, visa Medium. I'll click Refine — [answer yes to safety tradeoff] — cards re-rank. That's it. A real decision, not a blog post."

---

## Full 30-Second Demo Script (for the live demo transition)

**Approximate timing: 90 seconds for the whole flow.**

1. **(0:00)** Open `http://localhost:3000`. Intake form is already visible.
2. **(0:05)** Select: Passport = Pakistan, Budget = $1,000–$2,000, Flexibility = Can stretch 10%.
3. **(0:10)** Interests: Historic Places, Mountains, Cold Areas. Priorities: Security first, Visa Ease second.
4. **(0:18)** Hit "Find Destinations." Let the spinner run — say "LangGraph pipeline firing."
5. **(0:25)** Results page loads. Point out: package types at the top (Balanced / Safest / Budget).
6. **(0:35)** Scroll to the Georgia card. Point to visa chip: "Medium — E-visa available." Point to score bars: "Security 82%, Scenery 91%."
7. **(0:50)** Click Refine. The tradeoff panel opens. Answer "Yes" to the safety question. Cards re-rank.
8. **(1:05)** Click into package detail. Click "Check trip alerts" — select "Flight disruption." Submit.
9. **(1:20)** Toast appears: "Alert created." Click "Send to my email." Toast: "Email sent." Done.
10. **(1:30)** Return to the deck. Say "Questions?"

---

## Timing overview

| Section | Time |
|---|---|
| Slides 1–3 | 3 min |
| Slide 4 (patterns) | 1.5 min |
| Slide 5 narration | 1 min |
| Live demo | 1.5–2 min |
| Slide 6 | 1 min |
| **Total** | **~9 min** |
| Q&A buffer | 1–2 min |

If you're running short, skip the live demo and just show the score bar on slide 5. The engineering slides carry the argument.

---

## Common Q&A prep

**Q: How accurate is the visa data?**
A: "For the MVP it's seeded manually for common passport-destination pairs, enriched with Tavily live search. Every card shows a confidence level — we don't hide the uncertainty. Live visa API integration is the first item on the roadmap."

**Q: Can it handle multiple users?**
A: "The backend is stateless — each request carries a UUID. With Supabase connected, it's multi-tenant by design. Row Level Security is already in the schema."

**Q: Why LangGraph instead of a simple API chain?**
A: "LangGraph gives us typed state that flows between nodes, conditional edges (we can short-circuit the pipeline if filtering returns too few candidates), and a clear boundary between each node's responsibility. Debugging is straightforward — each node logs its output."

**Q: Does it run without Claude?**
A: "Yes. No ANTHROPIC_API_KEY means the synthesis node returns a deterministic text copy — readable, honest, just not as fluent. The scoring, filtering, and visa nodes are fully deterministic regardless."
