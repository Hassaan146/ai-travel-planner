import { Star, Quote, ShieldCheck, Plane, CircleDollarSign } from "lucide-react";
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
    <main className="min-h-screen bg-gray-50 text-gray-900">
      <section className="bg-[#202A36] text-white">
        <PremiumNav dark />
        <div className="mx-auto max-w-7xl px-8 pb-20 pt-10">
          <p className="text-sm font-semibold uppercase text-white/55">Reviews</p>
          <h1 className="mt-4 max-w-4xl text-5xl font-semibold leading-none md:text-7xl">
            Trust signals without the noise.
          </h1>
          <p className="mt-6 max-w-2xl text-lg leading-8 text-white/65">
            Reviews are presented out of five, focused on what matters: clarity, safety confidence, budget readability, and premium decision experience.
          </p>
        </div>
      </section>

      <section className="mx-auto max-w-7xl px-8 py-16">
        <div className="grid gap-5 md:grid-cols-3">
          <Metric icon={<ShieldCheck />} label="Safety clarity" value="4.9/5" />
          <Metric icon={<CircleDollarSign />} label="Budget confidence" value="4.8/5" />
          <Metric icon={<Plane />} label="Premium experience" value="5.0/5" />
        </div>

        <div className="mt-10 grid gap-5 md:grid-cols-2">
          {reviews.map((review) => (
            <article key={review.name} className="rounded-3xl border border-gray-200 bg-white p-6 shadow-[0_24px_70px_rgba(32,42,54,0.08)]">
              <div className="mb-5 flex items-center justify-between gap-4">
                <div className="flex gap-1 text-[#202A36]">
                  {Array.from({ length: 5 }).map((_, index) => (
                    <Star key={index} size={18} fill={index < review.rating ? "currentColor" : "none"} />
                  ))}
                </div>
                <span className="rounded-full bg-gray-100 px-3 py-1 text-xs font-semibold text-gray-600">{review.tag}</span>
              </div>
              <Quote className="mb-4 text-gray-300" />
              <p className="leading-7 text-gray-700">{review.text}</p>
              <p className="mt-6 font-semibold text-[#202A36]">{review.name}</p>
            </article>
          ))}
        </div>

        <div className="mt-10 flex justify-end">
          <TransitionLink href="/dashboard/essentials" className="rounded-full bg-[#202A36] px-5 py-3 font-semibold text-white transition-colors hover:bg-[#1a2229]">
            Plan my trip
          </TransitionLink>
        </div>
      </section>
    </main>
  );
}

function Metric({ icon, label, value }: { icon: ReactNode; label: string; value: string }) {
  return (
    <div className="rounded-3xl border border-gray-200 bg-white p-6 shadow-[0_24px_70px_rgba(32,42,54,0.08)]">
      <div className="mb-5 grid h-11 w-11 place-items-center rounded-full bg-gray-100 text-[#202A36]">{icon}</div>
      <p className="text-sm font-semibold uppercase text-gray-500">{label}</p>
      <p className="mt-2 text-4xl font-semibold text-[#202A36]">{value}</p>
    </div>
  );
}
