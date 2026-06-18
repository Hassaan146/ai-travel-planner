"use client";

import {
  ArrowRight,
  Compass,
  ShieldCheck,
  Sparkles,
  Plane,
  CreditCard,
  Building2,
  LayoutDashboard,
  UserCircle,
  ShieldHalf,
  ScrollText,
  BellRing,
  type LucideIcon
} from "lucide-react";
import Link from "next/link";
import type { ReactNode } from "react";

import { PremiumNav } from "@/components/PremiumNav";
import { useAuth } from "@/lib/auth";

export default function LandingPage() {
  const { user } = useAuth();

  return (
    <main className="min-h-screen text-white">
      <PremiumNav />

      {/* ───────── Hero ───────── */}
      <section className="mx-auto max-w-7xl px-6 pb-10 pt-16 md:px-8 md:pt-24">
        <div className="grid items-center gap-12 lg:grid-cols-[1.05fr_0.95fr]">
          <div>
            <span className="pill reveal" style={{ animationDelay: "60ms" }}>
              <Sparkles size={13} className="text-accent" aria-hidden="true" />
              AI-powered travel decisions
            </span>
            <h1
              className="reveal mt-6 font-display text-5xl font-700 leading-[0.98] tracking-tight md:text-7xl"
              style={{ animationDelay: "120ms" }}
            >
              Stop guessing
              <br />
              where to <span className="shimmer-text">travel.</span>
            </h1>
            <p
              className="reveal mt-6 max-w-xl text-lg leading-8 text-muted"
              style={{ animationDelay: "200ms" }}
            >
              Not a travel blog — a decision engine. Give it your passport, budget, and
              priorities. It filters impossible options, scores destinations across safety,
              visa ease, hotels, flights and scenery, and returns ranked packages with{" "}
              <span className="text-white">honest confidence</span>.
            </p>
            <div className="reveal mt-8 flex flex-wrap gap-3" style={{ animationDelay: "280ms" }}>
              <Link href="/dashboard/requirements" className="btn-primary">
                Plan a trip <ArrowRight size={18} aria-hidden="true" />
              </Link>
              <Link href="/dashboard" className="btn-ghost">
                <LayoutDashboard size={18} aria-hidden="true" /> Explore dashboard
              </Link>
            </div>
            <p className="reveal mt-5 text-sm text-faint" style={{ animationDelay: "340ms" }}>
              Passport &amp; budget aware · transparent sources · email trip alerts
            </p>
          </div>

          {/* Floating preview card */}
          <div className="reveal floaty" style={{ animationDelay: "360ms" }}>
            <PreviewCard />
          </div>
        </div>
      </section>

      {/* ───────── How it works ───────── */}
      <section className="mx-auto max-w-7xl px-6 py-16 md:px-8">
        <SectionHead eyebrow="How it works" title="Four steps to a confident decision." />
        <div className="mt-10 grid gap-5 md:grid-cols-2 lg:grid-cols-4">
          {STEPS.map((s, i) => (
            <div
              key={s.title}
              className="glass-card glass-hi reveal p-6"
              style={{ animationDelay: `${i * 90}ms` }}
            >
              <div className="flex items-center gap-3">
                <span className="grid h-9 w-9 place-items-center rounded-full bg-white/10 font-display text-sm font-700 text-accent">
                  {i + 1}
                </span>
                <s.icon size={18} className="text-accent2" aria-hidden="true" />
              </div>
              <h3 className="mt-4 font-display text-lg font-600">{s.title}</h3>
              <p className="mt-2 text-sm leading-6 text-muted">{s.body}</p>
            </div>
          ))}
        </div>
      </section>

      {/* ───────── Routing grid (everything) ───────── */}
      <section className="mx-auto max-w-7xl px-6 py-16 md:px-8">
        <SectionHead
          eyebrow="Go anywhere"
          title="Everything, one click away."
          sub="No hunting through menus — jump straight to any part of the product."
        />
        <div className="mt-10 grid gap-5 md:grid-cols-2 lg:grid-cols-3">
          <RouteCard href="/dashboard/requirements" icon={Plane} title="Plan a trip" body="Enter your constraints and get ranked destination packages." accent />
          <RouteCard href="/dashboard" icon={LayoutDashboard} title="Dashboard" body="Your hub — route to every tool and saved trip." />
          <RouteCard href="/plans" icon={CreditCard} title="Pricing &amp; plans" body="Free (10 runs/day) or Pro ($19/mo, 200/day)." />
          <RouteCard href="/business" icon={Building2} title="For business" body="Sponsor your hotel or flight — AI-vetted, $99/mo." />
          <RouteCard
            href={user ? "/account" : "/login"}
            icon={UserCircle}
            title={user ? "Your account" : "Sign in"}
            body={user ? "Profile, plan, usage and billing history." : "Log in or create an account to get started."}
          />
          {user?.role === "admin" ? (
            <RouteCard href="/admin" icon={ShieldHalf} title="Admin panel" body="Stats, users, and the sponsorship review queue." />
          ) : (
            <RouteCard href="/reviews" icon={ScrollText} title="Reviews" body="What travellers say about the planner." />
          )}
        </div>
      </section>

      {/* ───────── Trust strip ───────── */}
      <section className="mx-auto max-w-7xl px-6 py-16 md:px-8">
        <div className="glass-card glass-hi grid gap-6 p-8 md:grid-cols-3 md:p-10">
          <Trust icon={ShieldCheck} title="Honest by design" body="Every package shows confidence, sources, visa feasibility and data freshness — no fake certainty." />
          <Trust icon={Compass} title="Passport-aware" body="Visa feasibility and budget fit are factored in before anything is recommended." />
          <Trust icon={BellRing} title="Stay informed" body="Email confirmations, reminders, and flight/hotel disruption alerts for saved trips." />
        </div>
      </section>

      {/* ───────── Footer ───────── */}
      <footer className="mx-auto max-w-7xl px-6 pb-12 pt-6 md:px-8">
        <div className="flex flex-col items-center justify-between gap-4 border-t border-white/10 pt-8 text-sm text-faint md:flex-row">
          <p className="flex items-center gap-2">
            <Compass size={15} className="text-accent" aria-hidden="true" /> AI Travel Planner
          </p>
          <p>Built for the AI Hackathon · Abdullah · Hassaan-ul-Mustafa · Ahmed Abbass</p>
        </div>
      </footer>
    </main>
  );
}

