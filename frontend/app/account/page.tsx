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
      <span className="inline-flex items-center gap-1.5 rounded-full bg-amber-100 px-3 py-1 text-xs font-semibold text-amber-800">
        <Zap size={11} fill="currentColor" />
        Pro
      </span>
    );
  }
  return (
    <span className="inline-flex items-center gap-1 rounded-full bg-gray-100 px-3 py-1 text-xs font-semibold text-gray-600">
      Free
    </span>
  );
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
      // Reload data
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
    <main className="min-h-screen bg-gray-50 text-gray-900">
      <PremiumNav />
      <section className="mx-auto max-w-4xl px-8 pb-16 pt-8">
        <p className="text-sm font-semibold uppercase text-gray-500">Account</p>
        <h1 className="mt-3 text-4xl font-semibold text-[#202A36] md:text-5xl">Your profile</h1>

        {dataLoading ? (
          <div className="mt-12 flex items-center justify-center gap-3 text-gray-500">
            <Loader2 size={20} className="animate-spin" />
            <span className="text-sm">Loading account data…</span>
          </div>
        ) : dataError ? (
          <div className="mt-12 flex items-center gap-2 rounded-2xl bg-red-50 px-5 py-4 text-sm text-red-700">
            <AlertCircle size={16} className="shrink-0" />
            {dataError}
          </div>
        ) : (
          <div className="mt-8 grid gap-5">
            {/* Profile card */}
            <div className="rounded-3xl border border-gray-200 bg-white p-6 shadow-[0_24px_70px_rgba(32,42,54,0.08)]">
              <div className="mb-5 flex items-center gap-3">
                <div className="grid h-10 w-10 place-items-center rounded-full bg-gray-100 text-[#202A36]">
                  <User size={20} />
                </div>
                <h2 className="text-xl font-semibold text-[#202A36]">Profile</h2>
              </div>
              <div className="grid gap-4 sm:grid-cols-3">
                <div className="rounded-2xl border border-gray-100 bg-gray-50 p-4">
                  <p className="mb-1 flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wide text-gray-400">
                    <User size={11} /> Name
                  </p>
                  <p className="font-medium text-[#202A36]">{user?.full_name || "—"}</p>
                </div>
                <div className="rounded-2xl border border-gray-100 bg-gray-50 p-4">
                  <p className="mb-1 flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wide text-gray-400">
                    <Mail size={11} /> Email
                  </p>
                  <p className="truncate font-medium text-[#202A36]">{user?.email}</p>
                </div>
                <div className="rounded-2xl border border-gray-100 bg-gray-50 p-4">
                  <p className="mb-1 flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wide text-gray-400">
                    <Shield size={11} /> Role
                  </p>
                  <p className="capitalize font-medium text-[#202A36]">{user?.role}</p>
                </div>
              </div>
            </div>

            {/* Plan + Usage */}
            <div className="rounded-3xl border border-gray-200 bg-white p-6 shadow-[0_24px_70px_rgba(32,42,54,0.08)]">
              <div className="mb-5 flex items-center gap-3">
                <div className="grid h-10 w-10 place-items-center rounded-full bg-gray-100 text-[#202A36]">
                  <BarChart3 size={20} />
                </div>
                <h2 className="text-xl font-semibold text-[#202A36]">Plan &amp; Usage</h2>
              </div>

              <div className="mb-6 flex items-center gap-3">
                <PlanBadge plan={user?.plan ?? "free"} />
                {isPro && subscription && (
                  <span className="text-sm text-gray-500">
                    Renews {formatDate(subscription.current_period_end)}
                  </span>
                )}
                {!isPro && (
                  <button
                    type="button"
                    onClick={() => router.push("/plans")}
                    className="ml-auto inline-flex items-center gap-1.5 rounded-full bg-[#202A36] px-4 py-1.5 text-sm font-semibold text-white transition-colors hover:bg-[#1a2229] active:scale-95"
                  >
                    <Zap size={13} fill="currentColor" />
                    Upgrade to Pro
                  </button>
                )}
              </div>

              {usage && (
                <div>
                  <div className="mb-2 flex justify-between text-sm">
                    <span className="font-medium text-gray-700">Daily AI recommendations</span>
                    <span className="font-semibold text-[#202A36]">
                      {usage.used} / {usage.limit}
                    </span>
                  </div>
                  <div className="score-track">
                    <div
                      className="score-fill"
                      style={{ width: `${usagePct}%` }}
                      role="progressbar"
                      aria-valuenow={usage.used}
                      aria-valuemin={0}
                      aria-valuemax={usage.limit}
                    />
                  </div>
                  <div className="mt-2 flex justify-between text-xs text-gray-400">
                    <span>{usage.remaining} remaining today</span>
                    {usage.resets_at && (
                      <span className="flex items-center gap-1">
                        <Calendar size={11} />
                        Resets {formatDate(usage.resets_at)}
                      </span>
                    )}
                  </div>
                </div>
              )}
            </div>

            {/* Billing / Subscription management */}
            {isPro && subscription && (
              <div className="rounded-3xl border border-gray-200 bg-white p-6 shadow-[0_24px_70px_rgba(32,42,54,0.08)]">
                <div className="mb-5 flex items-center gap-3">
                  <div className="grid h-10 w-10 place-items-center rounded-full bg-amber-100 text-amber-700">
                    <Zap size={20} />
                  </div>
                  <h2 className="text-xl font-semibold text-[#202A36]">Subscription</h2>
                </div>

                <div className="mb-5 grid gap-3 sm:grid-cols-3">
                  <div className="rounded-2xl border border-gray-100 bg-gray-50 p-4">
                    <p className="mb-1 text-xs font-semibold uppercase tracking-wide text-gray-400">Plan</p>
                    <p className="font-semibold capitalize text-[#202A36]">{subscription.plan}</p>
                  </div>
                  <div className="rounded-2xl border border-gray-100 bg-gray-50 p-4">
                    <p className="mb-1 text-xs font-semibold uppercase tracking-wide text-gray-400">Amount</p>
                    <p className="font-semibold text-[#202A36]">{formatCurrency(subscription.price_usd)}/mo</p>
                  </div>
                  <div className="rounded-2xl border border-gray-100 bg-gray-50 p-4">
                    <p className="mb-1 text-xs font-semibold uppercase tracking-wide text-gray-400">Status</p>
                    <p className={`font-semibold capitalize ${subscription.status === "active" ? "text-emerald-600" : "text-gray-500"}`}>
                      {subscription.status}
                    </p>
                  </div>
                </div>

                {cancelSuccess && (
                  <div className="mb-4 flex items-center gap-2 rounded-2xl bg-emerald-50 px-4 py-3 text-sm text-emerald-700">
                    <CheckCircle2 size={15} />
                    Subscription cancelled. You keep Pro until the period ends.
                  </div>
                )}
                {cancelError && (
                  <div className="mb-4 flex items-center gap-2 rounded-2xl bg-red-50 px-4 py-3 text-sm text-red-700">
                    <AlertCircle size={15} />
                    {cancelError}
                  </div>
                )}

                {subscription.status === "active" && !cancelSuccess && (
                  <>
                    {!showCancelConfirm ? (
                      <button
                        type="button"
                        onClick={() => setShowCancelConfirm(true)}
                        className="inline-flex items-center gap-2 rounded-full border border-red-200 px-5 py-2.5 text-sm font-semibold text-red-600 transition-colors hover:bg-red-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-red-400 focus-visible:ring-offset-2"
                      >
                        <XCircle size={15} />
                        Cancel subscription
                      </button>
                    ) : (
                      <div className="rounded-2xl border border-red-100 bg-red-50 p-4">
                        <p className="mb-3 text-sm font-medium text-red-800">
                          Cancel your Pro subscription? You will keep access until{" "}
                          <strong>{formatDate(subscription.current_period_end)}</strong>.
                        </p>
                        <div className="flex gap-3">
                          <button
                            type="button"
                            onClick={handleCancel}
                            disabled={cancelling}
                            className="inline-flex items-center gap-2 rounded-full bg-red-600 px-5 py-2 text-sm font-semibold text-white transition-colors hover:bg-red-700 disabled:opacity-60"
                          >
                            {cancelling ? <Loader2 size={14} className="animate-spin" /> : null}
                            {cancelling ? "Cancelling…" : "Yes, cancel"}
                          </button>
                          <button
                            type="button"
                            onClick={() => setShowCancelConfirm(false)}
                            className="rounded-full border border-gray-200 bg-white px-5 py-2 text-sm font-semibold text-gray-700 transition-colors hover:bg-gray-50"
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
              <div className="rounded-3xl border border-gray-200 bg-white p-6 shadow-[0_24px_70px_rgba(32,42,54,0.08)]">
                <div className="mb-5 flex items-center gap-3">
                  <div className="grid h-10 w-10 place-items-center rounded-full bg-gray-100 text-[#202A36]">
                    <Receipt size={20} />
                  </div>
                  <h2 className="text-xl font-semibold text-[#202A36]">Billing history</h2>
                </div>

                <div className="overflow-hidden rounded-2xl border border-gray-200">
                  <table className="w-full text-sm">
                    <thead>
                      <tr className="border-b border-gray-200 bg-gray-50">
                        <th className="px-4 py-3 text-left text-xs font-semibold uppercase tracking-wide text-gray-500">Date</th>
                        <th className="px-4 py-3 text-left text-xs font-semibold uppercase tracking-wide text-gray-500">Plan</th>
                        <th className="px-4 py-3 text-left text-xs font-semibold uppercase tracking-wide text-gray-500">Period</th>
                        <th className="px-4 py-3 text-right text-xs font-semibold uppercase tracking-wide text-gray-500">Amount</th>
                        <th className="px-4 py-3 text-right text-xs font-semibold uppercase tracking-wide text-gray-500">Status</th>
                      </tr>
                    </thead>
                    <tbody>
                      {invoices.map((inv, i) => (
                        <tr key={inv.id} className={i < invoices.length - 1 ? "border-b border-gray-100" : ""}>
                          <td className="px-4 py-3 text-gray-700">{formatDate(inv.created_at)}</td>
                          <td className="px-4 py-3 capitalize text-gray-700">{inv.plan}</td>
                          <td className="px-4 py-3 text-gray-500">
                            {formatDate(inv.period_start)} – {formatDate(inv.period_end)}
                          </td>
                          <td className="px-4 py-3 text-right font-semibold text-[#202A36]">
                            {formatCurrency(inv.amount_usd)}
                          </td>
                          <td className="px-4 py-3 text-right">
                            <span className="inline-flex items-center gap-1 rounded-full bg-emerald-100 px-2.5 py-0.5 text-xs font-medium text-emerald-700">
                              <CheckCircle2 size={10} />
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
              <div className="rounded-3xl border border-dashed border-gray-300 bg-white p-8 text-center">
                <Receipt size={28} className="mx-auto mb-3 text-gray-300" />
                <p className="font-medium text-gray-500">No invoices yet</p>
                <p className="mt-1 text-sm text-gray-400">Upgrade to Pro to unlock 200 recommendations/day.</p>
                <button
                  type="button"
                  onClick={() => router.push("/plans")}
                  className="mt-4 inline-flex items-center gap-2 rounded-full bg-[#202A36] px-5 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-[#1a2229] active:scale-95"
                >
                  <Zap size={13} fill="currentColor" />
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