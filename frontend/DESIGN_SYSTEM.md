# Frontend Design System — "Celestial Atlas" (glass morphism)

All pages EXCEPT the landing page (`app/page.tsx`) are **transparent glass panels** floating
over a shared **live 3D background** (mounted globally in `app/layout.tsx` via
`components/LiveBackground.tsx`). Do NOT add another background or canvas. Do NOT set opaque
page backgrounds — let the 3D background show through.

## The #1 rule
Convert every page from the OLD light theme to the dark glass theme:
- REMOVE: `bg-gray-50`, `bg-white`, `bg-gray-100`, `text-gray-900`, `text-[#202A36]`, dark-on-light cards, `shadow-[0_24px...]` light shadows.
- REPLACE page wrappers `min-h-screen bg-gray-50 text-gray-900` → `min-h-screen text-white` (no bg).
- REPLACE white cards → `glass-card glass-hi p-6` (or `glass-strong` for dense forms/tables).

## Tokens (already global in globals.css + tailwind.config.ts)
- Text: `text-white` (headings/strong), `text-muted` (#9fb0c9 secondary), `text-faint` (#6b7a96 tertiary).
- Accents (Tailwind colors): `accent` (#5eead4 teal), `accent2` (#7c9cff periwinkle), `gold` (#e8c477). Use e.g. `text-accent`, `bg-accent`, `ring-accent/40`.
- Fonts: headings → add `font-display`; numeric weights `font-600`, `font-700`, `font-800` are enabled.

## Glass utility classes (use these, don't reinvent)
- `.glass` / `.glass-strong` — base panels (strong = more opaque, for forms/tables/data readability).
- `.glass-card` — panel + radius(1.5rem) + shadow. Add `.glass-hi` for the subtle top light edge.
- `.glass-nav` — for bars. `.pill`, `.pill-accent`, `.pill-gold` — badges/chips.
- `.btn-primary` (teal gradient CTA) and `.btn-ghost` (outline glass) — primary actions.
- `.input-premium` — already restyled to glass; keep using it for inputs/selects/textareas.
- `.score-track` + `.score-fill` — already restyled; keep for score bars.
- `.reveal` (fade-up; stagger with inline `style={{ animationDelay: "Nms" }}`), `.floaty`, `.shimmer-text`.

## Navigation
Every non-landing page should render `<PremiumNav />` (already glass + full routing + auth-aware)
at the top instead of any old bespoke nav/header. Remove old "SkyElite" headers; the nav wordmark
is "AI Travel Planner".

## Readability rules (important)
- On glass, use `text-white`/`text-muted`. Never dark text.
- For DENSE content (forms, admin tables, billing history, score matrices) prefer `.glass-strong`
  so text stays legible over the moving background.
- Keep color semantics: confidence/status greens `text-[--ok]` use `text-accent`/emerald, amber `text-gold`/amber, red `text-rose-400`. Badges via `.pill`.
- Maintain accessibility already added (aria-labels, focus-visible, reduced-motion) — don't remove it.

## Motion
- Add a staggered `.reveal` entrance to the main sections/cards (animation-delay 60–120ms steps).
- Hover lifts: `hover:-translate-y-1 transition-transform`. Keep it tasteful, not noisy.

## Cohesion target
Match the landing page (`app/page.tsx`) and `PremiumNav` vibe: deep celestial, glass cards with
`glass-hi` edge, teal/gold accents, Bricolage Grotesque display headings. When in doubt, open
`app/page.tsx` and mirror its components (SectionHead, RouteCard, pills, buttons).
