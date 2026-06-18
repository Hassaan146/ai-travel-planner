"use client";

import {
  ArrowRight,
  Check,
  ClipboardList,
  Loader2,
  Plane,
  SlidersHorizontal,
  Sparkles
} from "lucide-react";
import type { ReactNode } from "react";
import { FormEvent, useState } from "react";
import { useRouter } from "next/navigation";

import { PremiumNav } from "@/components/PremiumNav";
import { createTravelRequest, runRecommendations } from "@/lib/api";
import { readTripDraft, writeTripDraft } from "@/lib/tripDraft";

const continents = ["Asia", "Europe", "Africa", "North America", "South America", "Oceania"];
const categories = [
  "cold_areas",
  "waterfalls",
  "deserts",
  "beaches",
  "mountains",
  "historic",
  "religious",
  "culture",
  "nature",
  "luxury",
  "food"
];
const priorities = [
  "security",
  "budget_fit",
  "visa_ease",
  "hotel_availability",
  "flight_affordability",
  "hospitality"
];
const tripTypes = [
  "Family package",
  "Luxury escape",
  "Religious journey",
  "Historic route",
  "Adventure trip",
  "Nature retreat"
];
const suggestionGroups = [
  "halal food nearby",
  "family-safe hotels",
  "waterfalls and mountains",
  "cold weather",
  "low walking",
  "premium hotel",
  "less racism risk",
  "shorter flights",
  "religious places",
  "historic old city"
];

