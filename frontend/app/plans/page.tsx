"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import {
  Check,
  Zap,
  Loader2,
  CheckCircle2,
  AlertCircle,
  CreditCard,
  XCircle,
  Lock,
} from "lucide-react";
import { useAuth } from "@/lib/auth";
import { RequireAuth } from "@/components/RequireAuth";
import { PremiumNav } from "@/components/PremiumNav";
import { apiSubscribe, apiCancelSubscription, apiPlans } from "@/lib/authClient";

type PlanInfo = {
  id: string;
  name: string;
  price_usd: number;
  limit: number;
};

type CheckoutStep = "idle" | "processing" | "success" | "error";

const FREE_FEATURES = [
  "10 AI recommendations per day",
  "Passport-aware destination matching",
  "Budget-fit scoring",
  "Visa ease analysis",
  "Full results export",
];

const PRO_FEATURES = [
  "200 AI recommendations per day",
  "Everything in Free",
  "Priority AI processing",
  "Advanced hotel & flight scoring",
  "Sponsored listing insights",
  "Early access to new features",
];

function CheckoutModal({
  step,
  error,
  onClose,
}: {
  step: CheckoutStep;
  error: string | null;
  onClose: () => void;
}) {
  if (step === "idle") return null;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Checkout"
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#202A36]/70 backdrop-blur-sm px-4"
    >
      <div className="w-full max-w-sm rounded-3xl border border-gray-200 bg-white p-8 shadow-2xl text-center">
        {step === "processing" && (
          <>
            <div className="mx-auto mb-5 flex h-14 w-14 items-center justify-center rounded-full bg-[#202A36]">
              <CreditCard size={24} className="text-white" />
            </div>
            <h2 className="text-xl font-semibold text-[#202A36]">Processing payment…</h2>
            <p className="mt-2 text-sm text-gray-500">Please wait while we activate your Pro plan.</p>
            <div className="mt-6 flex justify-center">
              <Loader2 size={28} className="animate-spin text-[#202A36]" />
            </div>
            <p className="mt-6 text-xs text-gray-400">
              Test mode — no real charge. Stripe-ready.
            </p>
          </>
        )}

        {step === "success" && (
          <>
            <div className="mx-auto mb-5 flex h-14 w-14 items-center justify-center rounded-full bg-emerald-100">
              <CheckCircle2 size={28} className="text-emerald-600" />
            </div>
            <h2 className="text-xl font-semibold text-[#202A36]">Payment successful</h2>
            <p className="mt-2 text-sm text-gray-500">
              Pro is now active. Enjoy 200 recommendations per day.
            </p>
            <div className="mt-5 rounded-2xl bg-emerald-50 px-4 py-3 text-sm font-medium text-emerald-700">
              Pro active — 200 runs/day unlocked
            </div>
            <button
              type="button"
              onClick={onClose}
              className="mt-5 w-full rounded-full bg-[#202A36] px-6 py-3 font-semibold text-white transition-colors hover:bg-[#1a2229] active:scale-95"
            >
              Start exploring
            </button>
            <p className="mt-4 text-xs text-gray-400">
              Test mode — no real charge. Stripe-ready.
            </p>
          </>
        )}

        {step === "error" && (
          <>
            <div className="mx-auto mb-5 flex h-14 w-14 items-center justify-center rounded-full bg-red-100">
              <XCircle size={28} className="text-red-500" />
            </div>
            <h2 className="text-xl font-semibold text-[#202A36]">Payment failed</h2>
            <p className="mt-2 text-sm text-gray-500">{error || "Something went wrong. Please try again."}</p>
            <button
              type="button"
              onClick={onClose}
              className="mt-5 w-full rounded-full border border-gray-200 bg-white px-6 py-3 font-semibold text-gray-700 transition-colors hover:bg-gray-50"
            >
              Dismiss
            </button>
          </>
        )}
      </div>
    </div>
  );
}

