"use client";

import { ArrowRight, Check, ClipboardList, Loader2, Plane, Sparkles, SlidersHorizontal } from "lucide-react";
import type { ReactNode } from "react";
import { FormEvent, useState } from "react";
import { useRouter } from "next/navigation";

import { PremiumNav } from "@/components/PremiumNav";
import { ApiError, createTravelRequest, runRecommendations } from "@/lib/api";
import { useAuth } from "@/lib/auth";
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
const priorities = ["security", "budget_fit", "visa_ease", "hotel_availability", "flight_affordability", "hospitality"];
const tripTypes = ["Family package", "Luxury escape", "Religious journey", "Historic route", "Adventure trip", "Nature retreat"];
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
  const { user } = useAuth();
  const [selectedContinents, setSelectedContinents] = useState<string[]>(["Asia"]);
  const [selectedCategories, setSelectedCategories] = useState<string[]>(["historic", "religious", "mountains"]);
  const [loading, setLoading] = useState(false);
  const [transitioning, setTransitioning] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError(null);

    const form = new FormData(event.currentTarget);
    const draft = readTripDraft();
    const priorityWeights = Object.fromEntries(
      priorities.map((priority, index) => [priority, Number(form.get(priority) || (priorities.length - index))])
    );

    const payload: Record<string, unknown> = {
      ...draft,
      preferred_continents: selectedContinents,
      interests: selectedCategories,
      travel_style: String(form.get("travel_style") || "Family package"),
      accommodation_preference: String(form.get("accommodation_preference") || "4-star balanced hotel"),
      food_preference: String(form.get("food_preference") || "Halal friendly"),
      accessibility_needs: String(form.get("accessibility_needs") || "") || undefined,
      special_requirements: String(form.get("special_requirements") || "") || undefined,
      priority_weights: priorityWeights
    };

    // Auth-gate: save draft and redirect to login if not signed in
    if (!user) {
      writeTripDraft(payload);
      router.push("/login");
      return;
    }

    setLoading(true);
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
        accommodation_preference: String(payload.accommodation_preference || "4-star balanced hotel"),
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
      if (err instanceof ApiError) {
        if (err.status === 401) {
          writeTripDraft(payload);
          router.push("/login");
          return;
        }
        if (err.status === 402) {
          setError("Daily limit reached — upgrade to Pro to continue.");
          router.push("/plans");
          setLoading(false);
          return;
        }
        setError(err.message);
      } else {
        setError(err instanceof Error ? err.message : "Could not generate response");
      }
      setLoading(false);
    }
  }

  return (
    <main className="min-h-screen bg-gray-50 text-gray-900">
      {transitioning ? <PlaneTransition /> : null}
      <PremiumNav />
      <section className="mx-auto max-w-7xl px-8 pb-16 pt-8">
        <p className="text-sm font-semibold uppercase text-gray-500">Requirements</p>
        <h1 className="mt-3 max-w-4xl text-5xl font-semibold leading-none text-[#202A36] md:text-7xl">
          Tell the AI what kind of trip feels right.
        </h1>
        <p className="mt-5 max-w-2xl text-lg leading-8 text-gray-600">
          Dropdowns keep the AI grounded. Checkboxes make keyword matching reliable. Text boxes capture personal details that structured fields cannot.
        </p>

        <form onSubmit={submit} className="mt-10 grid gap-5 lg:grid-cols-[0.9fr_1.1fr]">
          <Panel title="Structured requirements" icon={<ClipboardList />}>
            <Field label="Trip type">
              <select name="travel_style" defaultValue="Family package" className="input-premium">
                {tripTypes.map((type) => (
                  <option key={type}>{type}</option>
                ))}
              </select>
            </Field>
            <Field label="Accommodation preference">
              <select name="accommodation_preference" defaultValue="4-star balanced hotel" className="input-premium">
                <option>Budget clean hotel</option>
                <option>4-star balanced hotel</option>
                <option>5-star luxury hotel</option>
                <option>Apartment or family suite</option>
                <option>Resort stay</option>
              </select>
            </Field>
            <Field label="Food preference">
              <select name="food_preference" defaultValue="Halal friendly" className="input-premium">
                <option>No preference</option>
                <option>Halal friendly</option>
                <option>Vegetarian friendly</option>
                <option>Local cuisine focus</option>
                <option>International food access</option>
              </select>
            </Field>
            <Field label="Accessibility or comfort">
              <input name="accessibility_needs" placeholder="Low walking, stroller friendly, elderly support" className="input-premium" />
            </Field>
          </Panel>

          <Panel title="Categories, suggestions, and AI priority" icon={<Sparkles />}>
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
                  <span key={suggestion} role="listitem" className="rounded-full border border-gray-200 bg-gray-50 px-3 py-2 text-xs text-gray-600">
                    {suggestion}
                  </span>
                ))}
              </div>
            </Field>
            <label className="grid gap-2">
              <span className="text-sm font-semibold text-gray-700">Write all custom requirements</span>
              <textarea
                name="special_requirements"
                rows={4}
                placeholder="Example: I want cold weather, religious places, family-safe hotels, good hospitality, halal food, and low-risk areas."
                className="input-premium resize-none"
              />
            </label>
          </Panel>

          <div className="lg:col-span-2 rounded-3xl bg-[#202A36] p-6 text-white md:p-8">
            <div className="grid gap-8 lg:grid-cols-[0.75fr_1.25fr]">
              <div>
                <SlidersHorizontal className="mb-5" aria-hidden="true" />
                <h2 className="text-3xl font-semibold">Rank the compromise.</h2>
                <p className="mt-3 text-sm leading-6 text-white/65">
                  These sliders decide whether the AI favors safety, budget, visa ease, hotel comfort, flight availability, or hospitality.
                </p>
              </div>
              <div className="grid gap-4 md:grid-cols-2">
                {priorities.map((priority, index) => (
                  <label key={priority} className="grid gap-2 text-sm">
                    <span className="capitalize text-white/85">{priority.replaceAll("_", " ")}</span>
                    <input name={priority} type="range" min="1" max="10" defaultValue={10 - index} />
                  </label>
                ))}
              </div>
            </div>
          </div>

          {error ? <p role="alert" aria-live="assertive" className="lg:col-span-2 rounded-2xl bg-red-50 px-4 py-3 text-sm text-red-700">{error}</p> : null}

          <div className="lg:col-span-2 flex flex-col justify-between gap-4 rounded-3xl border border-gray-200 bg-white p-5 shadow-[0_24px_70px_rgba(32,42,54,0.10)] md:flex-row md:items-center">
            <div>
              <p className="font-semibold text-[#202A36]">Generate premium response cards</p>
              <p className="text-sm text-gray-500">Expected MVP time: seconds locally. Live web validation can take longer when API keys are enabled.</p>
            </div>
            <button
              type="submit"
              disabled={loading}
              aria-busy={loading}
              className="inline-flex items-center justify-center gap-2 rounded-full bg-[#202A36] px-5 py-3 font-semibold text-white transition-colors hover:bg-[#1a2229] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#202A36] focus-visible:ring-offset-2 disabled:opacity-60 active:scale-95"
            >
              {loading ? <Loader2 className="animate-spin" size={18} aria-hidden="true" /> : <ArrowRight size={18} aria-hidden="true" />}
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
    <div className="fixed inset-0 z-50 grid place-items-center bg-[#202A36]/90 backdrop-blur-md">
      <Plane className="plane-fly text-white" size={72} />
    </div>
  );
}

