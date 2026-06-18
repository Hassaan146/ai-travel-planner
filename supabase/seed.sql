-- =============================================================================
-- AI Travel Planner — Seed Data
-- Run order: (3) after schema.sql and policies.sql
-- Upserts all 6 destinations from backend/app/data/destinations.json.
-- Safe to re-run: ON CONFLICT (id) DO UPDATE.
-- =============================================================================

insert into public.destinations (
  id,
  country,
  city_or_region,
  continent,
  tags,
  budget_tier,
  estimated_budget_min,
  estimated_budget_max,
  baseline_safety_score,
  baseline_hospitality_score,
  baseline_hotel_score,
  baseline_scenery_score,
  baseline_visa_ease_score,
  baseline_flight_score,
  baseline_review_score,
  baseline_weather_score,
  baseline_discrimination_score,
  best_months,
  notes
) values

-- 1. Georgia
(
  'georgia-tbilisi-kazbegi',
  'Georgia',
  'Tbilisi and Kazbegi',
  'Asia',
  '["cold_areas","mountains","historic","religious","nature","food"]'::jsonb,
  'mid',
  1200,
  2200,
  78, 83, 82, 92, 72, 70, 84, 80, 74,
  '["May","June","September","October"]'::jsonb,
  'Strong value for mountain scenery, Orthodox religious sites, food, and history.'
),

-- 2. Turkey
(
  'turkey-istanbul-cappadocia',
  'Turkey',
  'Istanbul and Cappadocia',
  'Asia',
  '["historic","religious","architecture","food","deserts","culture"]'::jsonb,
  'mid',
  1500,
  2600,
  72, 80, 86, 88, 68, 76, 87, 78, 72,
  '["April","May","September","October"]'::jsonb,
  'High cultural density with strong hotel supply and memorable landscapes.'
),

-- 3. Azerbaijan
(
  'azerbaijan-baku-gabala',
  'Azerbaijan',
  'Baku and Gabala',
  'Asia',
  '["historic","mountains","cold_areas","architecture","food","family"]'::jsonb,
  'budget_mid',
  1000,
  1900,
  76, 78, 80, 82, 74, 73, 79, 77, 73,
  '["April","May","September","December"]'::jsonb,
  'Good value for city architecture, mountain side trips, and manageable trip planning.'
),

-- 4. Morocco
(
  'morocco-marrakech-atlas',
  'Morocco',
  'Marrakech and Atlas Mountains',
  'Africa',
  '["deserts","historic","culture","markets","mountains","architecture"]'::jsonb,
  'mid',
  1700,
  3000,
  70, 79, 81, 90, 66, 65, 83, 76, 68,
  '["March","April","October","November"]'::jsonb,
  'Strong desert, markets, old city, and mountain contrast.'
),

-- 5. Malaysia
(
  'malaysia-kuala-lumpur-langkawi',
  'Malaysia',
  'Kuala Lumpur and Langkawi',
  'Asia',
  '["beaches","food","family","nature","luxury","culture"]'::jsonb,
  'mid',
  1600,
  2800,
  82, 84, 88, 84, 78, 72, 86, 74, 77,
  '["January","February","June","July"]'::jsonb,
  'Balanced destination for hotels, food, beaches, city access, and family trips.'
),

-- 6. Uzbekistan
(
  'uzbekistan-samarkand-bukhara',
  'Uzbekistan',
  'Samarkand and Bukhara',
  'Asia',
  '["historic","religious","architecture","culture","markets"]'::jsonb,
  'budget_mid',
  900,
  1800,
  79, 81, 75, 78, 76, 68, 80, 73, 75,
  '["April","May","September","October"]'::jsonb,
  'Excellent for Islamic architecture, Silk Road history, and lower-budget cultural travel.'
)

on conflict (id) do update set
  country                       = excluded.country,
  city_or_region                = excluded.city_or_region,
  continent                     = excluded.continent,
  tags                          = excluded.tags,
  budget_tier                   = excluded.budget_tier,
  estimated_budget_min          = excluded.estimated_budget_min,
  estimated_budget_max          = excluded.estimated_budget_max,
  baseline_safety_score         = excluded.baseline_safety_score,
  baseline_hospitality_score    = excluded.baseline_hospitality_score,
  baseline_hotel_score          = excluded.baseline_hotel_score,
  baseline_scenery_score        = excluded.baseline_scenery_score,
  baseline_visa_ease_score      = excluded.baseline_visa_ease_score,
  baseline_flight_score         = excluded.baseline_flight_score,
  baseline_review_score         = excluded.baseline_review_score,
  baseline_weather_score        = excluded.baseline_weather_score,
  baseline_discrimination_score = excluded.baseline_discrimination_score,
  best_months                   = excluded.best_months,
  notes                         = excluded.notes,
  updated_at                    = now();
