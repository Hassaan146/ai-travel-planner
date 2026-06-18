"use client";

import { useSearchParams } from "next/navigation";
import type { ReactNode } from "react";
import { use, useEffect, useMemo, useState } from "react";
import { ArrowLeft, BadgeCheck, BellRing, CircleDollarSign, Hotel, Mail, Plane, ShieldCheck, Star } from "lucide-react";
import Link from "next/link";

import { ScoreBar } from "@/components/ScoreBar";
import { TripAlertPanel } from "@/components/TripAlertPanel";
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
    setStatus("Sending email...");
    const response = await sendConfirmationEmail(email, pkg.id);
    setStatus(response.status === "failed" ? response.error_message : `Email ${response.status}.`);
  }

  if (!pkg) {
    return (
      <main className="grid min-h-screen place-items-center bg-gray-50 text-[#202A36]">
        <div className="rounded-3xl bg-white p-8 shadow-[0_24px_70px_rgba(32,42,54,0.12)]">Loading package...</div>
      </main>
    );
  }

  const scores = Object.entries(pkg.score_breakdown) as [string, number][];
  const costLocal = Object.entries(pkg.cost_breakdown_local || {}) as [string, number][];
  const costUsd = pkg.cost_breakdown_usd || {};

  return (
    <main className="min-h-screen bg-gray-50 text-gray-900">
      <section
        className="relative min-h-[58vh] bg-cover bg-center px-6 py-8 text-white md:px-10 lg:px-16"
        style={{ backgroundImage: `url(${imageMap[pkg.country] || imageMap.Georgia})` }}
      >
        <div className="absolute inset-0 bg-gradient-to-t from-[#202A36] via-[#202A36]/65 to-[#202A36]/20" />
        <div className="relative mx-auto flex max-w-7xl items-center justify-between">
          <Link href={requestId ? `/results/${requestId}` : "/"} className="inline-flex items-center gap-2 rounded-full bg-white/10 px-4 py-2 text-sm font-semibold backdrop-blur transition-colors hover:bg-white/20">
            <ArrowLeft size={16} />
            Back to cards
          </Link>
          <p className="text-2xl font-semibold">SkyElite</p>
        </div>
        <div className="relative mx-auto mt-24 max-w-7xl">
          <p className="text-sm font-semibold uppercase text-white/60">{pkg.package_type}</p>
          <h1 className="mt-3 max-w-4xl text-5xl font-semibold leading-none md:text-7xl">{pkg.destination_name}</h1>
          <p className="mt-4 text-lg text-white/75">
            {pkg.country} / {pkg.continent} / {(pkg.total_score / 10).toFixed(1)} out of 10
          </p>
        </div>
      </section>

      <section className="mx-auto -mt-14 grid max-w-7xl gap-6 px-6 pb-16 md:px-8 lg:grid-cols-[1.1fr_0.9fr]">
        <div className="space-y-6">
          <Panel title="Personalized overview" icon={<BadgeCheck />}>
            <p className="text-lg leading-8 text-gray-700">{pkg.why_it_matches}</p>
            <div className="grid gap-3 md:grid-cols-3">
              <Metric label="Visa eligibility" value={`${pkg.score_breakdown.visa_ease}%`} />
              <Metric label="Flight availability" value={`${pkg.score_breakdown.flight_affordability}%`} />
              <Metric label="Hotel availability" value={`${pkg.score_breakdown.hotel_availability}%`} />
            </div>
          </Panel>

          <Panel title="Readable trip breakdown" icon={<Plane />}>
            <div className="grid gap-4 md:grid-cols-2">
              <InfoBlock title="Why this option works" body="The card balances your selected interests with safety, hotel supply, visa friction, and budget practicality." />
              <InfoBlock title="Main compromise" body={pkg.main_tradeoff} />
              <InfoBlock title="Best months" body={pkg.best_months.join(", ")} />
              <InfoBlock title="Confidence" body={`${pkg.confidence_level} confidence based on ${pkg.sources.length} source packet(s).`} />
              <InfoBlock title="Visa feasibility" body={pkg.visa_notes || `${pkg.visa_feasibility} — verify entry rules before booking.`} />
              <InfoBlock title="Data freshness" body={pkg.freshness || `${pkg.data_origin} data.`} />
            </div>
          </Panel>

          <Panel title="Sources and validation" icon={<ShieldCheck />}>
            <div className="grid gap-3">
              {pkg.sources.map((source: any) => (
                <div key={source.url} className="rounded-2xl border border-gray-200 bg-gray-50 p-4 text-sm">
                  <p className="font-semibold text-[#202A36]">{source.title}</p>
                  <p className="mt-2 leading-6 text-gray-600">{source.summary}</p>
                  <p className="mt-2 break-all text-xs text-gray-400">{source.url}</p>
                </div>
              ))}
            </div>
          </Panel>
        </div>

        <aside className="space-y-6">
          <Panel title="Total rating" icon={<Star />}>
            <p className="text-7xl font-semibold text-[#202A36]">{(pkg.total_score / 10).toFixed(1)}</p>
            <p className="text-sm text-gray-500">out of 10 overall package fit</p>
          </Panel>

          <Panel title="Local currency estimate" icon={<CircleDollarSign />}>
            <p className="text-3xl font-semibold text-[#202A36]">
              {pkg.local_currency} {pkg.local_budget_min?.toLocaleString()} - {pkg.local_budget_max?.toLocaleString()}
            </p>
            <p className="mt-1 text-sm text-gray-500">
              USD {pkg.estimated_budget_min} - {pkg.estimated_budget_max}
            </p>
            <div className="mt-5 grid gap-3">
              {costLocal.map(([label, value]) => (
                <div key={label} className="flex items-center justify-between rounded-2xl bg-gray-50 px-4 py-3 text-sm">
                  <span className="capitalize text-gray-600">{label.replaceAll("_", " ")}</span>
                  <span className="font-semibold text-[#202A36]">
                    {pkg.local_currency} {value.toLocaleString()} / USD {costUsd[label]?.toLocaleString()}
                  </span>
                </div>
              ))}
            </div>
          </Panel>

          <Panel title="Score matrix" icon={<Hotel />}>
            <div className="grid gap-3">
              {scores.map(([label, value]) => (
                <ScoreBar key={label} label={label.replaceAll("_", " ")} value={value} />
              ))}
            </div>
          </Panel>

          <Panel title="Email this package" icon={<Mail />}>
            <div className="flex gap-2">
              <input
                value={email}
                onChange={(event) => setEmail(event.target.value)}
                type="email"
                placeholder="you@example.com"
                className="input-premium min-w-0 flex-1"
              />
              <button onClick={sendEmail} className="rounded-full bg-[#202A36] px-5 py-3 text-sm font-semibold text-white transition-colors hover:bg-[#1a2229]">
                Send
              </button>
            </div>
            {status ? <p className="mt-3 text-sm text-gray-600">{status}</p> : null}
          </Panel>

          <Panel title="Trip disruption check" icon={<BellRing />}>
            <p className="mb-4 text-sm text-gray-500">
              Simulate a flight or hotel disruption for this saved trip. Creates an alert and can email it to you.
            </p>
            <TripAlertPanel recommendationId={pkg.id} />
          </Panel>
        </aside>
      </section>
    </main>
  );
}

function Panel({ title, icon, children }: { title: string; icon: ReactNode; children: ReactNode }) {
  return (
    <div className="rounded-3xl border border-gray-200 bg-white p-5 shadow-[0_24px_70px_rgba(32,42,54,0.10)] md:p-6">
      <div className="mb-5 flex items-center gap-3">
        <div className="grid h-10 w-10 place-items-center rounded-full bg-gray-100 text-[#202A36]">{icon}</div>
        <h2 className="text-xl font-semibold text-[#202A36]">{title}</h2>
      </div>
      {children}
    </div>
  );
}

function Metric({ label, value }: { label: string; value: string }) {
  return (
    <div className="rounded-2xl bg-gray-50 p-4">
      <p className="text-xs font-semibold uppercase text-gray-500">{label}</p>
      <p className="mt-2 text-2xl font-semibold text-[#202A36]">{value}</p>
    </div>
  );
}

function InfoBlock({ title, body }: { title: string; body: string }) {
  return (
    <div className="rounded-2xl border border-gray-200 bg-gray-50 p-4">
      <p className="font-semibold text-[#202A36]">{title}</p>
      <p className="mt-2 text-sm leading-6 text-gray-600">{body}</p>
    </div>
  );
}
