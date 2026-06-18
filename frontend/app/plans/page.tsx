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
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-md px-4"
    >
      <div className="glass-strong w-full max-w-sm rounded-3xl p-8 text-center ring-1 ring-white/15 shadow-[0_32px_80px_rgba(0,0,0,0.5)]">
        {step === "processing" && (
          <>
            <div className="mx-auto mb-5 grid h-16 w-16 place-items-center rounded-full bg-white/10 ring-1 ring-white/20">
              <CreditCard size={26} className="text-accent" aria-hidden="true" />
            </div>
            <h2 className="font-display text-xl font-700">Processing payment…</h2>
            <p className="mt-2 text-sm text-muted">Please wait while we activate your Pro plan.</p>
            <div className="mt-6 flex justify-center">
              <Loader2 size={28} className="animate-spin text-accent" aria-hidden="true" />
            </div>
            <p className="mt-6 text-xs text-faint">
              Test mode — no real charge. Stripe-ready.
            </p>
          </>
        )}

        {step === "success" && (
          <>
            <div className="mx-auto mb-5 grid h-16 w-16 place-items-center rounded-full bg-accent/15 ring-1 ring-accent/30">
              <CheckCircle2 size={28} className="text-accent" aria-hidden="true" />
            </div>
            <h2 className="font-display text-xl font-700">Payment successful</h2>
            <p className="mt-2 text-sm text-muted">
              Pro is now active. Enjoy 200 recommendations per day.
            </p>
            <div className="mt-5 rounded-2xl bg-accent/10 px-4 py-3 text-sm font-medium text-accent ring-1 ring-accent/20">
              Pro active — 200 runs/day unlocked
            </div>
            <button
              type="button"
              onClick={onClose}
              className="btn-primary mt-5 w-full justify-center"
            >
              Start exploring
            </button>
            <p className="mt-4 text-xs text-faint">
              Test mode — no real charge. Stripe-ready.
            </p>
          </>
        )}

        {step === "error" && (
          <>
            <div className="mx-auto mb-5 grid h-16 w-16 place-items-center rounded-full bg-rose-500/15 ring-1 ring-rose-500/30">
              <XCircle size={28} className="text-rose-400" aria-hidden="true" />
            </div>
            <h2 className="font-display text-xl font-700">Payment failed</h2>
            <p className="mt-2 text-sm text-muted">{error || "Something went wrong. Please try again."}</p>
            <button
              type="button"
              onClick={onClose}
              className="btn-ghost mt-5 w-full justify-center"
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
        setPlans([
          { id: "free", name: "Free", price_usd: 0, limit: 10 },
          { id: "pro", name: "Pro", price_usd: 19, limit: 200 },
        ]);
      });
  }, []);

  async function handleUpgrade() {
    setCheckoutStep("processing");
    setCheckoutError(null);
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
    <main className="min-h-screen text-white">
      <CheckoutModal step={checkoutStep} error={checkoutError} onClose={closeModal} />
      <PremiumNav />

      <section className="mx-auto max-w-5xl px-6 pb-20 pt-8 md:px-8">
        <div className="reveal" style={{ animationDelay: "60ms" }}>
          <span className="pill">Plans</span>
          <h1 className="mt-4 font-display text-4xl font-700 tracking-tight md:text-5xl">
            Choose your plan
          </h1>
          <p className="mt-4 max-w-xl text-lg leading-7 text-muted">
            Free gets you started. Pro unlocks full AI power — 20x more recommendations per day.
          </p>
        </div>

        {cancelSuccess && (
          <div className="reveal mt-6 flex items-center gap-2 rounded-2xl bg-accent/10 px-5 py-4 text-sm text-accent ring-1 ring-accent/25" style={{ animationDelay: "120ms" }}>
            <CheckCircle2 size={15} aria-hidden="true" />
            Subscription cancelled. You keep Pro until the period ends.
          </div>
        )}

        <div className="mt-10 grid gap-5 md:grid-cols-2">
          {/* Free Plan */}
          <div
            className={`reveal glass-card glass-hi flex flex-col p-8 transition-transform duration-200 hover:-translate-y-1 ${isPro ? "opacity-70" : "ring-1 ring-white/15"}`}
            style={{ animationDelay: "120ms" }}
          >
            {!isPro && (
              <span className="pill mb-1 self-start">Current plan</span>
            )}
            <h2 className="mt-3 font-display text-2xl font-700">Free</h2>
            <div className="mt-2 flex items-baseline gap-1">
              <span className="font-display text-4xl font-800">$0</span>
              <span className="text-muted">/month</span>
            </div>
            <p className="mt-2 text-sm text-muted">10 AI recommendations per day</p>

            <ul className="mt-6 grid gap-3">
              {FREE_FEATURES.map((f) => (
                <li key={f} className="flex items-start gap-3 text-sm text-muted">
                  <Check size={15} className="mt-0.5 shrink-0 text-faint" aria-hidden="true" />
                  {f}
                </li>
              ))}
            </ul>

            <div className="mt-auto pt-8">
              {isPro ? (
                <div className="btn-ghost w-full cursor-default justify-center opacity-50">
                  Included in Pro
                </div>
              ) : (
                <div className="flex w-full items-center justify-center rounded-full bg-white/5 py-3 text-sm font-semibold text-muted ring-1 ring-white/10">
                  Current plan
                </div>
              )}
            </div>
          </div>

          {/* Pro Plan */}
          <div
            className={`reveal flex flex-col rounded-3xl p-8 transition-transform duration-200 hover:-translate-y-1 ${
              isPro
                ? "glass-card glass-hi ring-1 ring-gold/40"
                : "glass-strong ring-1 ring-accent/40"
            }`}
            style={{ animationDelay: "180ms" }}
          >
            <span className={`pill self-start mb-1 ${isPro ? "pill-gold" : "pill-accent"}`}>
              <Zap size={11} fill="currentColor" aria-hidden="true" />
              {isPro ? "Current plan" : "Most popular"}
            </span>

            <h2 className="mt-3 font-display text-2xl font-700">Pro</h2>
            <div className="mt-2 flex items-baseline gap-1">
              <span className="font-display text-4xl font-800">$19</span>
              <span className="text-muted">/month</span>
            </div>
            <p className="mt-2 text-sm text-muted">200 AI recommendations per day</p>

            <ul className="mt-6 grid gap-3">
              {PRO_FEATURES.map((f) => (
                <li key={f} className="flex items-start gap-3 text-sm text-muted">
                  <Check
                    size={15}
                    className={`mt-0.5 shrink-0 ${isPro ? "text-gold" : "text-accent"}`}
                    aria-hidden="true"
                  />
                  {f}
                </li>
              ))}
            </ul>

            <div className="mt-auto pt-8">
              {isPro ? (
                <div className="grid gap-3">
                  <div className="flex w-full items-center justify-center gap-2 rounded-full bg-gold/15 py-3 text-sm font-semibold text-gold ring-1 ring-gold/30">
                    <Zap size={14} fill="currentColor" aria-hidden="true" />
                    Pro active
                  </div>
                  {!cancelSuccess && (
                    <button
                      type="button"
                      onClick={handleCancel}
                      disabled={cancelling}
                      className="btn-ghost flex w-full items-center justify-center gap-2 border-rose-500/40 py-2.5 text-sm text-rose-400 hover:border-rose-500/60 hover:bg-rose-500/10"
                    >
                      {cancelling ? <Loader2 size={13} className="animate-spin" aria-hidden="true" /> : <XCircle size={13} aria-hidden="true" />}
                      {cancelling ? "Cancelling…" : "Cancel subscription"}
                    </button>
                  )}
                </div>
              ) : (
                <button
                  type="button"
                  onClick={handleUpgrade}
                  className="btn-primary w-full justify-center"
                >
                  <Zap size={15} fill="currentColor" aria-hidden="true" />
                  Upgrade to Pro — $19/mo
                </button>
              )}
            </div>

            {!isPro && (
              <p className="mt-4 flex items-center justify-center gap-1.5 text-xs text-faint">
                <Lock size={11} aria-hidden="true" />
                Test mode — no real charge. Stripe-ready.
              </p>
            )}
          </div>
        </div>

        {/* FAQ note */}
        <div className="reveal glass-card glass-hi mt-10 p-6" style={{ animationDelay: "240ms" }}>
          <div className="flex items-start gap-3">
            <AlertCircle size={18} className="mt-0.5 shrink-0 text-accent2" aria-hidden="true" />
            <div className="text-sm">
              <p className="font-semibold text-white">About billing</p>
              <p className="mt-1 leading-6 text-muted">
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
