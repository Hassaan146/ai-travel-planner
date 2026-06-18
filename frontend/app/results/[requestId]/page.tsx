import Link from "next/link";
import { notFound } from "next/navigation";
import type { ReactNode } from "react";
import { ArrowUpRight, BadgeCheck, Plane, Search, ShieldCheck, Sparkles, Star } from "lucide-react";

import { ScoreBar } from "@/components/ScoreBar";
import { RefinePanel } from "@/components/RefinePanel";
import { PremiumNav } from "@/components/PremiumNav";
import { getRecommendations } from "@/lib/api";

type ResultsPageProps = {
  params: Promise<{ requestId: string }>;
};

const imageMap: Record<string, string> = {
  Georgia:
    "https://images.unsplash.com/photo-1565008576549-57569a49371d?auto=format&fit=crop&w=1200&q=80",
  Turkey:
    "https://images.unsplash.com/photo-1524231757912-21f4fe3a7200?auto=format&fit=crop&w=1200&q=80",
  Azerbaijan:
    "https://images.unsplash.com/photo-1608634193724-d9b79ce5caa0?auto=format&fit=crop&w=1200&q=80",
  Morocco:
    "https://images.unsplash.com/photo-1548018560-c7196548e84d?auto=format&fit=crop&w=1200&q=80",
  Malaysia:
    "https://images.unsplash.com/photo-1596422846543-75c6fc197f07?auto=format&fit=crop&w=1200&q=80",
  Uzbekistan:
    "https://images.unsplash.com/photo-1604419423689-16726b3d483a?auto=format&fit=crop&w=1200&q=80"
};

