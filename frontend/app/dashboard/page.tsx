"use client";

import {
  ArrowRight,
  Briefcase,
  CreditCard,
  ListChecks,
  Plane,
  ShieldCheck,
  Star,
  User,
} from "lucide-react";
import type { ReactNode } from "react";

import { PremiumNav } from "@/components/PremiumNav";
import { TransitionLink } from "@/components/TransitionLink";
import { useAuth } from "@/lib/auth";

export default function DashboardHomePage() {
  const { user } = useAuth();

  return (
    <main className="min-h-screen bg-gray-50 text-gray-900">
      <section className="bg-[#202A36] text-white">
        <PremiumNav dark />
        <div className="mx-auto max-w-7xl px-8 pb-16 pt-10">
          <p className="text-sm font-semibold uppercase text-white/55">Dashboard</p>
          <h1 className="mt-4 max-w-4xl text-5xl font-semibold leading-none md:text-7xl">
            Where would you like to go?
          </h1>
          <p className="mt-6 max-w-2xl text-lg leading-8 text-white/65">
            Pick a section below to plan your trip, manage your account, or explore what SkyElite offers.
          </p>
        </div>
      </section>

      <section className="mx-auto max-w-7xl px-8 py-16">
        <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
          <HubCard
            href="/dashboard/requirements"
            icon={<Plane />}
            title="Plan a trip"
            body="Enter your preferences and let the AI build ranked destination cards with cost, safety, and visa details."
            primary
          />
          <HubCard
            href="/dashboard/essentials"
            icon={<ListChecks />}
            title="Essentials"
            body="Set passport country, travel dates, family size, and budget before you generate recommendations."
          />
          <HubCard
            href="/plans"
            icon={<CreditCard />}
            title="Pricing"
            body="Compare Free and Pro plans. Unlock unlimited daily runs and priority recommendations."
          />
          <HubCard
            href="/business"
            icon={<Briefcase />}
            title="For business"
            body="Manage group travel for your organisation. Volume recommendations and team billing."
          />
          <HubCard
            href="/account"
            icon={<User />}
            title="Account"
            body="Update your profile, change password, and review your usage and subscription details."
          />
          <HubCard
            href="/reviews"
            icon={<Star />}
            title="Reviews"
            body="Read how other travellers rated their SkyElite recommendations and share your own experience."
          />
          {user?.role === "admin" && (
            <HubCard
              href="/admin"
              icon={<ShieldCheck />}
              title="Admin"
              body="Manage users, view all travel requests, and monitor platform health."
            />
          )}
        </div>

        <div className="mt-10 flex justify-end">
          <TransitionLink
            href="/dashboard/essentials"
            className="inline-flex items-center gap-2 rounded-full bg-[#202A36] px-5 py-3 font-semibold text-white transition-colors hover:bg-[#1a2229]"
          >
            Start planning
            <ArrowRight size={18} />
          </TransitionLink>
        </div>
      </section>
    </main>
  );
}

function HubCard({
  href,
  icon,
  title,
  body,
  primary = false,
}: {
  href: string;
  icon: ReactNode;
  title: string;
  body: string;
  primary?: boolean;
}) {
  return (
    <TransitionLink
      href={href}
      className={`group flex flex-col rounded-3xl border p-6 shadow-[0_24px_70px_rgba(32,42,54,0.08)] transition-shadow hover:shadow-[0_32px_80px_rgba(32,42,54,0.14)] ${
        primary
          ? "border-[#202A36] bg-[#202A36] text-white"
          : "border-gray-200 bg-white text-gray-900"
      }`}
    >
      <div
        className={`mb-5 grid h-11 w-11 place-items-center rounded-full ${
          primary ? "bg-white/15 text-white" : "bg-gray-100 text-[#202A36]"
        }`}
      >
        {icon}
      </div>
      <h2 className={`text-xl font-semibold ${primary ? "text-white" : "text-[#202A36]"}`}>
        {title}
      </h2>
      <p className={`mt-3 flex-1 text-sm leading-6 ${primary ? "text-white/70" : "text-gray-600"}`}>
        {body}
      </p>
      <div
        className={`mt-5 inline-flex items-center gap-1.5 text-sm font-semibold ${
          primary ? "text-white" : "text-[#202A36]"
        }`}
      >
        Go
        <ArrowRight size={15} className="transition-transform group-hover:translate-x-1" />
      </div>
    </TransitionLink>
  );
}

