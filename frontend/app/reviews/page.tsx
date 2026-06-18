import { CircleDollarSign, Plane, Quote, ShieldCheck, Star } from "lucide-react";
import type { ReactNode } from "react";

import { PremiumNav } from "@/components/PremiumNav";
import { TransitionLink } from "@/components/TransitionLink";

const reviews = [
  {
    name: "Ayesha Khan",
    rating: 5,
    text: "The result cards were readable and premium. I could compare safety, budget, visa ease, and hotels without reading a long AI essay.",
    tag: "Family package"
  },
  {
    name: "Hamza Malik",
    rating: 5,
    text: "The rupee breakdown made the plan practical. Flights, hotel, food, local transport, and activities were separated clearly.",
    tag: "Budget planning"
  },
  {
    name: "Sara Noor",
    rating: 5,
    text: "The detail page felt personalized. It showed why a place matched my religious and historic preferences, plus the tradeoff.",
    tag: "Detail view"
  },
  {
    name: "Bilal Ahmed",
    rating: 4,
    text: "The dashboard flow was easy: essentials first, requirements next, then response cards. The airplane transitions made it feel premium.",
    tag: "Dashboard UX"
  }
];

export default function ReviewsPage() {
  return (
    <main className="min-h-screen text-white">
      <PremiumNav />

      {/* ───────── Hero ───────── */}
      <section className="mx-auto max-w-7xl px-6 pb-10 pt-16 md:px-8 md:pt-24">
        <div className="max-w-3xl">
          <span className="pill reveal" style={{ animationDelay: "60ms" }}>
            Reviews
          </span>
          <h1
            className="reveal mt-6 font-display text-5xl font-700 leading-[0.98] tracking-tight md:text-7xl"
            style={{ animationDelay: "120ms" }}
          >
            Trust signals
            <br />
            <span className="shimmer-text">without the noise.</span>
          </h1>
          <p
            className="reveal mt-6 max-w-2xl text-lg leading-8 text-muted"
            style={{ animationDelay: "200ms" }}
          >
            Reviews are presented out of five, focused on what matters: clarity, safety
            confidence, budget readability, and premium decision experience.
          </p>
        </div>
      </section>

      {/* ───────── Metrics ───────── */}
      <section className="mx-auto max-w-7xl px-6 py-10 md:px-8">
        <div className="grid gap-5 md:grid-cols-3">
          <Metric
            icon={<ShieldCheck />}
            label="Safety clarity"
            value="4.9/5"
            delay={260}
          />
          <Metric
            icon={<CircleDollarSign />}
            label="Budget confidence"
            value="4.8/5"
            delay={320}
          />
          <Metric
            icon={<Plane />}
            label="Premium experience"
            value="5.0/5"
            delay={380}
          />
        </div>

        {/* ───────── Review cards ───────── */}
        <div className="mt-10 grid gap-5 md:grid-cols-2">
          {reviews.map((review, index) => (
            <article
              key={review.name}
              className="glass-card glass-hi reveal p-6"
              style={{ animationDelay: `${440 + index * 80}ms` }}
            >
              <div className="mb-5 flex items-center justify-between gap-4">
                <div className="flex gap-1 text-gold" aria-label={`${review.rating} out of 5 stars`}>
                  {Array.from({ length: 5 }).map((_, i) => (
                    <Star
                      key={i}
                      size={18}
                      fill={i < review.rating ? "currentColor" : "none"}
                      aria-hidden="true"
                    />
                  ))}
                </div>
                <span className="pill">{review.tag}</span>
              </div>
              <Quote className="mb-4 text-white/20" size={20} aria-hidden="true" />
              <p className="leading-7 text-muted">{review.text}</p>
              <p className="mt-6 font-display font-600 text-white">{review.name}</p>
            </article>
          ))}
        </div>

        {/* ───────── CTA ───────── */}
        <div
          className="reveal mt-10 flex justify-end"
          style={{ animationDelay: "760ms" }}
        >
          <TransitionLink href="/dashboard/essentials" className="btn-primary">
            Plan my trip
          </TransitionLink>
        </div>
      </section>
    </main>
  );
}

function Metric({
  icon,
  label,
  value,
  delay = 0
}: {
  icon: ReactNode;
  label: string;
  value: string;
  delay?: number;
}) {
  return (
    <div
      className="glass-card glass-hi reveal p-6"
      style={{ animationDelay: `${delay}ms` }}
    >
      <div className="mb-5 grid h-11 w-11 place-items-center rounded-2xl bg-white/8 text-accent">
        {icon}
      </div>
      <p className="text-sm font-semibold uppercase tracking-wide text-muted">{label}</p>
      <p className="mt-2 font-display text-4xl font-700 text-white">{value}</p>
    </div>
  );
}