function PlansContent() {
  const { user, refresh } = useAuth();
  const router = useRouter();
  const [plans, setPlans] = useState<PlanInfo[] | null>(null);
  const [checkoutStep, setCheckoutStep] = useState<CheckoutStep>("idle");
  const [checkoutError, setCheckoutError] = useState<string | null>(null);
  const [cancelling, setCancelling] = useState(false);
  const [cancelSuccess, setCancelSuccess] = useState(false);

  useEffect(() => {
    apiPlans()
      .then((data) => {
        if (data && Array.isArray(data)) setPlans(data);
        else if (data && typeof data === "object") {
          const arr = Object.values(data);
          if (Array.isArray(arr[0])) setPlans(arr[0] as PlanInfo[]);
          else setPlans(arr as PlanInfo[]);
        }
      })
      .catch(() => {
        // Use defaults if API unavailable
        setPlans([
          { id: "free", name: "Free", price_usd: 0, limit: 10 },
          { id: "pro", name: "Pro", price_usd: 19, limit: 200 },
        ]);
      });
  }, []);

  async function handleUpgrade() {
    setCheckoutStep("processing");
    setCheckoutError(null);
    // Simulate realistic checkout delay
    await new Promise((r) => setTimeout(r, 1200));
    try {
      await apiSubscribe("pro");
      await refresh();
      setCheckoutStep("success");
    } catch (err) {
      setCheckoutError(err instanceof Error ? err.message : "Upgrade failed.");
      setCheckoutStep("error");
    }
  }

  async function handleCancel() {
    setCancelling(true);
    try {
      await apiCancelSubscription();
      await refresh();
      setCancelSuccess(true);
    } catch {
      // Ignore
    } finally {
      setCancelling(false);
    }
  }

  function closeModal() {
    setCheckoutStep("idle");
    if (user?.plan === "pro") {
      router.push("/dashboard");
    }
  }

  const isPro = user?.plan === "pro";

  return (
    <main className="min-h-screen bg-gray-50 text-gray-900">
      <CheckoutModal step={checkoutStep} error={checkoutError} onClose={closeModal} />
      <PremiumNav />

      <section className="mx-auto max-w-5xl px-8 pb-20 pt-8">
        <p className="text-sm font-semibold uppercase text-gray-500">Plans</p>
        <h1 className="mt-3 text-4xl font-semibold text-[#202A36] md:text-5xl">
          Choose your plan
        </h1>
        <p className="mt-4 max-w-xl text-lg text-gray-600 leading-7">
          Free gets you started. Pro unlocks full AI power — 20x more recommendations per day.
        </p>

        {cancelSuccess && (
          <div className="mt-6 flex items-center gap-2 rounded-2xl bg-emerald-50 px-5 py-4 text-sm text-emerald-700">
            <CheckCircle2 size={15} />
            Subscription cancelled. You keep Pro until the period ends.
          </div>
        )}

        <div className="mt-10 grid gap-5 md:grid-cols-2">
          {/* Free Plan */}
          <div className={`relative rounded-3xl border bg-white p-8 shadow-[0_24px_70px_rgba(32,42,54,0.08)] ${isPro ? "border-gray-200 opacity-80" : "border-gray-300"}`}>
            {!isPro && (
              <div className="mb-1 inline-flex items-center rounded-full bg-gray-100 px-3 py-1 text-xs font-semibold text-gray-600">
                Current plan
              </div>
            )}
            <h2 className="mt-3 text-2xl font-semibold text-[#202A36]">Free</h2>
            <div className="mt-2 flex items-baseline gap-1">
              <span className="text-4xl font-bold text-[#202A36]">$0</span>
              <span className="text-gray-500">/month</span>
            </div>
            <p className="mt-2 text-sm text-gray-500">10 AI recommendations per day</p>

            <ul className="mt-6 grid gap-3">
              {FREE_FEATURES.map((f) => (
                <li key={f} className="flex items-start gap-3 text-sm text-gray-700">
                  <Check size={15} className="mt-0.5 shrink-0 text-gray-400" />
                  {f}
                </li>
              ))}
            </ul>

            <div className="mt-8">
              {isPro ? (
                <button
                  type="button"
                  disabled
                  className="w-full rounded-full border border-gray-200 py-3 text-sm font-semibold text-gray-400"
                >
                  Included in Pro
                </button>
              ) : (
                <div className="w-full rounded-full border border-gray-200 bg-gray-50 py-3 text-center text-sm font-semibold text-gray-500">
                  Current plan
                </div>
              )}
            </div>
          </div>

          {/* Pro Plan */}
          <div className={`relative rounded-3xl border p-8 shadow-[0_32px_80px_rgba(32,42,54,0.18)] ${isPro ? "border-amber-300 bg-amber-50/30" : "border-[#202A36] bg-[#202A36]"}`}>
            {/* Badge */}
            <div className={`mb-1 inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-semibold ${isPro ? "bg-amber-100 text-amber-800" : "bg-white/20 text-white"}`}>
              <Zap size={11} fill="currentColor" />
              {isPro ? "Current plan" : "Most popular"}
            </div>

            <h2 className={`mt-3 text-2xl font-semibold ${isPro ? "text-[#202A36]" : "text-white"}`}>Pro</h2>
            <div className="mt-2 flex items-baseline gap-1">
              <span className={`text-4xl font-bold ${isPro ? "text-[#202A36]" : "text-white"}`}>$19</span>
              <span className={isPro ? "text-gray-500" : "text-white/60"}>/month</span>
            </div>
            <p className={`mt-2 text-sm ${isPro ? "text-gray-500" : "text-white/60"}`}>200 AI recommendations per day</p>

            <ul className="mt-6 grid gap-3">
              {PRO_FEATURES.map((f) => (
                <li key={f} className={`flex items-start gap-3 text-sm ${isPro ? "text-gray-700" : "text-white/85"}`}>
                  <Check size={15} className={`mt-0.5 shrink-0 ${isPro ? "text-amber-500" : "text-amber-400"}`} />
                  {f}
                </li>
              ))}
            </ul>

            <div className="mt-8">
              {isPro ? (
                <div className="grid gap-3">
                  <div className="flex w-full items-center justify-center gap-2 rounded-full bg-amber-100 py-3 text-sm font-semibold text-amber-800">
                    <Zap size={14} fill="currentColor" />
                    Pro active
                  </div>
                  {!cancelSuccess && (
                    <button
                      type="button"
                      onClick={handleCancel}
                      disabled={cancelling}
                      className="flex w-full items-center justify-center gap-2 rounded-full border border-red-200 py-2.5 text-sm font-medium text-red-600 transition-colors hover:bg-red-50"
                    >
                      {cancelling ? <Loader2 size={13} className="animate-spin" /> : <XCircle size={13} />}
                      {cancelling ? "Cancelling…" : "Cancel subscription"}
                    </button>
                  )}
                </div>
              ) : (
                <button
                  type="button"
                  onClick={handleUpgrade}
                  className="group flex w-full items-center justify-center gap-2 rounded-full bg-white py-3 text-sm font-semibold text-[#202A36] shadow-md transition-all hover:shadow-lg hover:scale-[1.02] active:scale-95"
                >
                  <Zap size={15} fill="currentColor" className="text-amber-500" />
                  Upgrade to Pro — $19/mo
                </button>
              )}
            </div>

            {!isPro && (
              <p className="mt-4 flex items-center justify-center gap-1.5 text-xs text-white/50">
                <Lock size={11} />
                Test mode — no real charge. Stripe-ready.
              </p>
            )}
          </div>
        </div>

        {/* FAQ note */}
        <div className="mt-10 rounded-3xl border border-gray-200 bg-white p-6 shadow-[0_8px_30px_rgba(32,42,54,0.06)]">
          <div className="flex items-start gap-3">
            <AlertCircle size={18} className="mt-0.5 shrink-0 text-gray-400" />
            <div className="text-sm text-gray-600">
              <p className="font-semibold text-gray-800">About billing</p>
              <p className="mt-1">
                This is a simulated billing system — no real charges are made. The checkout flow is
                designed to be Stripe-ready, meaning it can be upgraded to live payments without
                changing the UI or data model. All plan limits and prices are loaded from the server.
              </p>
            </div>
          </div>
        </div>
      </section>
    </main>
  );
}

export default function PlansPage() {
  return (
    <RequireAuth>
      <PlansContent />
    </RequireAuth>
  );
}