const STEPS = [
  { icon: Compass, title: "Tell us your constraints", body: "Passport, budget, dates, continents, interests and what matters most." },
  { icon: ShieldCheck, title: "AI filters & scores", body: "A LangGraph pipeline removes impossible options and scores the rest." },
  { icon: Sparkles, title: "Compare packages", body: "Ranked cards with score bars, tradeoffs, sources and confidence." },
  { icon: BellRing, title: "Save & get alerts", body: "Email confirmation, reminders and disruption alerts for your trip." }
];

function PreviewCard() {
  const bars: [string, number][] = [
    ["Security", 82],
    ["Budget fit", 91],
    ["Visa ease", 74],
    ["Scenery", 95]
  ];
  return (
    <div className="glass-card glass-hi p-6">
      <div className="flex items-center justify-between">
        <div>
          <p className="text-xs font-semibold uppercase tracking-wide text-faint">Best balanced option</p>
          <h3 className="mt-1 font-display text-2xl font-700">Tbilisi &amp; Kazbegi</h3>
          <p className="text-sm text-muted">Georgia · Asia</p>
        </div>
        <span className="pill pill-accent">8.4 / 10</span>
      </div>
      <div className="mt-5 grid gap-3">
        {bars.map(([label, val]) => (
          <div key={label}>
            <div className="mb-1 flex justify-between text-xs text-muted">
              <span>{label}</span>
              <span className="text-white">{val}%</span>
            </div>
            <div className="score-track">
              <div className="score-fill" style={{ width: `${val}%` }} />
            </div>
          </div>
        ))}
      </div>
      <p className="mt-5 rounded-2xl bg-white/5 p-3 text-xs leading-5 text-muted">
        Strong scenery and budget fit with a 10% stretch. Tradeoff: medium visa research confidence —
        <span className="text-white"> verify before booking.</span>
      </p>
    </div>
  );
}

function SectionHead({ eyebrow, title, sub }: { eyebrow: string; title: string; sub?: string }) {
  return (
    <div className="max-w-2xl">
      <p className="pill">{eyebrow}</p>
      <h2 className="mt-4 font-display text-3xl font-700 leading-tight md:text-5xl">{title}</h2>
      {sub ? <p className="mt-3 text-muted">{sub}</p> : null}
    </div>
  );
}

function RouteCard({
  href,
  icon: Icon,
  title,
  body,
  accent
}: {
  href: string;
  icon: LucideIcon;
  title: string;
  body: string;
  accent?: boolean;
}) {
  return (
    <Link
      href={href}
      className={`glass-card glass-hi group flex flex-col p-6 transition-transform duration-200 hover:-translate-y-1 ${
        accent ? "ring-1 ring-accent/40" : ""
      }`}
    >
      <div className="flex items-center justify-between">
        <span className="grid h-11 w-11 place-items-center rounded-2xl bg-white/8 text-accent">
          <Icon size={20} aria-hidden="true" />
        </span>
        <ArrowRight size={18} className="text-faint transition-all group-hover:translate-x-1 group-hover:text-accent" aria-hidden="true" />
      </div>
      <h3 className="mt-5 font-display text-lg font-600">{title}</h3>
      <p className="mt-2 text-sm leading-6 text-muted">{body}</p>
    </Link>
  );
}

function Trust({ icon: Icon, title, body }: { icon: LucideIcon; title: string; body: ReactNode }) {
  return (
    <div>
      <Icon size={22} className="text-accent" aria-hidden="true" />
      <h3 className="mt-3 font-display text-lg font-600">{title}</h3>
      <p className="mt-2 text-sm leading-6 text-muted">{body}</p>
    </div>
  );
}