function Panel({ title, icon, children }: { title: string; icon: ReactNode; children: ReactNode }) {
  return (
    <div className="rounded-3xl border border-gray-200 bg-white p-6 shadow-[0_24px_70px_rgba(32,42,54,0.08)]">
      <div className="mb-5 flex items-center gap-3">
        <div className="grid h-10 w-10 place-items-center rounded-full bg-gray-100 text-[#202A36]">{icon}</div>
        <h2 className="text-xl font-semibold text-[#202A36]">{title}</h2>
      </div>
      <div className="grid gap-4">{children}</div>
    </div>
  );
}

function Field({
  label,
  children,
  asDiv,
}: {
  label: string;
  children: ReactNode;
  asDiv?: boolean;
}) {
  if (asDiv) {
    return (
      <div className="grid gap-2">
        <p className="text-sm font-semibold text-gray-700">{label}</p>
        {children}
      </div>
    );
  }
  return (
    <label className="grid gap-2">
      <span className="text-sm font-semibold text-gray-700">{label}</span>
      {children}
    </label>
  );
}

function ToggleGrid({
  options,
  selected,
  onChange,
  ariaLabel,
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
            onClick={() => onChange(active ? selected.filter((item) => item !== option) : [...selected, option])}
            aria-pressed={active}
            className={`rounded-full border px-3 py-2 text-sm capitalize transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#202A36] focus-visible:ring-offset-1 ${
              active
                ? "border-[#202A36] bg-[#202A36] text-white"
                : "border-gray-200 bg-gray-50 text-gray-700 hover:bg-gray-100"
            }`}
          >
            {active ? <Check className="mr-1 inline" size={14} aria-hidden="true" /> : null}
            {option.replaceAll("_", " ")}
          </button>
        );
      })}
    </div>
  );
}
