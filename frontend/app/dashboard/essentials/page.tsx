"use client";

import { ArrowRight, CalendarDays, CircleDollarSign, Users } from "lucide-react";
import type { ReactNode } from "react";
import { FormEvent, useMemo, useState } from "react";
import { useRouter } from "next/navigation";

import { PremiumNav } from "@/components/PremiumNav";
import { writeTripDraft } from "@/lib/tripDraft";

const rates: Record<string, number> = {
  USD: 1,
  PKR: 278,
  INR: 84,
  AED: 3.67,
  SAR: 3.75,
  EUR: 0.92,
  GBP: 0.78
};

export default function EssentialsPage() {
  const router = useRouter();
  const [localCurrency, setLocalCurrency] = useState("PKR");
  const [localAmount, setLocalAmount] = useState(600000);
  const convertedUsd = useMemo(() => Math.max(0, Math.round(localAmount / (rates[localCurrency] || 1))), [localAmount, localCurrency]);

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    writeTripDraft({
      email: String(form.get("email") || "") || undefined,
      passport_country: String(form.get("passport_country") || "Pakistan"),
      visa_country: String(form.get("visa_country") || form.get("passport_country") || "Pakistan"),
      start_date: String(form.get("start_date") || "") || undefined,
      end_date: String(form.get("end_date") || "") || undefined,
      total_people: Number(form.get("total_people") || 1),
      male_count: Number(form.get("male_count") || 1),
      female_count: Number(form.get("female_count") || 0),
      child_count: Number(form.get("child_count") || 0),
      budget_min: Number(form.get("budget_min") || Math.round(convertedUsd * 0.75)),
      budget_max: Number(form.get("budget_max") || convertedUsd),
      budget_currency: "USD",
      local_currency: localCurrency,
      budget_flexibility: String(form.get("budget_flexibility") || "plus_10"),
      travel_month: String(form.get("travel_month") || "") || undefined
    });
    router.push("/dashboard/requirements");
  }

  return (
    <main className="min-h-screen bg-gray-50 text-gray-900">
      <PremiumNav />
      <section className="mx-auto max-w-7xl px-8 pb-16 pt-8">
        <p className="text-sm font-semibold uppercase text-gray-500">Essentials</p>
        <h1 className="mt-3 max-w-4xl text-5xl font-semibold leading-none text-[#202A36] md:text-7xl">
          Facts before fantasy.
        </h1>
        <p className="mt-5 max-w-2xl text-lg leading-8 text-gray-600">
          These fields decide whether a destination is possible: passport, visa context, date window, family mix, and realistic package budget.
        </p>

        <form onSubmit={submit} className="mt-10 grid gap-5 lg:grid-cols-3">
          <Panel title="Identity and dates" icon={<CalendarDays />}>
            <Field label="Email">
              <input name="email" type="email" placeholder="you@example.com" className="input-premium" />
            </Field>
            <Field label="Which country client belongs to">
              <input name="passport_country" defaultValue="Pakistan" className="input-premium" />
            </Field>
            <Field label="Which country visa/passport client has">
              <input name="visa_country" defaultValue="Pakistan" className="input-premium" />
            </Field>
            <div className="grid gap-3 md:grid-cols-2">
              <Field label="Start date">
                <input name="start_date" type="date" className="input-premium" />
              </Field>
              <Field label="End date">
                <input name="end_date" type="date" className="input-premium" />
              </Field>
            </div>
          </Panel>

          <Panel title="People count" icon={<Users />}>
            <Field label="Total people">
              <input name="total_people" type="number" defaultValue={1} min={1} className="input-premium" />
            </Field>
            <div className="grid grid-cols-3 gap-3">
              <Field label="Male">
                <input name="male_count" type="number" defaultValue={1} min={0} className="input-premium" />
              </Field>
              <Field label="Female">
                <input name="female_count" type="number" defaultValue={0} min={0} className="input-premium" />
              </Field>
              <Field label="Child">
                <input name="child_count" type="number" defaultValue={0} min={0} className="input-premium" />
              </Field>
            </div>
            <Field label="Travel month">
              <input name="travel_month" placeholder="September" className="input-premium" />
            </Field>
            <Field label="Budget flexibility">
              <select name="budget_flexibility" defaultValue="plus_10" className="input-premium">
                <option value="strict">Strict</option>
                <option value="plus_10">Stretch 10%</option>
                <option value="plus_20">Stretch 20%</option>
                <option value="flexible">Flexible if value is strong</option>
              </select>
            </Field>
          </Panel>

          <Panel title="Package budget" icon={<CircleDollarSign />}>
            <div className="grid grid-cols-[1fr_120px] gap-3">
              <Field label="Local amount">
                <input type="number" value={localAmount} onChange={(event) => setLocalAmount(Number(event.target.value || 0))} className="input-premium" />
              </Field>
              <Field label="Currency">
                <select value={localCurrency} onChange={(event) => setLocalCurrency(event.target.value)} className="input-premium">
                  {Object.keys(rates).map((currency) => (
                    <option key={currency}>{currency}</option>
                  ))}
                </select>
              </Field>
            </div>
            <div className="rounded-3xl bg-gray-50 p-5">
              <p className="text-sm text-gray-500">Converted trip capacity</p>
              <p className="mt-1 text-4xl font-semibold text-[#202A36]">${convertedUsd.toLocaleString()}</p>
              <p className="mt-2 text-xs leading-5 text-gray-500">Use this as planning guidance. Live FX validation can be connected later.</p>
            </div>
            <div className="grid gap-3 md:grid-cols-2">
              <Field label="Budget min USD">
                <input name="budget_min" type="number" defaultValue={Math.round(convertedUsd * 0.75)} className="input-premium" />
              </Field>
              <Field label="Budget max USD">
                <input name="budget_max" type="number" defaultValue={convertedUsd} className="input-premium" />
              </Field>
            </div>
            <button type="submit" className="inline-flex items-center justify-center gap-2 rounded-full bg-[#202A36] px-5 py-3 font-semibold text-white transition-colors hover:bg-[#1a2229]">
              Continue to requirements
              <ArrowRight size={18} />
            </button>
          </Panel>
        </form>
      </section>
    </main>
  );
}

function Panel({ title, icon, children }: { title: string; icon: ReactNode; children: ReactNode }) {
  return (
    <div className="rounded-3xl border border-gray-200 bg-white p-6 shadow-[0_24px_70px_rgba(32,42,54,0.08)]">
      <div className="mb-5 flex items-center gap-3">
        <div className="grid h-10 w-10 place-items-center rounded-full bg-gray-100 text-[#202A36]">{icon}</div>
        <h2 className="text-xl font-semibold text-[#202A36]">{title}</h2>
      </div>
      <div className="grid gap-4">{children}</div>
    </div>
  );
}

function Field({ label, children }: { label: string; children: ReactNode }) {
  return (
    <label className="grid gap-2">
      <span className="text-sm font-semibold text-gray-700">{label}</span>
      {children}
    </label>
  );
}