export default async function ResultsPage({ params }: ResultsPageProps) {
  const { requestId } = await params;
  let data: any;
  try {
    data = await getRecommendations(requestId);
  } catch (err: any) {
    if (err?.message?.toLowerCase().includes("not found")) {
      notFound();
    }
    throw err;
  }

  return (
    <main className="min-h-screen text-white">
      <PremiumNav />

      {/* ── Page header ── */}
      <header className="mx-auto max-w-7xl px-6 pb-2 pt-10 md:px-8">
        <div className="reveal" style={{ animationDelay: "60ms" }}>
          <span className="pill">
            <Sparkles size={11} className="text-accent" aria-hidden="true" />
            Recommendation deck
          </span>
        </div>
        <div className="mt-4 grid gap-6 lg:grid-cols-[1fr_380px] lg:items-end">
          <div>
            <h1
              className="reveal font-display text-4xl font-800 leading-none tracking-tight md:text-6xl"
              style={{ animationDelay: "120ms" }}
            >
              Ranked travel cards.
            </h1>
            <p
              className="reveal mt-4 max-w-2xl text-lg text-muted"
              style={{ animationDelay: "180ms" }}
            >
              Each option is scored for safety, budget fit, visa ease, hotel availability, flights,
              hospitality, and experience quality.
            </p>
          </div>
          <div className="reveal glass-card glass-hi p-5" style={{ animationDelay: "240ms" }}>
            <div className="flex items-center gap-3">
              <Plane size={18} className="text-accent2" aria-hidden="true" />
              <p className="font-display font-600 text-white">Readable response format</p>
            </div>
            <p className="mt-3 text-sm leading-6 text-muted">
              Open any card for sections, cost breakdowns, sources, tradeoffs, and local-currency estimates.
            </p>
          </div>
        </div>
      </header>

      {/* ── Results section ── */}
      <section className="mx-auto max-w-7xl px-6 py-8 md:px-8">
        {data.warnings?.length ? (
          <div
            role="alert"
            className="mb-6 rounded-2xl border border-amber-400/30 bg-amber-400/10 p-4 text-sm text-amber-300"
          >
            {data.warnings.join(" ")}
          </div>
        ) : null}

        {data.packages.length === 0 ? (
          <div className="glass-card glass-hi flex flex-col items-center justify-center py-20 px-6 text-center reveal">
            <div className="mb-5 grid h-16 w-16 place-items-center rounded-2xl bg-white/10 text-accent">
              <Search size={30} aria-hidden="true" />
            </div>
            <h2 className="font-display text-2xl font-700 text-white">No recommendations found</h2>
            <p className="mt-3 max-w-md text-muted">
              The AI could not find destination packages that match your requirements and budget.
              Try widening your budget range, selecting more continents, or relaxing some filters.
            </p>
            <Link
              href="/dashboard/requirements"
              className="btn-primary mt-8"
              aria-label="Start a new search"
            >
              <Search size={16} aria-hidden="true" />
              Start a new search
            </Link>
          </div>
        ) : (
          <div className="grid gap-6">
            {data.packages.map((pkg: any, index: number) => (
              <article
                key={pkg.id}
                className="glass-card glass-hi reveal overflow-hidden transition-transform duration-200 hover:-translate-y-0.5"
                style={{ animationDelay: `${index * 100}ms` }}
              >
                <div className="grid lg:grid-cols-[380px_1fr]">
                  {/* Destination image */}
                  <div
                    role="img"
                    aria-label={`Landscape photo of ${pkg.destination_name}`}
                    className="relative min-h-[260px] bg-cover bg-center"
                    style={{ backgroundImage: `url(${imageMap[pkg.country] || imageMap.Georgia})` }}
                  >
                    <div className="absolute inset-0 bg-gradient-to-t from-black/70 via-black/30 to-transparent" />
                    {/* Rank badge */}
                    <div className="absolute bottom-5 left-5 glass-strong rounded-2xl px-4 py-3">
                      <p className="text-xs font-600 uppercase tracking-wide text-faint">Rank {index + 1}</p>
                      <p className="font-display text-2xl font-700 text-white">{(pkg.total_score / 10).toFixed(1)}/10</p>
                    </div>
                  </div>

                  {/* Card body */}
                  <div className="p-5 md:p-7">
                    <div className="flex flex-col justify-between gap-4 md:flex-row">
                      <div className="min-w-0">
                        <p className="text-xs font-600 uppercase tracking-wide text-faint">{pkg.package_type}</p>
                        <h2 className="mt-1 font-display text-2xl font-700 text-white sm:text-3xl">
                          {pkg.destination_name}
                        </h2>
                        <p className="mt-1 text-sm text-muted">
                          {pkg.country} / {pkg.continent}
                          {" / "}
                          <ConfidenceBadge level={pkg.confidence_level} />
                        </p>
                        {/* Honest-confidence chips */}
                        <div className="mt-2 flex flex-wrap gap-2">
                          <VisaChip value={pkg.visa_feasibility} />
                          <span className="pill capitalize">
                            {pkg.data_origin} data
                          </span>
                          {pkg.requires_budget_stretch ? (
                            <span className="pill" style={{ color: "#fb7185", borderColor: "rgba(251,113,133,0.3)", background: "rgba(251,113,133,0.1)" }}>
                              +{pkg.budget_overage_pct}% over budget
                            </span>
                          ) : null}
                          {pkg.ai_generated ? (
                            <span className="pill" style={{ color: "var(--accent-2)", borderColor: "rgba(124,156,255,0.3)", background: "rgba(124,156,255,0.08)" }}>
                              AI synthesis
                            </span>
                          ) : null}
                          {pkg.freshness ? (
                            <span className="pill text-faint">{pkg.freshness}</span>
                          ) : null}
                        </div>
                      </div>

                      {/* Budget box */}
                      <div className="shrink-0 glass-strong rounded-2xl p-4 md:text-right">
                        <p className="text-xs text-muted">Estimated total</p>
                        <p className="font-display text-xl font-700 text-white">
                          {pkg.local_currency}{" "}
                          {pkg.local_budget_min?.toLocaleString()}&thinsp;&ndash;&thinsp;{pkg.local_budget_max?.toLocaleString()}
                        </p>
                        <p className="mt-1 text-xs text-faint">
                          USD {pkg.estimated_budget_min?.toLocaleString()}&thinsp;&ndash;&thinsp;{pkg.estimated_budget_max?.toLocaleString()}
                        </p>
                      </div>
                    </div>

                    <p className="mt-5 leading-7 text-muted">{pkg.why_it_matches}</p>

                    {/* Quick-score chips */}
                    <div className="mt-5 grid gap-3 sm:grid-cols-2 md:grid-cols-4">
                      <Chip icon={<BadgeCheck size={16} aria-hidden="true" />} label="Visa check" value={`${pkg.score_breakdown.visa_ease}%`} />
                      <Chip icon={<ShieldCheck size={16} aria-hidden="true" />} label="Security" value={`${pkg.score_breakdown.security}%`} />
                      <Chip icon={<Plane size={16} aria-hidden="true" />} label="Flights" value={`${pkg.score_breakdown.flight_affordability}%`} />
                      <Chip icon={<Star size={16} aria-hidden="true" />} label="Reviews" value={`${pkg.score_breakdown.review_quality}%`} />
                    </div>

                    {/* Score matrix */}
                    <div className="mt-6 grid gap-3 md:grid-cols-2">
                      <ScoreBar label="Security" value={pkg.score_breakdown.security} />
                      <ScoreBar label="Budget fit" value={pkg.score_breakdown.budget_fit} />
                      <ScoreBar label="Hotels" value={pkg.score_breakdown.hotel_availability} />
                      <ScoreBar label="Visa ease" value={pkg.score_breakdown.visa_ease} />
                      <ScoreBar label="Scenery match" value={pkg.score_breakdown.scenery_match} />
                      <ScoreBar label="Hospitality" value={pkg.score_breakdown.hospitality} />
                    </div>

                    {/* Tradeoff + CTA */}
                    <div className="mt-6 flex flex-col justify-between gap-4 glass-strong rounded-2xl p-4 md:flex-row md:items-center">
                      <div className="min-w-0">
                        <p className="font-display font-600 text-white">Main tradeoff</p>
                        <p className="mt-1 text-sm text-muted">{pkg.main_tradeoff}</p>
                      </div>
                      <Link
                        href={`/package/${pkg.id}?requestId=${requestId}`}
                        className="btn-primary shrink-0"
                        aria-label={`View full details for ${pkg.destination_name}`}
                      >
                        View detail
                        <ArrowUpRight size={16} aria-hidden="true" />
                      </Link>
                    </div>
                  </div>
                </div>
              </article>
            ))}
          </div>
        )}

        {data.packages.length > 0 ? (
          <RefinePanel recommendationId={data.packages[0].id} questions={data.tradeoff_questions} />
        ) : null}
      </section>
    </main>
  );
}

function Chip({ icon, label, value }: { icon: ReactNode; label: string; value: string }) {
  return (
    <div className="glass rounded-2xl p-3">
      <div className="flex items-center gap-2 text-muted">
        {icon}
        <span className="text-xs font-600 uppercase">{label}</span>
      </div>
      <p className="mt-2 font-display text-lg font-700 text-white">{value}</p>
    </div>
  );
}

function ConfidenceBadge({ level }: { level: string }) {
  const normalized = (level || "").toLowerCase();
  let color = "text-muted";
  if (normalized === "high") color = "font-600 text-emerald-400";
  else if (normalized === "medium") color = "font-600 text-amber-400";
  else if (normalized === "low") color = "font-600 text-rose-400";
  return <span className={color}>{level} confidence</span>;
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
    <span
      className="pill capitalize"
      style={style}
    >
      Visa: {value}
    </span>
  );
}