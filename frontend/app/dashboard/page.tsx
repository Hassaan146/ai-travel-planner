import { ArrowRight, Compass, CreditCard, ListChecks, Plane, ShieldCheck, Sparkles } from "lucide-react";
import type { ReactNode } from "react";

import { PremiumNav } from "@/components/PremiumNav";
import { TransitionLink } from "@/components/TransitionLink";

export default function DashboardHomePage() {
  return (
    <main className="min-h-screen bg-gray-50 text-gray-900">
      <section className="bg-[#202A36] text-white">
        <PremiumNav dark />
        <div className="mx-auto grid max-w-7xl gap-10 px-8 pb-20 pt-10 lg:grid-cols-[1fr_420px] lg:items-end">
          <div>
            <p className="text-sm font-semibold uppercase text-white/55">Dashboard home</p>
            <h1 className="mt-4 max-w-4xl text-5xl font-semibold leading-none md:text-7xl">
              Plan like a private client.
            </h1>
            <p className="mt-6 max-w-2xl text-lg leading-8 text-white/65">
              SkyElite turns messy travel choices into ranked, readable packages using your passport, dates, people, budget, comfort rules, and priorities.
            </p>
          </div>
          <div className="rounded-3xl border border-white/10 bg-white/10 p-6 backdrop-blur">
            <Plane className="mb-6" size={34} />
            <p className="text-2xl font-semibold">Premium, dynamic, live.</p>
            <p className="mt-3 text-sm leading-6 text-white/65">
              The whole experience keeps the private jet language: moving transitions, clean cards, sharp sections, and no long paragraph walls.
            </p>
          </div>
        </div>
      </section>

      <section className="mx-auto max-w-7xl px-8 py-16">
        <div className="grid gap-5 md:grid-cols-3">
          <Step icon={<Compass />} title="1. Essentials" body="Passport country, visa country, dates, family counts, and package budget." />
          <Step icon={<ListChecks />} title="2. Requirements" body="Trip type dropdown, category checkboxes, comfort needs, and free-text instructions." />
          <Step icon={<Sparkles />} title="3. Response" body="Premium ranked cards with out-of-10 ratings, local-currency costs, and detail views." />
        </div>

        <div className="mt-10 grid gap-5 lg:grid-cols-[0.9fr_1.1fr]">
          <div className="rounded-3xl border border-gray-200 bg-white p-6 shadow-[0_24px_70px_rgba(32,42,54,0.08)]">
            <p className="text-sm font-semibold uppercase text-gray-500">What value we provide</p>
            <h2 className="mt-3 text-3xl font-semibold text-[#202A36]">A decision engine, not a travel essay.</h2>
            <p className="mt-4 leading-7 text-gray-600">
              Every recommendation is broken into practical headings: visa feasibility, safety, hotel availability, flight affordability, people fit, local currency cost, main tradeoff, and sources.
            </p>
          </div>
          <div className="grid gap-4 md:grid-cols-2">
            <Mini icon={<ShieldCheck />} title="Safety visible" />
            <Mini icon={<CreditCard />} title="Local currency breakdown" />
            <Mini icon={<Plane />} title="Flight and return feasibility" />
            <Mini icon={<Sparkles />} title="Personalized detail view" />
          </div>
        </div>

        <div className="mt-10 flex justify-end">
          <TransitionLink href="/dashboard/essentials" className="inline-flex items-center gap-2 rounded-full bg-[#202A36] px-5 py-3 font-semibold text-white transition-colors hover:bg-[#1a2229]">
            Start essentials
            <ArrowRight size={18} />
          </TransitionLink>
        </div>
      </section>
    </main>
  );
}

function Step({ icon, title, body }: { icon: ReactNode; title: string; body: string }) {
  return (
    <div className="rounded-3xl border border-gray-200 bg-white p-6 shadow-[0_24px_70px_rgba(32,42,54,0.08)]">
      <div className="mb-5 grid h-11 w-11 place-items-center rounded-full bg-gray-100 text-[#202A36]">{icon}</div>
      <h2 className="text-xl font-semibold text-[#202A36]">{title}</h2>
      <p className="mt-3 text-sm leading-6 text-gray-600">{body}</p>
    </div>
  );
}

function Mini({ icon, title }: { icon: ReactNode; title: string }) {
  return (
    <div className="flex items-center gap-3 rounded-3xl border border-gray-200 bg-white p-5">
      <div className="grid h-10 w-10 place-items-center rounded-full bg-gray-100 text-[#202A36]">{icon}</div>
      <p className="font-semibold text-[#202A36]">{title}</p>
    </div>
  );
}