export default function RequirementsPage() {
  const router = useRouter();
  const [selectedContinents, setSelectedContinents] = useState<string[]>(["Asia"]);
  const [selectedCategories, setSelectedCategories] = useState<string[]>([
    "historic",
    "religious",
    "mountains"
  ]);
  const [loading, setLoading] = useState(false);
  const [transitioning, setTransitioning] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setLoading(true);
    setError(null);
    const form = new FormData(event.currentTarget);
    const draft = readTripDraft();
    const priorityWeights = Object.fromEntries(
      priorities.map((priority, index) => [
        priority,
        Number(form.get(priority) || priorities.length - index)
      ])
    );

    const payload: Record<string, unknown> = {
      ...draft,
      preferred_continents: selectedContinents,
      interests: selectedCategories,
      travel_style: String(form.get("travel_style") || "Family package"),
      accommodation_preference: String(
        form.get("accommodation_preference") || "4-star balanced hotel"
      ),
      food_preference: String(form.get("food_preference") || "Halal friendly"),
      accessibility_needs: String(form.get("accessibility_needs") || "") || undefined,
      special_requirements: String(form.get("special_requirements") || "") || undefined,
      priority_weights: priorityWeights
    };
    writeTripDraft(payload);

    try {
      const request = await createTravelRequest({
        email: payload.email as string | undefined,
        passport_country: String(payload.passport_country || "Pakistan"),
        visa_country: String(payload.visa_country || payload.passport_country || "Pakistan"),
        start_date: payload.start_date as string | undefined,
        end_date: payload.end_date as string | undefined,
        total_people: Number(payload.total_people || 1),
        male_count: Number(payload.male_count || 1),
        female_count: Number(payload.female_count || 0),
        child_count: Number(payload.child_count || 0),
        budget_min: Number(payload.budget_min || 1000),
        budget_max: Number(payload.budget_max || 2200),
        budget_currency: "USD",
        local_currency: String(payload.local_currency || "PKR"),
        budget_flexibility: String(payload.budget_flexibility || "plus_10") as "plus_10",
        preferred_continents: selectedContinents,
        interests: selectedCategories,
        travel_style: String(payload.travel_style || "Family package"),
        accommodation_preference: String(
          payload.accommodation_preference || "4-star balanced hotel"
        ),
        food_preference: String(payload.food_preference || "Halal friendly"),
        accessibility_needs: payload.accessibility_needs as string | undefined,
        special_requirements: payload.special_requirements as string | undefined,
        priority_weights: priorityWeights,
        travel_month: payload.travel_month as string | undefined
      });
      await runRecommendations(request.id);
      setTransitioning(true);
      window.setTimeout(() => router.push(`/results/${request.id}`), 900);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not generate response");
      setLoading(false);
    }
  }

  return (
    <main className="min-h-screen text-white">
      {transitioning ? <PlaneTransition /> : null}
      <PremiumNav />

      <section className="mx-auto max-w-7xl px-6 pb-16 pt-8 md:px-8">
        <span className="pill reveal" style={{ animationDelay: "60ms" }}>
          Requirements
        </span>
        <h1
          className="reveal mt-6 max-w-4xl font-display text-5xl font-700 leading-[0.98] tracking-tight md:text-7xl"
          style={{ animationDelay: "120ms" }}
        >
          Tell the AI what kind of
          <br />
          <span className="shimmer-text">trip feels right.</span>
        </h1>
        <p
          className="reveal mt-5 max-w-2xl text-lg leading-8 text-muted"
          style={{ animationDelay: "200ms" }}
        >
          Dropdowns keep the AI grounded. Checkboxes make keyword matching reliable. Text boxes
          capture personal details that structured fields cannot.
        </p>

        <form onSubmit={submit} className="mt-10 grid gap-5 lg:grid-cols-[0.9fr_1.1fr]">
          {/* Structured requirements */}
          <Panel title="Structured requirements" icon={<ClipboardList />} delay={260}>
            <Field label="Trip type">
              <select
                name="travel_style"
                defaultValue="Family package"
                className="input-premium"
              >
                {tripTypes.map((type) => (
                  <option key={type}>{type}</option>
                ))}
              </select>
            </Field>
            <Field label="Accommodation preference">
              <select
                name="accommodation_preference"
                defaultValue="4-star balanced hotel"
                className="input-premium"
              >
                <option>Budget clean hotel</option>
                <option>4-star balanced hotel</option>
                <option>5-star luxury hotel</option>
                <option>Apartment or family suite</option>
                <option>Resort stay</option>
              </select>
            </Field>
            <Field label="Food preference">
              <select
                name="food_preference"
                defaultValue="Halal friendly"
                className="input-premium"
              >
                <option>No preference</option>
                <option>Halal friendly</option>
                <option>Vegetarian friendly</option>
                <option>Local cuisine focus</option>
                <option>International food access</option>
              </select>
            </Field>
            <Field label="Accessibility or comfort">
              <input
                name="accessibility_needs"
                placeholder="Low walking, stroller friendly, elderly support"
                className="input-premium"
              />
            </Field>
          </Panel>

          {/* Categories, suggestions & AI priority */}
          <Panel
            title="Categories, suggestions, and AI priority"
            icon={<Sparkles />}
            delay={320}
          >
            <Field label="Preferred continents" asDiv>
              <ToggleGrid
                options={continents}
                selected={selectedContinents}
                onChange={setSelectedContinents}
                ariaLabel="Select preferred continents"
              />
            </Field>
            <Field label="Requirement checkboxes" asDiv>
              <ToggleGrid
                options={categories}
                selected={selectedCategories}
                onChange={setSelectedCategories}
                ariaLabel="Select travel interest categories"
              />
            </Field>
            <Field label="Smart suggestions" asDiv>
              <div className="flex flex-wrap gap-2" role="list" aria-label="Suggested travel preferences">
                {suggestionGroups.map((suggestion) => (
                  <span
                    key={suggestion}
                    role="listitem"
                    className="pill text-xs"
                  >
                    {suggestion}
                  </span>
                ))}
              </div>
            </Field>
            <label className="grid gap-2">
              <span className="text-sm font-semibold text-muted">
                Write all custom requirements
              </span>
              <textarea
                name="special_requirements"
                rows={4}
                placeholder="Example: I want cold weather, religious places, family-safe hotels, good hospitality, halal food, and low-risk areas."
                className="input-premium resize-none"
              />
            </label>
          </Panel>

          {/* Priority sliders */}
          <div
            className="glass-strong glass-card reveal lg:col-span-2 p-6 md:p-8"
            style={{ animationDelay: "380ms" }}
          >
            <div className="grid gap-8 lg:grid-cols-[0.75fr_1.25fr]">
              <div>
                <div className="grid h-11 w-11 place-items-center rounded-2xl bg-white/8 text-accent mb-5">
                  <SlidersHorizontal size={20} aria-hidden="true" />
                </div>
                <h2 className="font-display text-3xl font-700">Rank the compromise.</h2>
                <p className="mt-3 text-sm leading-6 text-muted">
                  These sliders decide whether the AI favors safety, budget, visa ease, hotel
                  comfort, flight availability, or hospitality.
                </p>
              </div>
              <div className="grid gap-4 md:grid-cols-2">
                {priorities.map((priority, index) => (
                  <label key={priority} className="grid gap-2 text-sm">
                    <span className="capitalize text-muted">
                      {priority.replaceAll("_", " ")}
                    </span>
                    <input
                      name={priority}
                      type="range"
                      min="1"
                      max="10"
                      defaultValue={10 - index}
                    />
                  </label>
                ))}
              </div>
            </div>
          </div>

          {/* Error */}
          {error ? (
            <p
              role="alert"
              aria-live="assertive"
              className="lg:col-span-2 rounded-2xl bg-rose-400/10 px-4 py-3 text-sm text-rose-400 ring-1 ring-rose-400/20"
            >
              {error}
            </p>
          ) : null}

          {/* Submit bar */}
          <div
            className="glass-card glass-hi reveal lg:col-span-2 flex flex-col justify-between gap-4 p-5 md:flex-row md:items-center"
            style={{ animationDelay: "440ms" }}
          >
            <div>
              <p className="font-display font-600 text-white">Generate premium response cards</p>
              <p className="text-sm text-muted">
                Expected MVP time: seconds locally. Live web validation can take longer when API
                keys are enabled.
              </p>
            </div>
            <button
              type="submit"
              disabled={loading}
              aria-busy={loading}
              className="btn-primary disabled:opacity-60"
            >
              {loading ? (
                <Loader2 className="animate-spin" size={18} aria-hidden="true" />
              ) : (
                <ArrowRight size={18} aria-hidden="true" />
              )}
              {loading ? "Generating response" : "Generate response"}
            </button>
          </div>
        </form>
      </section>
    </main>
  );
}

