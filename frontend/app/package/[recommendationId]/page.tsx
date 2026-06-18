"use client";

import { useSearchParams } from "next/navigation";
import type { ReactNode } from "react";
import { use, useEffect, useMemo, useState } from "react";
import {
  ArrowLeft,
  BadgeCheck,
  BellRing,
  CircleDollarSign,
  Hotel,
  Mail,
  Plane,
  ShieldCheck,
  Star,
  Send
} from "lucide-react";
import Link from "next/link";

import { ScoreBar } from "@/components/ScoreBar";
import { TripAlertPanel } from "@/components/TripAlertPanel";
import { PremiumNav } from "@/components/PremiumNav";
import { getRecommendations, sendConfirmationEmail } from "@/lib/api";

type PackagePageProps = {
  params: Promise<{ recommendationId: string }>;
};

const imageMap: Record<string, string> = {
  Georgia:
    "https://images.unsplash.com/photo-1565008576549-57569a49371d?auto=format&fit=crop&w=1600&q=80",
  Turkey:
    "https://images.unsplash.com/photo-1524231757912-21f4fe3a7200?auto=format&fit=crop&w=1600&q=80",
  Azerbaijan:
    "https://images.unsplash.com/photo-1608634193724-d9b79ce5caa0?auto=format&fit=crop&w=1600&q=80",
  Morocco:
    "https://images.unsplash.com/photo-1548018560-c7196548e84d?auto=format&fit=crop&w=1600&q=80",
  Malaysia:
    "https://images.unsplash.com/photo-1596422846543-75c6fc197f07?auto=format&fit=crop&w=1600&q=80",
  Uzbekistan:
    "https://images.unsplash.com/photo-1604419423689-16726b3d483a?auto=format&fit=crop&w=1600&q=80"
};

