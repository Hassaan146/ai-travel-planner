-- =============================================================================
-- AI Travel Planner — Seed Data
-- Run order: (3) after schema.sql and policies.sql
-- Upserts all 15 destinations from backend/app/data/destinations.json.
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
),

-- 7. Portugal (Europe)
(
  'portugal-lisbon-algarve',
  'Portugal',
  'Lisbon and Algarve',
  'Europe',
  '["beaches","historic","culture","food","architecture","nightlife"]'::jsonb,
  'mid',
  2000,
  3500,
  88, 85, 87, 86, 60, 72, 89, 85, 82,
  '["May","June","September","October"]'::jsonb,
  'One of Europe''s most accessible cities paired with stunning Atlantic coastline; welcoming and safe for most travellers.'
),

-- 8. Bosnia and Herzegovina (Europe)
(
  'bosnia-sarajevo-mostar',
  'Bosnia and Herzegovina',
  'Sarajevo and Mostar',
  'Europe',
  '["historic","religious","culture","architecture","food","mountains"]'::jsonb,
  'budget_mid',
  1100,
  2000,
  80, 84, 76, 83, 71, 65, 82, 78, 79,
  '["May","June","September","October"]'::jsonb,
  'Unique blend of Ottoman and Austro-Hungarian heritage; very affordable and deeply hospitable, with strong Muslim-friendly food scene.'
),

-- 9. Thailand (Asia)
(
  'thailand-bangkok-chiang-mai',
  'Thailand',
  'Bangkok and Chiang Mai',
  'Asia',
  '["culture","food","markets","religious","nature","nightlife","adventure"]'::jsonb,
  'budget_mid',
  1200,
  2400,
  76, 87, 88, 83, 80, 78, 88, 72, 76,
  '["November","December","January","February"]'::jsonb,
  'Exceptional street food, ornate temples, night markets, and jungle experiences at very competitive prices.'
),

-- 10. Japan (Asia)
(
  'japan-tokyo-kyoto',
  'Japan',
  'Tokyo and Kyoto',
  'Asia',
  '["culture","food","architecture","historic","nature","luxury","family"]'::jsonb,
  'premium',
  4500,
  7500,
  96, 90, 93, 92, 65, 74, 95, 82, 80,
  '["March","April","October","November"]'::jsonb,
  'Ultra-safe, impeccably clean, and packed with world-class food and cultural depth; cherry blossom and autumn foliage seasons are peak.'
),

-- 11. Indonesia / Bali (Asia)
(
  'indonesia-bali',
  'Indonesia',
  'Bali',
  'Asia',
  '["beaches","nature","religious","culture","adventure","luxury","food"]'::jsonb,
  'mid',
  1800,
  3200,
  78, 88, 90, 93, 82, 70, 90, 76, 78,
  '["May","June","July","August","September"]'::jsonb,
  'Volcanic scenery, rice terraces, Hindu temples, and world-class resort hospitality; visa-on-arrival for most passports.'
),

-- 12. Egypt (Africa)
(
  'egypt-cairo-luxor',
  'Egypt',
  'Cairo and Luxor',
  'Africa',
  '["historic","religious","culture","deserts","architecture","markets"]'::jsonb,
  'mid',
  1500,
  2800,
  66, 78, 80, 91, 82, 72, 84, 80, 70,
  '["October","November","February","March"]'::jsonb,
  'Home to some of the world''s most iconic ancient monuments; e-visa widely available, travel advisories apply for parts of the country.'
),

-- 13. New Zealand (Oceania)
(
  'new-zealand-queenstown-rotorua',
  'New Zealand',
  'Queenstown and Rotorua',
  'Oceania',
  '["adventure","nature","mountains","waterfalls","culture","luxury"]'::jsonb,
  'premium',
  5000,
  8500,
  93, 89, 87, 97, 62, 58, 93, 79, 87,
  '["December","January","February","March"]'::jsonb,
  'Jaw-dropping fjords, geothermal parks, bungee jumping, and Maori culture; long-haul flights add to the cost but the scenery is unrivalled.'
),

-- 14. Peru (South America)
(
  'peru-cusco-machu-picchu',
  'Peru',
  'Cusco and Machu Picchu',
  'South America',
  '["historic","mountains","adventure","nature","culture","waterfalls"]'::jsonb,
  'mid',
  2500,
  4200,
  64, 76, 78, 96, 72, 62, 89, 77, 72,
  '["May","June","July","August","September"]'::jsonb,
  'Inca citadels, Andean highlands, and Sacred Valley trekking; dry season is May-September and the best window for the Inca Trail.'
),

-- 15. Mexico (North America)
(
  'mexico-mexico-city-oaxaca',
  'Mexico',
  'Mexico City and Oaxaca',
  'North America',
  '["culture","food","historic","markets","architecture","nightlife","nature"]'::jsonb,
  'mid',
  2000,
  3800,
  62, 83, 84, 85, 78, 68, 87, 83, 74,
  '["October","November","March","April"]'::jsonb,
  'World-class cuisine, pre-Columbian ruins, vibrant markets, and colonial architecture; visa-free for most passports, stay alert in certain areas.'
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