function PlaneTransition() {
  return (
    <div className="fixed inset-0 z-50 grid place-items-center bg-black/60 backdrop-blur-md">
      <Plane className="plane-fly text-white" size={72} />
    </div>
  );
}

function Panel({
  title,
  icon,
  children,
  delay = 0
}: {
  title: string;
  icon: ReactNode;
  children: ReactNode;
  delay?: number;
}) {
  return (
    <div
      className="glass-strong glass-card reveal p-6"
      style={{ animationDelay: `${delay}ms` }}
    >
      <div className="mb-5 flex items-center gap-3">
        <div className="grid h-10 w-10 place-items-center rounded-2xl bg-white/8 text-accent">
          {icon}
        </div>
        <h2 className="font-display text-xl font-600 text-white">{title}</h2>
      </div>
      <div className="grid gap-4">{children}</div>
    </div>
  );
}

function Field({
  label,
  children,
  asDiv
}: {
  label: string;
  children: ReactNode;
  asDiv?: boolean;
}) {
  if (asDiv) {
    return (
      <div className="grid gap-2">
        <p className="text-sm font-semibold text-muted">{label}</p>
        {children}
      </div>
    );
  }
  return (
    <label className="grid gap-2">
      <span className="text-sm font-semibold text-muted">{label}</span>
      {children}
    </label>
  );
}

function ToggleGrid({
  options,
  selected,
  onChange,
  ariaLabel
}: {
  options: string[];
  selected: string[];
  onChange: (next: string[]) => void;
  ariaLabel?: string;
}) {
  return (
    <div className="flex flex-wrap gap-2" role="group" aria-label={ariaLabel}>
      {options.map((option) => {
        const active = selected.includes(option);
        return (
          <button
            type="button"
            key={option}
            onClick={() =>
              onChange(
                active
                  ? selected.filter((item) => item !== option)
                  : [...selected, option]
              )
            }
            aria-pressed={active}
            className={`rounded-full border px-3 py-2 text-sm capitalize transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent/60 focus-visible:ring-offset-1 focus-visible:ring-offset-transparent ${
              active
                ? "border-accent/60 bg-accent/15 text-accent"
                : "border-white/15 bg-white/5 text-muted hover:bg-white/10 hover:text-white"
            }`}
          >
            {active ? (
              <Check className="mr-1 inline" size={14} aria-hidden="true" />
            ) : null}
            {option.replaceAll("_", " ")}
          </button>
        );
      })}
    </div>
  );
}