"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import {
  User,
  Mail,
  Shield,
  Zap,
  BarChart3,
  Receipt,
  XCircle,
  Loader2,
  AlertCircle,
  CheckCircle2,
  Calendar,
} from "lucide-react";
import { useAuth } from "@/lib/auth";
import { RequireAuth } from "@/components/RequireAuth";
import { PremiumNav } from "@/components/PremiumNav";
import {
  apiUsage,
  apiInvoices,
  apiSubscription,
  apiCancelSubscription,
} from "@/lib/authClient";

type UsageData = {
  plan: string;
  limit: number;
  used: number;
  remaining: number;
  resets_at: string;
};

type SubscriptionData = {
  id: string;
  plan: string;
  status: string;
  price_usd: number;
  current_period_end: string;
  provider: string;
};

type Invoice = {
  id: string;
  amount_usd: number;
  plan: string;
  status: string;
  period_start: string;
  period_end: string;
  created_at: string;
};

function formatCurrency(amount: number): string {
  return new Intl.NumberFormat("en-US", { style: "currency", currency: "USD" }).format(amount);
}

function formatDate(dateStr: string): string {
  return new Intl.DateTimeFormat("en-US", { year: "numeric", month: "short", day: "numeric" }).format(new Date(dateStr));
}

function PlanBadge({ plan }: { plan: string }) {
  if (plan === "pro") {
    return (
      <span className="pill pill-gold">
        <Zap size={11} fill="currentColor" aria-hidden="true" />
        Pro
      </span>
    );
  }
  return <span className="pill">Free</span>;
}