export default function PackagePage({ params }: PackagePageProps) {
  const { recommendationId } = use(params);
  const searchParams = useSearchParams();
  const requestId = searchParams.get("requestId");
  const [data, setData] = useState<any>(null);
  const [email, setEmail] = useState("");
  const [status, setStatus] = useState<string | null>(null);

  useEffect(() => {
    if (!requestId) return;
    getRecommendations(requestId).then(setData).catch(() => setStatus("Could not load package."));
  }, [requestId]);

  const pkg = useMemo(() => {
    return data?.packages?.find((item: any) => item.id === recommendationId);
  }, [data, recommendationId]);

  async function sendEmail() {
    if (!email || !pkg) return;
    setStatus("Sending email…");
    const response = await sendConfirmationEmail(email, pkg.id);
    setStatus(response.status === "failed" ? response.error_message : `Email ${response.status}.`);
  }

  if (!pkg) {
    return (
      <main className="min-h-screen text-white" aria-label="Loading package details">
        <PremiumNav />
        {/* Hero skeleton */}
        <section
          className="relative min-h-[52vh] animate-pulse bg-white/5 px-6 py-8 md:px-10 lg:px-16"
        >
          <div className="absolute inset-0 bg-gradient-to-t from-black/70 to-transparent" />
          <div className="relative mx-auto mt-24 max-w-7xl space-y-4">
            <div className="h-3 w-24 rounded-full bg-white/15" />
            <div className="h-14 w-2/3 rounded-2xl bg-white/15" />
            <div className="h-14 w-1/2 rounded-2xl bg-white/10" />
            <div className="h-5 w-48 rounded-full bg-white/10" />
          </div>
        </section>

        {/* Content skeleton */}
        <section className="mx-auto -mt-10 grid max-w-7xl gap-6 px-6 pb-16 md:px-8 lg:grid-cols-[1.1fr_0.9fr]">
          <div className="space-y-6">
            {[0, 1, 2].map((i) => (
              <div key={i} className="glass-card p-6 space-y-3">
                <div className="flex items-center gap-3">
                  <div className="h-10 w-10 animate-pulse rounded-full bg-white/10" />
                  <div className="h-5 w-40 animate-pulse rounded-full bg-white/10" />
                </div>
                <div className="h-4 w-full animate-pulse rounded-full bg-white/8" />
                <div className="h-4 w-5/6 animate-pulse rounded-full bg-white/8" />
                <div className="h-4 w-4/6 animate-pulse rounded-full bg-white/6" />
              </div>
            ))}
          </div>
          <aside className="space-y-6">
            {[0, 1, 2].map((i) => (
              <div key={i} className="glass-card p-6 space-y-3">
                <div className="flex items-center gap-3">
                  <div className="h-10 w-10 animate-pulse rounded-full bg-white/10" />
                  <div className="h-5 w-32 animate-pulse rounded-full bg-white/10" />
                </div>
                <div className="h-12 w-24 animate-pulse rounded-xl bg-white/10" />
                <div className="h-3 w-40 animate-pulse rounded-full bg-white/8" />
              </div>
            ))}
          </aside>
        </section>
      </main>
    );
  }

  const scores = Object.entries(pkg.score_breakdown) as [string, number][];
  const costLocal = Object.entries(pkg.cost_breakdown_local || {}) as [string, number][];
  const costUsd = pkg.cost_breakdown_usd || {};

  return (
    <main className="min-h-screen text-white">
      {/* ── Hero image section ── */}
      <section
        className="relative min-h-[58vh] bg-cover bg-center px-6 py-0 md:px-10 lg:px-16"
        style={{ backgroundImage: `url(${imageMap[pkg.country] || imageMap.Georgia})` }}
      >
        {/* Dark gradient so glass text reads perfectly */}
        <div className="absolute inset-0 bg-gradient-to-t from-black/85 via-black/40 to-black/20" />

        {/* Nav floats over the hero */}
        <div className="relative z-10">
          <PremiumNav />
        </div>

        {/* Back link */}
        <div className="relative mx-auto mt-4 max-w-7xl">
          <Link
            href={requestId ? `/results/${requestId}` : "/"}
            className="btn-ghost inline-flex px-4 py-2 text-sm"
            aria-label="Back to recommendation cards"
          >
            <ArrowLeft size={16} aria-hidden="true" />
            Back to cards
          </Link>
        </div>

        {/* Hero text */}
        <div className="relative mx-auto mt-12 max-w-7xl pb-24">
          <span className="pill reveal" style={{ animationDelay: "60ms" }}>
            {pkg.package_type}
          </span>
          <h1
            className="reveal mt-3 font-display text-5xl font-800 leading-none tracking-tight md:text-7xl"
            style={{ animationDelay: "120ms" }}
          >
            {pkg.destination_name}
          </h1>
          <p
            className="reveal mt-4 text-lg text-white/75"
            style={{ animationDelay: "180ms" }}
          >
            {pkg.country} / {pkg.continent} /{" "}
            <span className="text-accent font-600">{(pkg.total_score / 10).toFixed(1)} out of 10</span>
          </p>
        </div>
      </section>

      {/* ── Content grid ── */}
      <section className="mx-auto -mt-14 grid max-w-7xl gap-6 px-6 pb-16 md:px-8 lg:grid-cols-[1.1fr_0.9fr]">
        {/* Left column */}
        <div className="space-y-6">
          <Panel title="Personalized overview" icon={<BadgeCheck size={18} />} delay={60}>
            <p className="text-lg leading-8 text-muted">{pkg.why_it_matches}</p>
            <div className="grid gap-3 md:grid-cols-3">
              <Metric label="Visa eligibility" value={`${pkg.score_breakdown.visa_ease}%`} />
              <Metric label="Flight availability" value={`${pkg.score_breakdown.flight_affordability}%`} />
              <Metric label="Hotel availability" value={`${pkg.score_breakdown.hotel_availability}%`} />
            </div>
            {/* Honest-confidence fields */}
            <div className="mt-3 flex flex-wrap gap-2">
              <VisaChip value={pkg.visa_feasibility} />
              <span className="pill capitalize">{pkg.data_origin} data</span>
              {pkg.ai_generated ? (
                <span className="pill" style={{ color: "var(--accent-2)", borderColor: "rgba(124,156,255,0.3)", background: "rgba(124,156,255,0.08)" }}>
                  AI synthesis
                </span>
              ) : null}
              {pkg.requires_budget_stretch ? (
                <span className="pill" style={{ color: "#fb7185", borderColor: "rgba(251,113,133,0.3)", background: "rgba(251,113,133,0.1)" }}>
                  +{pkg.budget_overage_pct}% over budget
                </span>
              ) : null}
              {pkg.freshness ? <span className="pill text-faint">{pkg.freshness}</span> : null}
            </div>
          </Panel>

          <Panel title="Readable trip breakdown" icon={<Plane size={18} />} delay={120}>
            <div className="grid gap-4 md:grid-cols-2">
              <InfoBlock title="Why this option works" body="The card balances your selected interests with safety, hotel supply, visa friction, and budget practicality." />
              <InfoBlock title="Main compromise" body={pkg.main_tradeoff} />
              <InfoBlock title="Best months" body={pkg.best_months.join(", ")} />
              <InfoBlock title="Confidence" body={`${pkg.confidence_level} confidence based on ${pkg.sources.length} source packet(s).`} />
              <InfoBlock title="Visa feasibility" body={pkg.visa_notes || `${pkg.visa_feasibility} — verify entry rules before booking.`} />
              <InfoBlock title="Data freshness" body={pkg.freshness || `${pkg.data_origin} data.`} />
            </div>
          </Panel>

          <Panel title="Sources and validation" icon={<ShieldCheck size={18} />} delay={180}>
            <div className="grid gap-3">
              {pkg.sources.map((source: any) => (
                <div key={source.url} className="glass-strong rounded-2xl p-4 text-sm">
                  <p className="font-600 text-white">{source.title}</p>
                  <p className="mt-2 leading-6 text-muted">{source.summary}</p>
                  <p className="mt-2 break-all text-xs text-faint">{source.url}</p>
                </div>
              ))}
            </div>
          </Panel>
        </div>

        {/* Right aside */}
        <aside className="space-y-6">
          <Panel title="Total rating" icon={<Star size={18} />} delay={80}>
            <p className="font-display text-7xl font-800 shimmer-text">{(pkg.total_score / 10).toFixed(1)}</p>
            <p className="mt-1 text-sm text-muted">out of 10 overall package fit</p>
          </Panel>

          <Panel title="Local currency estimate" icon={<CircleDollarSign size={18} />} delay={140}>
            <p className="font-display text-3xl font-700 text-white">
              {pkg.local_currency} {pkg.local_budget_min?.toLocaleString()} &ndash; {pkg.local_budget_max?.toLocaleString()}
            </p>
            <p className="mt-1 text-sm text-muted">
              USD {pkg.estimated_budget_min} &ndash; {pkg.estimated_budget_max}
            </p>
            <div className="mt-5 grid gap-3">
              {costLocal.map(([label, value]) => (
                <div key={label} className="flex items-center justify-between glass rounded-2xl px-4 py-3 text-sm">
                  <span className="capitalize text-muted">{label.replaceAll("_", " ")}</span>
                  <span className="font-600 text-white">
                    {pkg.local_currency} {value.toLocaleString()} / USD {costUsd[label]?.toLocaleString()}
                  </span>
                </div>
              ))}
            </div>
          </Panel>

          <Panel title="Score matrix" icon={<Hotel size={18} />} delay={200}>
            <div className="grid gap-3">
              {scores.map(([label, value]) => (
                <ScoreBar key={label} label={label.replaceAll("_", " ")} value={value} />
              ))}
            </div>
          </Panel>

          <Panel title="Email this package" icon={<Mail size={18} />} delay={260}>
            <div className="flex gap-2">
              <label htmlFor="pkg-email" className="sr-only">Your email address</label>
              <input
                id="pkg-email"
                value={email}
                onChange={(event) => setEmail(event.target.value)}
                type="email"
                placeholder="you@example.com"
                className="input-premium min-w-0 flex-1"
                autoComplete="email"
              />
              <button
                onClick={sendEmail}
                aria-label="Send package details to email"
                className="btn-primary px-4 py-3 text-sm"
              >
                <Send size={15} aria-hidden="true" />
                Send
              </button>
            </div>
            {status ? (
              <p className="mt-3 text-sm text-muted" role="status" aria-live="polite">{status}</p>
            ) : null}
          </Panel>

          <Panel title="Trip disruption check" icon={<BellRing size={18} />} delay={320}>
            <p className="mb-4 text-sm text-muted">
              Simulate a flight or hotel disruption for this saved trip. Creates an alert and can email it to you.
            </p>
            <TripAlertPanel recommendationId={pkg.id} />
          </Panel>
        </aside>
      </section>
    </main>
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
      className="glass-card glass-hi reveal p-5 md:p-6"
      style={{ animationDelay: `${delay}ms` }}
    >
      <div className="mb-5 flex items-center gap-3">
        <div className="grid h-10 w-10 place-items-center rounded-full bg-white/10 text-accent">
          {icon}
        </div>
        <h2 className="font-display text-xl font-700 text-white">{title}</h2>
      </div>
      {children}
    </div>
  );
}

