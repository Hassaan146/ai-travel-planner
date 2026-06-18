"use client";

import {
  ArrowRight,
  Building2,
  CreditCard,
  LayoutDashboard,
  Plane,
  ScrollText,
  ShieldHalf,
  Sparkles,
  UserCircle,
  type LucideIcon
} from "lucide-react";
import Link from "next/link";

import { PremiumNav } from "@/components/PremiumNav";
import { useAuth } from "@/lib/auth";

function RouteCard({
  href,
  icon: Icon,
  title,
  body,
  accent,
  delay = 0
}: {
  href: string;
  icon: LucideIcon;
  title: string;
  body: string;
  accent?: boolean;
  delay?: number;
}) {
  return (
    <Link
      href={href}
      className={`glass-card glass-hi group flex flex-col p-6 reveal transition-transform duration-200 hover:-translate-y-1 ${
        accent ? "ring-1 ring-accent/40" : ""
      }`}
      style={{ animationDelay: `${delay}ms` }}
    >
      <div className="flex items-center justify-between">
        <span className="grid h-11 w-11 place-items-center rounded-2xl bg-white/8 text-accent">
          <Icon size={20} aria-hidden="true" />
        </span>
        <ArrowRight
          size={18}
          className="text-faint transition-all group-hover:translate-x-1 group-hover:text-accent"
          aria-hidden="true"
        />
      </div>
      <h3 className="mt-5 font-display text-lg font-600">{title}</h3>
      <p className="mt-2 text-sm leading-6 text-muted">{body}</p>
    </Link>
  );
}

export default function DashboardHomePage() {
  const { user } = useAuth();

  return (
    <main className="min-h-screen text-white">
      <PremiumNav />

      {/* ───────── Hero ───────── */}
      <section className="mx-auto max-w-7xl px-6 pb-10 pt-16 md:px-8 md:pt-24">
        <div className="max-w-3xl">
          <span className="pill reveal" style={{ animationDelay: "60ms" }}>
            <LayoutDashboard size={13} className="text-accent" aria-hidden="true" />
            Command centre
          </span>
          <h1
            className="reveal mt-6 font-display text-5xl font-700 leading-[0.98] tracking-tight md:text-7xl"
            style={{ animationDelay: "120ms" }}
          >
            Plan like a
            <br />
            <span className="shimmer-text">private client.</span>
          </h1>
          <p
            className="reveal mt-6 max-w-xl text-lg leading-8 text-muted"
            style={{ animationDelay: "200ms" }}
          >
            Your hub for every tool — set your essentials, fine-tune requirements, and get
            AI-ranked destination packages in seconds. Jump straight to wherever you need to go.
          </p>
        </div>
      </section>

      {/* ───────── Routing grid ───────── */}
      <section className="mx-auto max-w-7xl px-6 py-10 md:px-8">
        <div
          className="reveal mb-8 max-w-2xl"
          style={{ animationDelay: "240ms" }}
        >
          <p className="pill">Everything, one click away</p>
          <h2 className="mt-4 font-display text-3xl font-700 leading-tight md:text-4xl">
            Where would you like to go?
          </h2>
          <p className="mt-3 text-muted">
            No hunting through menus — jump straight to any part of the product.
          </p>
        </div>

        <div className="grid gap-5 md:grid-cols-2 lg:grid-cols-3">
          <RouteCard
            href="/dashboard/requirements"
            icon={Plane}
            title="Plan a trip"
            body="Enter your constraints and get ranked destination packages with scores and honest tradeoffs."
            accent
            delay={300}
          />
          <RouteCard
            href="/dashboard/essentials"
            icon={Sparkles}
            title="Essentials"
            body="Set your passport, dates, family mix, and budget before diving into requirements."
            delay={360}
          />
          <RouteCard
            href="/plans"
            icon={CreditCard}
            title="Pricing &amp; plans"
            body="Free (10 runs/day) or Pro ($19/mo, 200/day). Upgrade anytime."
            delay={420}
          />
          <RouteCard
            href="/business"
            icon={Building2}
            title="For business"
            body="Sponsor your hotel or flight — AI-vetted, $99/mo flat."
            delay={480}
          />
          <RouteCard
            href={user ? "/account" : "/login"}
            icon={UserCircle}
            title={user ? "Your account" : "Sign in"}
            body={
              user
                ? "Profile, plan, usage history, and billing details."
                : "Log in or create an account to save trips and get alerts."
            }
            delay={540}
          />
          {user?.role === "admin" ? (
            <RouteCard
              href="/admin"
              icon={ShieldHalf}
              title="Admin panel"
              body="Stats, users, and the sponsorship review queue."
              delay={600}
            />
          ) : (
            <RouteCard
              href="/reviews"
              icon={ScrollText}
              title="Reviews"
              body="What travellers say about the planner — real feedback, no fluff."
              delay={600}
            />
          )}
        </div>
      </section>

      {/* ───────── CTA strip ───────── */}
      <section className="mx-auto max-w-7xl px-6 py-10 pb-20 md:px-8">
        <div
          className="glass-card glass-hi reveal flex flex-col items-start gap-6 p-8 md:flex-row md:items-center md:justify-between md:p-10"
          style={{ animationDelay: "660ms" }}
        >
          <div>
            <h3 className="font-display text-2xl font-700">Ready to plan?</h3>
            <p className="mt-2 text-muted">
              Start with your essentials or jump straight to requirements if you already know your dates and budget.
            </p>
          </div>
          <div className="flex flex-wrap gap-3">
            <Link href="/dashboard/requirements" className="btn-primary">
              Plan a trip <ArrowRight size={18} aria-hidden="true" />
            </Link>
            <Link href="/dashboard/essentials" className="btn-ghost">
              Set essentials
            </Link>
          </div>
        </div>
      </section>
    </main>
  );
}