function AccountContent() {
  const { user, refresh } = useAuth();
  const router = useRouter();
  const [usage, setUsage] = useState<UsageData | null>(null);
  const [subscription, setSubscription] = useState<SubscriptionData | null>(null);
  const [invoices, setInvoices] = useState<Invoice[]>([]);
  const [dataLoading, setDataLoading] = useState(true);
  const [dataError, setDataError] = useState<string | null>(null);
  const [cancelling, setCancelling] = useState(false);
  const [cancelSuccess, setCancelSuccess] = useState(false);
  const [cancelError, setCancelError] = useState<string | null>(null);
  const [showCancelConfirm, setShowCancelConfirm] = useState(false);

  useEffect(() => {
    async function loadData() {
      setDataLoading(true);
      setDataError(null);
      try {
        const [usageData, subData, invoiceData] = await Promise.all([
          apiUsage().catch(() => null),
          apiSubscription().catch(() => null),
          apiInvoices().catch(() => []),
        ]);
        if (usageData) setUsage(usageData);
        if (subData) setSubscription(subData);
        if (Array.isArray(invoiceData)) setInvoices(invoiceData);
      } catch {
        setDataError("Could not load account data. Please refresh.");
      } finally {
        setDataLoading(false);
      }
    }
    loadData();
  }, []);

  async function handleCancel() {
    setCancelling(true);
    setCancelError(null);
    try {
      await apiCancelSubscription();
      await refresh();
      setCancelSuccess(true);
      setShowCancelConfirm(false);
      const [usageData, subData] = await Promise.all([
        apiUsage().catch(() => null),
        apiSubscription().catch(() => null),
      ]);
      if (usageData) setUsage(usageData);
      if (subData) setSubscription(subData);
    } catch (err) {
      setCancelError(err instanceof Error ? err.message : "Cancellation failed.");
    } finally {
      setCancelling(false);
    }
  }

  const usagePct = usage ? Math.min(100, Math.round((usage.used / usage.limit) * 100)) : 0;
  const isPro = user?.plan === "pro";

  return (
    <main className="min-h-screen text-white">
      <PremiumNav />
      <section className="mx-auto max-w-4xl px-6 pb-20 pt-8 md:px-8">
        <div className="reveal" style={{ animationDelay: "60ms" }}>
          <span className="pill">Account</span>
          <h1 className="mt-4 font-display text-4xl font-700 tracking-tight md:text-5xl">Your profile</h1>
        </div>

        {dataLoading ? (
          <div className="mt-16 flex items-center justify-center gap-3 text-muted">
            <Loader2 size={20} className="animate-spin text-accent" aria-hidden="true" />
            <span className="text-sm">Loading account data…</span>
          </div>
        ) : dataError ? (
          <div className="mt-12 flex items-center gap-2 rounded-2xl bg-rose-500/15 px-5 py-4 text-sm text-rose-400 ring-1 ring-rose-500/30">
            <AlertCircle size={16} className="shrink-0" aria-hidden="true" />
            {dataError}
          </div>
        ) : (
          <div className="mt-8 grid gap-5">
            {/* Profile card */}
            <div className="reveal glass-card glass-hi p-6" style={{ animationDelay: "120ms" }}>
              <div className="mb-5 flex items-center gap-3">
                <div className="grid h-10 w-10 place-items-center rounded-full bg-white/10">
                  <User size={20} className="text-accent" aria-hidden="true" />
                </div>
                <h2 className="font-display text-xl font-600">Profile</h2>
              </div>
              <div className="grid gap-3 sm:grid-cols-3">
                <div className="rounded-2xl bg-white/5 p-4 ring-1 ring-white/10">
                  <p className="mb-1 flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wide text-faint">
                    <User size={11} aria-hidden="true" /> Name
                  </p>
                  <p className="font-medium text-white">{user?.full_name || "—"}</p>
                </div>
                <div className="rounded-2xl bg-white/5 p-4 ring-1 ring-white/10">
                  <p className="mb-1 flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wide text-faint">
                    <Mail size={11} aria-hidden="true" /> Email
                  </p>
                  <p className="truncate font-medium text-white">{user?.email}</p>
                </div>
                <div className="rounded-2xl bg-white/5 p-4 ring-1 ring-white/10">
                  <p className="mb-1 flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wide text-faint">
                    <Shield size={11} aria-hidden="true" /> Role
                  </p>
                  <p className="capitalize font-medium text-white">{user?.role}</p>
                </div>
              </div>
            </div>

            {/* Plan + Usage */}
            <div className="reveal glass-card glass-hi p-6" style={{ animationDelay: "180ms" }}>
              <div className="mb-5 flex items-center gap-3">
                <div className="grid h-10 w-10 place-items-center rounded-full bg-white/10">
                  <BarChart3 size={20} className="text-accent2" aria-hidden="true" />
                </div>
                <h2 className="font-display text-xl font-600">Plan &amp; Usage</h2>
              </div>

              <div className="mb-6 flex items-center gap-3">
                <PlanBadge plan={user?.plan ?? "free"} />
                {isPro && subscription && (
                  <span className="text-sm text-muted">
                    Renews {formatDate(subscription.current_period_end)}
                  </span>
                )}
                {!isPro && (
                  <button
                    type="button"
                    onClick={() => router.push("/plans")}
                    className="btn-primary ml-auto px-4 py-1.5 text-sm"
                  >
                    <Zap size={13} fill="currentColor" aria-hidden="true" />
                    Upgrade to Pro
                  </button>
                )}
              </div>

              {usage && (
                <div>
                  <div className="mb-2 flex justify-between text-sm">
                    <span className="text-muted">Daily AI recommendations</span>
                    <span className="font-semibold text-white">
                      {usage.used} / {usage.limit}
                    </span>
                  </div>
                  <div
                    className="score-track"
                    role="progressbar"
                    aria-valuenow={usage.used}
                    aria-valuemin={0}
                    aria-valuemax={usage.limit}
                    aria-label="Daily recommendation usage"
                  >
                    <div className="score-fill" style={{ width: `${usagePct}%` }} />
                  </div>
                  <div className="mt-2 flex justify-between text-xs text-faint">
                    <span>{usage.remaining} remaining today</span>
                    {usage.resets_at && (
                      <span className="flex items-center gap-1">
                        <Calendar size={11} aria-hidden="true" />
                        Resets {formatDate(usage.resets_at)}
                      </span>
                    )}
                  </div>
                </div>
              )}
            </div>

            {/* Billing / Subscription management */}
            {isPro && subscription && (
              <div className="reveal glass-card glass-hi p-6" style={{ animationDelay: "240ms" }}>
                <div className="mb-5 flex items-center gap-3">
                  <div className="grid h-10 w-10 place-items-center rounded-full bg-gold/15">
                    <Zap size={20} className="text-gold" aria-hidden="true" />
                  </div>
                  <h2 className="font-display text-xl font-600">Subscription</h2>
                </div>

                <div className="mb-5 grid gap-3 sm:grid-cols-3">
                  <div className="rounded-2xl bg-white/5 p-4 ring-1 ring-white/10">
                    <p className="mb-1 text-xs font-semibold uppercase tracking-wide text-faint">Plan</p>
                    <p className="font-semibold capitalize text-white">{subscription.plan}</p>
                  </div>
                  <div className="rounded-2xl bg-white/5 p-4 ring-1 ring-white/10">
                    <p className="mb-1 text-xs font-semibold uppercase tracking-wide text-faint">Amount</p>
                    <p className="font-semibold text-white">{formatCurrency(subscription.price_usd)}/mo</p>
                  </div>
                  <div className="rounded-2xl bg-white/5 p-4 ring-1 ring-white/10">
                    <p className="mb-1 text-xs font-semibold uppercase tracking-wide text-faint">Status</p>
                    <p className={`font-semibold capitalize ${subscription.status === "active" ? "text-accent" : "text-muted"}`}>
                      {subscription.status}
                    </p>
                  </div>
                </div>

                {cancelSuccess && (
                  <div className="mb-4 flex items-center gap-2 rounded-2xl bg-accent/10 px-4 py-3 text-sm text-accent ring-1 ring-accent/25">
                    <CheckCircle2 size={15} aria-hidden="true" />
                    Subscription cancelled. You keep Pro until the period ends.
                  </div>
                )}
                {cancelError && (
                  <div className="mb-4 flex items-center gap-2 rounded-2xl bg-rose-500/15 px-4 py-3 text-sm text-rose-400 ring-1 ring-rose-500/30">
                    <AlertCircle size={15} aria-hidden="true" />
                    {cancelError}
                  </div>
                )}

                {subscription.status === "active" && !cancelSuccess && (
                  <>
                    {!showCancelConfirm ? (
                      <button
                        type="button"
                        onClick={() => setShowCancelConfirm(true)}
                        className="btn-ghost inline-flex items-center gap-2 border-rose-500/40 px-5 py-2.5 text-sm text-rose-400 hover:border-rose-500/60 hover:bg-rose-500/10 focus-visible:ring-rose-400/50"
                      >
                        <XCircle size={15} aria-hidden="true" />
                        Cancel subscription
                      </button>
                    ) : (
                      <div className="rounded-2xl bg-rose-500/10 p-4 ring-1 ring-rose-500/25">
                        <p className="mb-3 text-sm text-rose-300">
                          Cancel your Pro subscription? You will keep access until{" "}
                          <strong className="text-white">{formatDate(subscription.current_period_end)}</strong>.
                        </p>
                        <div className="flex gap-3">
                          <button
                            type="button"
                            onClick={handleCancel}
                            disabled={cancelling}
                            className="inline-flex items-center gap-2 rounded-full bg-rose-500 px-5 py-2 text-sm font-semibold text-white transition-colors hover:bg-rose-600 disabled:opacity-60 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-rose-400"
                          >
                            {cancelling ? <Loader2 size={14} className="animate-spin" aria-hidden="true" /> : null}
                            {cancelling ? "Cancelling…" : "Yes, cancel"}
                          </button>
                          <button
                            type="button"
                            onClick={() => setShowCancelConfirm(false)}
                            className="btn-ghost px-5 py-2 text-sm"
                          >
                            Keep Pro
                          </button>
                        </div>
                      </div>
                    )}
                  </>
                )}
              </div>
            )}

            {/* Invoice history */}
            {invoices.length > 0 && (
              <div className="reveal glass-strong rounded-3xl p-6" style={{ animationDelay: "300ms" }}>
                <div className="mb-5 flex items-center gap-3">
                  <div className="grid h-10 w-10 place-items-center rounded-full bg-white/10">
                    <Receipt size={20} className="text-accent2" aria-hidden="true" />
                  </div>
                  <h2 className="font-display text-xl font-600">Billing history</h2>
                </div>

                <div className="overflow-hidden rounded-2xl ring-1 ring-white/10">
                  <table className="w-full text-sm">
                    <thead>
                      <tr className="border-b border-white/10 bg-white/5">
                        <th className="px-4 py-3 text-left text-xs font-semibold uppercase tracking-wide text-faint">Date</th>
                        <th className="px-4 py-3 text-left text-xs font-semibold uppercase tracking-wide text-faint">Plan</th>
                        <th className="px-4 py-3 text-left text-xs font-semibold uppercase tracking-wide text-faint">Period</th>
                        <th className="px-4 py-3 text-right text-xs font-semibold uppercase tracking-wide text-faint">Amount</th>
                        <th className="px-4 py-3 text-right text-xs font-semibold uppercase tracking-wide text-faint">Status</th>
                      </tr>
                    </thead>
                    <tbody>
                      {invoices.map((inv, i) => (
                        <tr key={inv.id} className={i < invoices.length - 1 ? "border-b border-white/5" : ""}>
                          <td className="px-4 py-3 text-muted">{formatDate(inv.created_at)}</td>
                          <td className="px-4 py-3 capitalize text-muted">{inv.plan}</td>
                          <td className="px-4 py-3 text-faint">
                            {formatDate(inv.period_start)} – {formatDate(inv.period_end)}
                          </td>
                          <td className="px-4 py-3 text-right font-semibold text-white">
                            {formatCurrency(inv.amount_usd)}
                          </td>
                          <td className="px-4 py-3 text-right">
                            <span className="inline-flex items-center gap-1 rounded-full bg-accent/15 px-2.5 py-0.5 text-xs font-medium text-accent">
                              <CheckCircle2 size={10} aria-hidden="true" />
                              {inv.status}
                            </span>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            )}

            {/* No invoices for free users */}
            {!isPro && invoices.length === 0 && (
              <div className="reveal glass-card rounded-3xl border border-dashed border-white/15 p-8 text-center" style={{ animationDelay: "300ms" }}>
                <Receipt size={28} className="mx-auto mb-3 text-faint" aria-hidden="true" />
                <p className="font-medium text-muted">No invoices yet</p>
                <p className="mt-1 text-sm text-faint">Upgrade to Pro to unlock 200 recommendations/day.</p>
                <button
                  type="button"
                  onClick={() => router.push("/plans")}
                  className="btn-primary mt-4"
                >
                  <Zap size={13} fill="currentColor" aria-hidden="true" />
                  View plans
                </button>
              </div>
            )}
          </div>
        )}
      </section>
    </main>
  );
}

export default function AccountPage() {
  return (
    <RequireAuth>
      <AccountContent />
    </RequireAuth>
  );
}