function Metric({ label, value }: { label: string; value: string }) {
  return (
    <div className="glass rounded-2xl p-4">
      <p className="text-xs font-600 uppercase tracking-wide text-faint">{label}</p>
      <p className="mt-2 font-display text-2xl font-700 text-white">{value}</p>
    </div>
  );
}

function InfoBlock({ title, body }: { title: string; body: string }) {
  return (
    <div className="glass rounded-2xl p-4">
      <p className="font-600 text-white">{title}</p>
      <p className="mt-2 text-sm leading-6 text-muted">{body}</p>
    </div>
  );
}

function VisaChip({ value }: { value: string }) {
  const normalized = (value || "").toLowerCase();
  let style: React.CSSProperties = { color: "var(--muted)", borderColor: "rgba(255,255,255,0.12)", background: "rgba(255,255,255,0.06)" };
  if (normalized === "visa-free" || normalized === "visa free" || normalized === "easy") {
    style = { color: "#4ade80", borderColor: "rgba(74,222,128,0.3)", background: "rgba(74,222,128,0.1)" };
  } else if (normalized === "moderate" || normalized === "on arrival") {
    style = { color: "#fbbf24", borderColor: "rgba(251,191,36,0.3)", background: "rgba(251,191,36,0.1)" };
  } else if (normalized === "hard" || normalized === "difficult" || normalized === "restricted") {
    style = { color: "#fb7185", borderColor: "rgba(251,113,133,0.3)", background: "rgba(251,113,133,0.1)" };
  }
  return (
    <span className="pill capitalize" style={style}>
      Visa: {value}
    </span>
  );
}