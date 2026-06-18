"use client";

import {
  CalendarDays,
  Check,
  ChevronRight,
  CircleDollarSign,
  Compass,
  Hotel,
  LayoutDashboard,
  LogIn,
  LogOut,
  Menu,
  Plane,
  Settings,
  ShieldCheck,
  Sparkles,
  Star,
  Users,
  X
} from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import type { ReactNode } from "react";
import { FormEvent, useMemo, useState } from "react";

import { ApiError, createTravelRequest, runRecommendations } from "@/lib/api";
import { useAuth } from "@/lib/auth";
import { writeTripDraft } from "@/lib/tripDraft";
import { TransitionLink } from "@/components/TransitionLink";
import { PrivateJetScene } from "@/components/PrivateJetScene";

const heroVideo =
  "https://d8j0ntlcm91z4.cloudfront.net/user_38xzZboKViGWJOttwIXH07lWA1P/hf_20260328_091828_e240eb17-6edc-4129-ad9d-98678e3fd238.mp4";

const continents = ["Asia", "Europe", "Africa", "North America", "South America", "Oceania"];
const interests = [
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

const rates: Record<string, number> = {
  USD: 1,
  PKR: 278,
  INR: 84,
  AED: 3.67,
  SAR: 3.75,
  EUR: 0.92,
  GBP: 0.78
};

const travelTypes = ["Family package", "Luxury escape", "Religious journey", "Historic route", "Adventure trip", "Nature retreat"];
const requirementSuggestions = [
  "near mosque or halal food",
  "cold weather preferred",
  "waterfalls and mountains",
  "family-safe hotels",
  "low walking intensity",
  "premium hotel only"
];

const navLinks = [
  { label: "Dashboard", href: "/dashboard" },
  { label: "Plan a trip", href: "/dashboard/requirements" },
  { label: "Pricing", href: "/plans" },
  { label: "For business", href: "/business" },
  { label: "Reviews", href: "/reviews" }
];

export default function HomePage() {
  const router = useRouter();
  const { user, logout } = useAuth();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [selectedContinents, setSelectedContinents] = useState<string[]>(["Asia"]);
  const [selectedInterests, setSelectedInterests] = useState<string[]>(["historic", "religious", "mountains"]);
  const [localCurrency, setLocalCurrency] = useState("PKR");
  const [localAmount, setLocalAmount] = useState(600000);
  const [loading, setLoading] = useState(false);
  const [transitioning, setTransitioning] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const convertedUsd = useMemo(() => {
    return Math.max(0, Math.round(localAmount / (rates[localCurrency] || 1)));
  }, [localAmount, localCurrency]);

  async function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError(null);

    if (!user) {
      const form = new FormData(event.currentTarget);
      writeTripDraft({
        passport_country: String(form.get("passport_country") || "Pakistan"),
        visa_country: String(form.get("visa_country") || "Pakistan"),
        start_date: String(form.get("start_date") || ""),
        end_date: String(form.get("end_date") || ""),
        total_people: Number(form.get("total_people") || 1),
        male_count: Number(form.get("male_count") || 1),
        female_count: Number(form.get("female_count") || 0),
        child_count: Number(form.get("child_count") || 0),
        budget_min: Number(form.get("budget_min") || Math.round(convertedUsd * 0.75)),
        budget_max: Number(form.get("budget_max") || convertedUsd),
        local_currency: localCurrency,
        preferred_continents: selectedContinents,
        interests: selectedInterests,
        travel_style: String(form.get("travel_style") || ""),
        accommodation_preference: String(form.get("accommodation_preference") || ""),
        food_preference: String(form.get("food_preference") || ""),
        accessibility_needs: String(form.get("accessibility_needs") || ""),
        special_requirements: String(form.get("special_requirements") || ""),
        travel_month: String(form.get("travel_month") || ""),
        budget_flexibility: String(form.get("budget_flexibility") || "plus_10")
      });
      router.push("/login");
      return;
    }

    setLoading(true);

    const form = new FormData(event.currentTarget);
    const priorityWeights = Object.fromEntries(
      priorities.map((priority, index) => [priority, Number(form.get(priority) || (priorities.length - index))])
    );

    try {
      const request = await createTravelRequest({
        email: String(form.get("email") || "") || undefined,
        passport_country: String(form.get("passport_country") || "Pakistan"),
        visa_country: String(form.get("visa_country") || form.get("passport_country") || "Pakistan"),
        start_date: String(form.get("start_date") || "") || undefined,
        end_date: String(form.get("end_date") || "") || undefined,
        total_people: Number(form.get("total_people") || 1),
        male_count: Number(form.get("male_count") || 1),
        female_count: Number(form.get("female_count") || 0),
        child_count: Number(form.get("child_count") || 0),
        budget_min: Number(form.get("budget_min") || Math.round(convertedUsd * 0.75)),
        budget_max: Number(form.get("budget_max") || convertedUsd),
        budget_currency: "USD",
        local_currency: localCurrency,
        budget_flexibility: String(form.get("budget_flexibility") || "plus_10") as "plus_10",
        preferred_continents: selectedContinents,
        interests: selectedInterests,
        travel_style: String(form.get("travel_style") || "") || undefined,
        accommodation_preference: String(form.get("accommodation_preference") || "") || undefined,
        food_preference: String(form.get("food_preference") || "") || undefined,
        accessibility_needs: String(form.get("accessibility_needs") || "") || undefined,
        special_requirements: String(form.get("special_requirements") || "") || undefined,
        priority_weights: priorityWeights,
        travel_month: String(form.get("travel_month") || "") || undefined
      });
      await runRecommendations(request.id);
      setTransitioning(true);
      window.setTimeout(() => router.push(`/results/${request.id}`), 950);
    } catch (err) {
      if (err instanceof ApiError) {
        if (err.status === 401) {
          router.push("/login");
          return;
        }
        if (err.status === 402) {
          router.push("/plans");
          return;
        }
        setError(err.message);
      } else {
        setError(err instanceof Error ? err.message : "Something went wrong");
      }
      setLoading(false);
    }
  }

  return (
    <main className="min-h-screen bg-gray-50 text-gray-900">
      {transitioning ? <PlaneTransition /> : null}

      {/* ── Hero ── */}
      <section id="start" className="relative h-screen overflow-hidden">
        <video
          className="absolute inset-0 h-full w-full object-cover"
          autoPlay
          muted
          loop
          playsInline
          src={heroVideo}
        >
          <source src={heroVideo} type="video/mp4" />
        </video>
        {/* subtle light overlay for text legibility */}
        <div className="absolute inset-0 bg-white/25" />
        {/* Hovering jet (stays in place — no left-to-right fly-across) */}
        <PrivateJetScene />

        <div className="relative flex h-full flex-col">
          {/* ── Nav ── */}
          <nav className="mx-auto flex w-full max-w-7xl items-center justify-between px-8 py-6">
            <Link href="/" className="text-2xl font-semibold text-gray-900">
              SkyElite
            </Link>

            {/* Desktop nav links */}
            <div className="hidden items-center gap-8 md:flex">
              {navLinks.map((item) => (
                <Link
                  key={item.href}
                  href={item.href}
                  className="text-sm font-medium text-gray-900 transition-colors hover:text-gray-700"
                >
                  {item.label}
                </Link>
              ))}
            </div>

            {/* Desktop auth controls */}
            <div className="hidden items-center gap-3 md:flex">
              {user ? (
                <>
                  {user.role === "admin" && (
                    <Link
                      href="/admin"
                      className="flex items-center gap-1.5 rounded-full border border-gray-300 px-4 py-2 text-sm font-medium text-gray-700 transition-colors hover:bg-gray-100"
                    >
                      <Settings size={15} />
                      Admin
                    </Link>
                  )}
                  <Link
                    href="/account"
                    className="flex items-center gap-1.5 rounded-full border border-gray-300 px-4 py-2 text-sm font-medium text-gray-700 transition-colors hover:bg-gray-100"
                  >
                    <LayoutDashboard size={15} />
                    Account
                  </Link>
                  <button
                    type="button"
                    onClick={logout}
                    className="flex items-center gap-1.5 rounded-full bg-gray-100 px-4 py-2 text-sm font-medium text-gray-700 transition-colors hover:bg-gray-200"
                  >
                    <LogOut size={15} />
                    Log out
                  </button>
                </>
              ) : (
                <>
                  <Link
                    href="/login"
                    className="flex items-center gap-1.5 rounded-full border border-gray-300 px-4 py-2 text-sm font-medium text-gray-700 transition-colors hover:bg-gray-100"
                  >
                    <LogIn size={15} />
                    Log in
                  </Link>
                  <Link
                    href="/register"
                    className="rounded-full bg-[#202A36] px-4 py-2 text-sm font-medium text-white transition-colors hover:bg-[#1a2229]"
                  >
                    Sign up
                  </Link>
                </>
              )}
            </div>

            {/* Mobile hamburger */}
            <button
              type="button"
              className="rounded-full bg-white/80 p-2 text-gray-900 shadow-sm backdrop-blur transition-colors hover:bg-white md:hidden"
              onClick={() => setMobileMenuOpen((v) => !v)}
              aria-label="Toggle menu"
            >
              {mobileMenuOpen ? <X size={22} /> : <Menu size={22} />}
            </button>
          </nav>

          {/* Mobile dropdown */}
          {mobileMenuOpen && (
            <div className="absolute right-8 top-20 z-20 w-64 rounded-2xl bg-white/95 p-3 shadow-2xl backdrop-blur md:hidden">
              {navLinks.map((item) => (
                <Link
                  key={item.href}
                  href={item.href}
                  className="block rounded-xl px-4 py-3 text-sm font-medium text-gray-900 transition-colors hover:bg-gray-100"
                  onClick={() => setMobileMenuOpen(false)}
                >
                  {item.label}
                </Link>
              ))}
              <div className="my-2 border-t border-gray-200" />
              {user ? (
                <>
                  {user.role === "admin" && (
                    <Link
                      href="/admin"
                      className="block rounded-xl px-4 py-3 text-sm font-medium text-gray-900 transition-colors hover:bg-gray-100"
                      onClick={() => setMobileMenuOpen(false)}
                    >
                      Admin
                    </Link>
                  )}
                  <Link
                    href="/account"
                    className="block rounded-xl px-4 py-3 text-sm font-medium text-gray-900 transition-colors hover:bg-gray-100"
                    onClick={() => setMobileMenuOpen(false)}
                  >
                    Account
                  </Link>
                  <button
                    type="button"
                    onClick={() => { logout(); setMobileMenuOpen(false); }}
                    className="block w-full rounded-xl px-4 py-3 text-left text-sm font-medium text-gray-900 transition-colors hover:bg-gray-100"
                  >
                    Log out
                  </button>
                </>
              ) : (
                <>
                  <Link
                    href="/login"
                    className="block rounded-xl px-4 py-3 text-sm font-medium text-gray-900 transition-colors hover:bg-gray-100"
                    onClick={() => setMobileMenuOpen(false)}
                  >
                    Log in
                  </Link>
                  <Link
                    href="/register"
                    className="block rounded-xl px-4 py-3 text-sm font-medium text-gray-900 transition-colors hover:bg-gray-100"
                    onClick={() => setMobileMenuOpen(false)}
                  >
                    Sign up
                  </Link>
                </>
              )}
            </div>
          )}

          {/* Hero content */}
          <div className="flex flex-1 items-center justify-center px-6 text-center">
            <div className="-mt-20 max-w-5xl">
              <p className="mb-4 text-sm font-semibold uppercase tracking-wider text-gray-600">PRIVATE JETS</p>
              <h1 className="text-6xl font-normal leading-none tracking-tighter text-gray-500 md:text-7xl lg:text-8xl">
                Premium.
              </h1>
              <h2 className="-mt-3 text-6xl font-normal leading-none tracking-tighter text-[#202A36] md:text-7xl lg:text-8xl">
                Accessible.
              </h2>
              <p className="mx-auto mb-6 mt-6 max-w-2xl text-lg text-gray-600 md:text-xl">
                Your dedication deserves recognition.
              </p>
              <div className="flex justify-center gap-4">
                <a
                  href="#story"
                  className="rounded-full bg-gray-300 px-6 py-2.5 font-medium text-gray-800 transition-colors hover:bg-gray-400"
                >
                  Discover
                </a>
                <TransitionLink
                  href={user ? "/dashboard/requirements" : "/login"}
                  className="rounded-full bg-[#202A36] px-6 py-2.5 font-medium text-white transition-colors hover:bg-[#1a2229]"
                >
                  Book Now
                </TransitionLink>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* ── Story / How it works ── */}
      <section id="story" className="mx-auto grid max-w-7xl gap-6 px-6 py-20 md:grid-cols-[0.9fr_1.1fr] md:px-8">
        <div>
          <p className="text-sm font-semibold uppercase text-gray-500">Story</p>
          <h2 className="mt-3 text-4xl font-semibold leading-tight text-[#202A36] md:text-5xl">
            Private-travel polish for everyday trip decisions.
          </h2>
        </div>
        <div className="grid gap-4 md:grid-cols-3">
          <ValueCard icon={<Compass />} title="Tell us essentials" body="Passport, visa context, dates, people, budget, and local currency." />
          <ValueCard icon={<Sparkles />} title="Shape the trip" body="Pick travel type, continents, categories, comfort rules, and special needs." />
          <ValueCard icon={<ShieldCheck />} title="Compare options" body="Ranked cards show safety, visa ease, hotels, flights, reviews, and cost." />
        </div>
      </section>

      {/* ── Intake form ── */}
      <form onSubmit={onSubmit}>
        <section id="essentials" className="border-y border-gray-200 bg-white">
          <div className="mx-auto max-w-7xl px-6 py-16 md:px-8">
            <SectionHeader eyebrow="Essentials" title="Start with the facts that decide feasibility." />
            <div className="mt-8 grid gap-5 lg:grid-cols-3">
              <Panel title="Identity and timing" icon={<CalendarDays />}>
                <Field label="Email for confirmation">
                  <input name="email" type="email" placeholder="you@example.com" className="input-premium" />
                </Field>
                <Field label="Passport country">
                  <input name="passport_country" defaultValue="Pakistan" className="input-premium" />
                </Field>
                <Field label="Visa/passport eligibility country">
                  <input name="visa_country" defaultValue="Pakistan" className="input-premium" />
                </Field>
                <div className="grid gap-3 md:grid-cols-2">
                  <Field label="Start date">
                    <input name="start_date" type="date" className="input-premium" />
                  </Field>
                  <Field label="End date">
                    <input name="end_date" type="date" className="input-premium" />
                  </Field>
                </div>
              </Panel>

              <Panel title="People and family mix" icon={<Users />}>
                <Field label="Total people">
                  <input name="total_people" type="number" defaultValue={1} min={1} className="input-premium" />
                </Field>
                <div className="grid grid-cols-3 gap-3">
                  <Field label="Male">
                    <input name="male_count" type="number" defaultValue={1} min={0} className="input-premium" />
                  </Field>
                  <Field label="Female">
                    <input name="female_count" type="number" defaultValue={0} min={0} className="input-premium" />
                  </Field>
                  <Field label="Child">
                    <input name="child_count" type="number" defaultValue={0} min={0} className="input-premium" />
                  </Field>
                </div>
                <Field label="Travel month">
                  <input name="travel_month" placeholder="September" className="input-premium" />
                </Field>
                <Field label="Budget flexibility">
                  <select name="budget_flexibility" defaultValue="plus_10" className="input-premium">
                    <option value="strict">Strict</option>
                    <option value="plus_10">Stretch 10%</option>
                    <option value="plus_20">Stretch 20%</option>
                    <option value="flexible">Flexible if value is strong</option>
                  </select>
                </Field>
              </Panel>

              <Panel title="Budget and converter" icon={<CircleDollarSign />}>
                <div className="grid grid-cols-[1fr_120px] gap-3">
                  <Field label="Local amount">
                    <input
                      type="number"
                      value={localAmount}
                      onChange={(e) => setLocalAmount(Number(e.target.value || 0))}
                      className="input-premium"
                    />
                  </Field>
                  <Field label="Currency">
                    <select value={localCurrency} onChange={(e) => setLocalCurrency(e.target.value)} className="input-premium">
                      {Object.keys(rates).map((c) => (
                        <option key={c}>{c}</option>
                      ))}
                    </select>
                  </Field>
                </div>
                <div className="rounded-2xl bg-gray-50 p-4">
                  <p className="text-sm text-gray-500">Estimated international budget</p>
                  <p className="mt-1 text-3xl font-semibold text-[#202A36]">${convertedUsd.toLocaleString()}</p>
                  <p className="mt-2 text-xs text-gray-500">Use this as a quick converter before final live FX validation.</p>
                </div>
                <div className="grid gap-3 md:grid-cols-2">
                  <Field label="Budget min USD">
                    <input name="budget_min" type="number" defaultValue={Math.round(convertedUsd * 0.75)} className="input-premium" />
                  </Field>
                  <Field label="Budget max USD">
                    <input name="budget_max" type="number" defaultValue={convertedUsd} className="input-premium" />
                  </Field>
                </div>
              </Panel>
            </div>
          </div>
        </section>

        <section id="benefits" className="mx-auto max-w-7xl px-6 py-16 md:px-8">
          <SectionHeader eyebrow="Requirements" title="Control the experience before the AI ranks destinations." />
          <div className="mt-8 grid gap-5 lg:grid-cols-[0.9fr_1.1fr]">
            <Panel title="Structured preferences" icon={<Hotel />}>
              <Field label="Trip type">
                <select name="travel_style" defaultValue="Family package" className="input-premium">
                  {travelTypes.map((t) => (
                    <option key={t}>{t}</option>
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
              <Field label="Accessibility or comfort needs">
                <input name="accessibility_needs" placeholder="Low walking, stroller friendly, elderly support" className="input-premium" />
              </Field>
            </Panel>

            <Panel title="Categories and priorities" icon={<Sparkles />}>
              <Field label="Preferred continents">
                <ToggleGrid options={continents} selected={selectedContinents} onChange={setSelectedContinents} />
              </Field>
              <Field label="Travel categories">
                <ToggleGrid options={interests} selected={selectedInterests} onChange={setSelectedInterests} />
              </Field>
              <Field label="Requirement suggestions">
                <div className="flex flex-wrap gap-2">
                  {requirementSuggestions.map((s) => (
                    <button
                      type="button"
                      key={s}
                      className="rounded-full border border-gray-200 px-3 py-2 text-xs text-gray-700 transition-colors hover:bg-gray-100"
                    >
                      {s}
                    </button>
                  ))}
                </div>
              </Field>
              <Field label="Write anything important">
                <textarea
                  name="special_requirements"
                  rows={4}
                  placeholder="Example: I want cold weather, religious places, safe family hotels, halal food, and low-risk areas."
                  className="input-premium resize-none"
                />
              </Field>
            </Panel>
          </div>

          <div id="rates" className="mt-8 rounded-3xl bg-[#202A36] p-6 text-white md:p-8">
            <div className="grid gap-8 lg:grid-cols-[0.8fr_1.2fr]">
              <div>
                <p className="text-sm font-semibold uppercase text-white/55">Ranking logic</p>
                <h3 className="mt-3 text-3xl font-semibold">Give the AI your compromise rules.</h3>
                <p className="mt-3 text-white/65">Higher weights push the recommendation engine toward that kind of destination.</p>
              </div>
              <div className="grid gap-4 md:grid-cols-2">
                {priorities.map((p, i) => (
                  <label key={p} className="grid gap-2 text-sm">
                    <span className="capitalize text-white/85">{p.replaceAll("_", " ")}</span>
                    <input name={p} type="range" min="1" max="10" defaultValue={10 - i} />
                  </label>
                ))}
              </div>
            </div>
          </div>

          {error && (
            <p className="mt-6 rounded-2xl bg-red-50 px-4 py-3 text-sm text-red-700">{error}</p>
          )}

          <div className="mt-8 flex flex-col items-center justify-between gap-4 rounded-3xl border border-gray-200 bg-white p-5 shadow-[0_24px_70px_rgba(32,42,54,0.10)] md:flex-row">
            <div>
              <p className="font-semibold text-[#202A36]">
                {user ? "Generate premium recommendation cards" : "Sign in to generate recommendations"}
              </p>
              <p className="text-sm text-gray-500">
                {user
                  ? "Expected response time: under a minute in MVP mode, with live research added when keys are configured."
                  : "Your draft will be saved — you can complete planning after signing in."}
              </p>
            </div>
            <button
              type="submit"
              disabled={loading}
              className="inline-flex items-center gap-2 rounded-full bg-[#202A36] px-5 py-3 font-medium text-white transition-colors hover:bg-[#1a2229] disabled:cursor-not-allowed disabled:opacity-60"
            >
              {loading ? "Preparing route..." : user ? "Generate response" : "Continue to sign in"}
              <ChevronRight size={18} />
            </button>
          </div>
        </section>
      </form>

      {/* ── Reviews ── */}
      <section id="reviews" className="border-t border-gray-200 bg-white">
        <div className="mx-auto max-w-7xl px-6 py-16 md:px-8">
          <SectionHeader eyebrow="Reviews" title="Designed to feel decisive, not overwhelming." />
          <div className="mt-8 grid gap-5 md:grid-cols-3">
            <ReviewCard name="Ayesha" text="The score cards made the safest family option obvious." />
            <ReviewCard name="Hamza" text="Currency breakdown in local money is exactly what travel planning needs." />
            <ReviewCard name="Sara" text="The detail view reads like a concierge plan, not an essay." />
          </div>
        </div>
      </section>

      {/* ── Footer ── */}
      <footer className="border-t border-gray-200 bg-white">
        <div className="mx-auto max-w-7xl px-6 py-12 md:px-8">
          <div className="grid gap-10 md:grid-cols-[1.5fr_1fr_1fr_1fr]">
            {/* Brand */}
            <div>
              <Link href="/" className="text-xl font-semibold text-gray-900">
                SkyElite
              </Link>
              <p className="mt-3 text-sm leading-6 text-gray-500">
                Premium AI-powered travel planning. Your dedication deserves recognition.
              </p>
            </div>

            {/* Navigate */}
            <div>
              <p className="mb-4 text-xs font-semibold uppercase tracking-wider text-gray-400">Navigate</p>
              <ul className="grid gap-2.5">
                {navLinks.map((item) => (
                  <li key={item.href}>
                    <Link href={item.href} className="text-sm text-gray-600 transition-colors hover:text-gray-900">
                      {item.label}
                    </Link>
                  </li>
                ))}
              </ul>
            </div>

            {/* Account */}
            <div>
              <p className="mb-4 text-xs font-semibold uppercase tracking-wider text-gray-400">Account</p>
              <ul className="grid gap-2.5">
                {user ? (
                  <>
                    <li>
                      <Link href="/account" className="text-sm text-gray-600 transition-colors hover:text-gray-900">
                        Account
                      </Link>
                    </li>
                    {user.role === "admin" && (
                      <li>
                        <Link href="/admin" className="text-sm text-gray-600 transition-colors hover:text-gray-900">
                          Admin
                        </Link>
                      </li>
                    )}
                    <li>
                      <button
                        type="button"
                        onClick={logout}
                        className="text-sm text-gray-600 transition-colors hover:text-gray-900"
                      >
                        Log out
                      </button>
                    </li>
                  </>
                ) : (
                  <>
                    <li>
                      <Link href="/login" className="text-sm text-gray-600 transition-colors hover:text-gray-900">
                        Log in
                      </Link>
                    </li>
                    <li>
                      <Link href="/register" className="text-sm text-gray-600 transition-colors hover:text-gray-900">
                        Sign up
                      </Link>
                    </li>
                  </>
                )}
              </ul>
            </div>

            {/* Legal / misc */}
            <div>
              <p className="mb-4 text-xs font-semibold uppercase tracking-wider text-gray-400">More</p>
              <ul className="grid gap-2.5">
                <li>
                  <Link href="/plans" className="text-sm text-gray-600 transition-colors hover:text-gray-900">
                    Pricing
                  </Link>
                </li>
                <li>
                  <Link href="/business" className="text-sm text-gray-600 transition-colors hover:text-gray-900">
                    For business
                  </Link>
                </li>
                <li>
                  <Link href="/reviews" className="text-sm text-gray-600 transition-colors hover:text-gray-900">
                    Reviews
                  </Link>
                </li>
              </ul>
            </div>
          </div>

          <div className="mt-10 flex flex-col items-center justify-between gap-4 border-t border-gray-100 pt-8 md:flex-row">
            <p className="text-xs text-gray-400">© {new Date().getFullYear()} SkyElite. All rights reserved.</p>
            <p className="text-xs text-gray-400">Premium AI travel planning</p>
          </div>
        </div>
      </footer>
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

function SectionHeader({ eyebrow, title }: { eyebrow: string; title: string }) {
  return (
    <div className="max-w-3xl">
      <p className="text-sm font-semibold uppercase text-gray-500">{eyebrow}</p>
      <h2 className="mt-3 text-4xl font-semibold leading-tight text-[#202A36] md:text-5xl">{title}</h2>
    </div>
  );
}

function Panel({ title, icon, children }: { title: string; icon: ReactNode; children: ReactNode }) {
  return (
    <div className="rounded-3xl border border-gray-200 bg-white p-5 shadow-[0_24px_70px_rgba(32,42,54,0.08)]">
      <div className="mb-5 flex items-center gap-3">
        <div className="grid h-10 w-10 place-items-center rounded-full bg-gray-100 text-[#202A36]">{icon}</div>
        <h3 className="text-lg font-semibold text-[#202A36]">{title}</h3>
      </div>
      <div className="grid gap-4">{children}</div>
    </div>
  );
}

function Field({ label, children }: { label: string; children: ReactNode }) {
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
  onChange
}: {
  options: string[];
  selected: string[];
  onChange: (next: string[]) => void;
}) {
  return (
    <div className="flex flex-wrap gap-2">
      {options.map((option) => {
        const active = selected.includes(option);
        return (
          <button
            type="button"
            key={option}
            onClick={() => onChange(active ? selected.filter((item) => item !== option) : [...selected, option])}
            className={`rounded-full border px-3 py-2 text-sm capitalize transition-colors ${
              active ? "border-[#202A36] bg-[#202A36] text-white" : "border-gray-200 bg-gray-50 text-gray-700 hover:bg-gray-100"
            }`}
          >
            {option.replaceAll("_", " ")}
          </button>
        );
      })}
    </div>
  );
}

function ValueCard({ icon, title, body }: { icon: ReactNode; title: string; body: string }) {
  return (
    <div className="rounded-3xl border border-gray-200 bg-white p-5 shadow-[0_24px_70px_rgba(32,42,54,0.08)]">
      <div className="mb-5 grid h-10 w-10 place-items-center rounded-full bg-gray-100 text-[#202A36]">{icon}</div>
      <h3 className="font-semibold text-[#202A36]">{title}</h3>
      <p className="mt-2 text-sm leading-6 text-gray-600">{body}</p>
    </div>
  );
}

function ReviewCard({ name, text }: { name: string; text: string }) {
  return (
    <div className="rounded-3xl border border-gray-200 bg-gray-50 p-5">
      <div className="mb-4 flex gap-1 text-[#202A36]">
        {Array.from({ length: 5 }).map((_, index) => (
          <Star key={index} size={18} fill="currentColor" />
        ))}
      </div>
      <p className="text-gray-700">{text}</p>
      <div className="mt-5 flex items-center gap-2 text-sm font-semibold text-[#202A36]">
        <Check size={16} />
        {name}
      </div>
    </div>
  );
}