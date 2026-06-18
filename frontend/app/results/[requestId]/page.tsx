import Link from "next/link";
import type { ReactNode } from "react";
import { ArrowUpRight, BadgeCheck, Plane, ShieldCheck, Star } from "lucide-react";

import { ScoreBar } from "@/components/ScoreBar";
import { RefinePanel } from "@/components/RefinePanel";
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
  const data = await getRecommendations(requestId);

  return (
    <main className="min-h-screen bg-gray-50 text-gray-900">
      <header className="bg-[#202A36] px-6 py-8 text-white md:px-10 lg:px-16">
        <nav className="mx-auto flex max-w-7xl items-center justify-between">
          <Link href="/" className="text-2xl font-semibold">
            SkyElite
          </Link>
          <Link href="/" className="rounded-full bg-white/10 px-4 py-2 text-sm font-medium transition-colors hover:bg-white/20">
            New search
          </Link>
        </nav>
        <div className="mx-auto mt-14 max-w-7xl">
          <p className="text-sm font-semibold uppercase text-white/55">Recommendation deck</p>
          <div className="mt-4 grid gap-6 lg:grid-cols-[1fr_380px] lg:items-end">
            <div>
              <h1 className="text-5xl font-semibold leading-none md:text-7xl">Ranked travel cards.</h1>
              <p className="mt-5 max-w-2xl text-lg text-white/65">
                Each option is scored for safety, budget fit, visa ease, hotel availability, flights, hospitality, and experience quality.
              </p>
            </div>
            <div className="rounded-3xl border border-white/10 bg-white/10 p-5 backdrop-blur">
              <div className="flex items-center gap-3">
                <Plane />
                <p className="font-semibold">Readable response format</p>
              </div>
              <p className="mt-3 text-sm leading-6 text-white/65">
                No long paragraph wall. Open any card for sections, cost breakdowns, sources, tradeoffs, and local-currency estimates.
              </p>
            </div>
          </div>
        </div>
      </header>

      <section className="mx-auto max-w-7xl px-6 py-8 md:px-8">
        {data.warnings?.length ? (
          <div className="mb-6 rounded-3xl border border-amber-200 bg-amber-50 p-4 text-sm text-amber-900">
            {data.warnings.join(" ")}
          </div>
        ) : null}

        <div className="grid gap-6">
          {data.packages.map((pkg: any, index: number) => (
            <article key={pkg.id} className="overflow-hidden rounded-3xl border border-gray-200 bg-white shadow-[0_24px_70px_rgba(32,42,54,0.10)]">
              <div className="grid lg:grid-cols-[380px_1fr]">
                <div
                  className="relative min-h-[260px] bg-cover bg-center"
                  style={{ backgroundImage: `url(${imageMap[pkg.country] || imageMap.Georgia})` }}
                >
                  <div className="absolute inset-0 bg-gradient-to-t from-black/60 to-transparent" />
                  <div className="absolute bottom-5 left-5 rounded-2xl bg-white/90 px-4 py-3 backdrop-blur">
                    <p className="text-xs font-semibold uppercase text-gray-500">Rank {index + 1}</p>
                    <p className="text-2xl font-semibold text-[#202A36]">{(pkg.total_score / 10).toFixed(1)}/10</p>
                  </div>
                </div>

                <div className="p-5 md:p-7">
                  <div className="flex flex-col justify-between gap-4 md:flex-row">
                    <div>
                      <p className="text-sm font-semibold text-gray-500">{pkg.package_type}</p>
                      <h2 className="mt-1 text-3xl font-semibold text-[#202A36]">{pkg.destination_name}</h2>
                      <p className="mt-1 text-sm text-gray-500">
                        {pkg.country} / {pkg.continent} / {pkg.confidence_level} confidence
                      </p>
                      <div className="mt-2 flex flex-wrap gap-2">
                        <span className="rounded-full bg-gray-100 px-3 py-1 text-xs font-semibold capitalize text-gray-600">
                          Visa: {pkg.visa_feasibility}
                        </span>
                        <span className="rounded-full bg-gray-100 px-3 py-1 text-xs font-semibold capitalize text-gray-600">
                          {pkg.data_origin} data
                        </span>
                        {pkg.requires_budget_stretch ? (
                          <span className="rounded-full bg-amber-100 px-3 py-1 text-xs font-semibold text-amber-800">
                            +{pkg.budget_overage_pct}% over budget
                          </span>
                        ) : null}
                        {pkg.ai_generated ? (
                          <span className="rounded-full bg-indigo-100 px-3 py-1 text-xs font-semibold text-indigo-700">
                            AI synthesis
                          </span>
                        ) : null}
                      </div>
                    </div>
                    <div className="rounded-2xl bg-gray-50 p-4 md:text-right">
                      <p className="text-sm text-gray-500">Estimated total</p>
                      <p className="text-xl font-semibold text-[#202A36]">
                        {pkg.local_currency} {pkg.local_budget_min?.toLocaleString()} - {pkg.local_budget_max?.toLocaleString()}
                      </p>
                      <p className="text-xs text-gray-500">
                        USD {pkg.estimated_budget_min} - {pkg.estimated_budget_max}
                      </p>
                    </div>
                  </div>

                  <p className="mt-5 leading-7 text-gray-600">{pkg.why_it_matches}</p>

                  <div className="mt-5 grid gap-3 md:grid-cols-4">
                    <Chip icon={<BadgeCheck size={16} />} label="Visa check" value={`${pkg.score_breakdown.visa_ease}%`} />
                    <Chip icon={<ShieldCheck size={16} />} label="Security" value={`${pkg.score_breakdown.security}%`} />
                    <Chip icon={<Plane size={16} />} label="Flights" value={`${pkg.score_breakdown.flight_affordability}%`} />
                    <Chip icon={<Star size={16} />} label="Reviews" value={`${pkg.score_breakdown.review_quality}%`} />
                  </div>

                  <div className="mt-6 grid gap-3 md:grid-cols-2">
                    <ScoreBar label="Security" value={pkg.score_breakdown.security} />
                    <ScoreBar label="Budget fit" value={pkg.score_breakdown.budget_fit} />
                    <ScoreBar label="Hotels" value={pkg.score_breakdown.hotel_availability} />
                    <ScoreBar label="Visa ease" value={pkg.score_breakdown.visa_ease} />
                    <ScoreBar label="Scenery match" value={pkg.score_breakdown.scenery_match} />
                    <ScoreBar label="Hospitality" value={pkg.score_breakdown.hospitality} />
                  </div>

                  <div className="mt-6 flex flex-col justify-between gap-4 rounded-2xl bg-gray-50 p-4 md:flex-row md:items-center">
                    <div>
                      <p className="font-semibold text-[#202A36]">Main tradeoff</p>
                      <p className="mt-1 text-sm text-gray-600">{pkg.main_tradeoff}</p>
                    </div>
                    <Link
                      href={`/package/${pkg.id}?requestId=${requestId}`}
                      className="inline-flex items-center justify-center gap-2 rounded-full bg-[#202A36] px-4 py-3 text-sm font-semibold text-white transition-colors hover:bg-[#1a2229]"
                    >
                      View detail
                      <ArrowUpRight size={16} />
                    </Link>
                  </div>
                </div>
              </div>
            </article>
          ))}
        </div>

        {data.packages.length ? (
          <RefinePanel recommendationId={data.packages[0].id} questions={data.tradeoff_questions} />
        ) : null}
      </section>
    </main>
  );
}

function Chip({ icon, label, value }: { icon: ReactNode; label: string; value: string }) {
  return (
    <div className="rounded-2xl border border-gray-200 bg-white p-3">
      <div className="flex items-center gap-2 text-gray-500">
        {icon}
        <span className="text-xs font-semibold uppercase">{label}</span>
      </div>
      <p className="mt-2 text-lg font-semibold text-[#202A36]">{value}</p>
    </div>
  );
}
