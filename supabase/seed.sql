insert into public.destinations (
  id, country, city_or_region, continent, tags, budget_tier,
  estimated_budget_min, estimated_budget_max,
  baseline_safety_score, baseline_hospitality_score, baseline_hotel_score,
  baseline_scenery_score, baseline_visa_ease_score, baseline_flight_score,
  baseline_review_score, baseline_weather_score, baseline_discrimination_score,
  best_months, notes
) values
(
  'georgia-tbilisi-kazbegi', 'Georgia', 'Tbilisi and Kazbegi', 'Asia',
  '["cold_areas","mountains","historic","religious","nature","food"]', 'mid',
  1200, 2200, 78, 83, 82, 92, 72, 70, 84, 80, 74,
  '["May","June","September","October"]',
  'Strong value for mountain scenery, Orthodox religious sites, food, and history.'
),
(
  'turkey-istanbul-cappadocia', 'Turkey', 'Istanbul and Cappadocia', 'Asia',
  '["historic","religious","architecture","food","deserts","culture"]', 'mid',
  1500, 2600, 72, 80, 86, 88, 68, 76, 87, 78, 72,
  '["April","May","September","October"]',
  'High cultural density with strong hotel supply and memorable landscapes.'
),
(
  'azerbaijan-baku-gabala', 'Azerbaijan', 'Baku and Gabala', 'Asia',
  '["historic","mountains","cold_areas","architecture","food","family"]', 'budget_mid',
  1000, 1900, 76, 78, 80, 82, 74, 73, 79, 77, 73,
  '["April","May","September","December"]',
  'Good value for city architecture, mountain side trips, and manageable trip planning.'
)
on conflict (id) do update set
  notes = excluded.notes,
  updated_at = now();

