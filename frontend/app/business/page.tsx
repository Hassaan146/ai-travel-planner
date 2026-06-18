"use client";

import {
  AlertCircle,
  ArrowRight,
  BadgeCheck,
  Building2,
  CheckCircle2,
  CreditCard,
  Globe,
  Loader2,
  Mail,
  MapPin,
  RefreshCw,
  Send,
  Sparkles,
} from "lucide-react";
import { FormEvent, useCallback, useEffect, useState } from "react";

import { PremiumNav } from "@/components/PremiumNav";
import { StatusBadge } from "@/components/StatusBadge";
import { useAuth } from "@/lib/auth";
import {
  apiCreateBusiness,
  apiMyBusiness,
  apiSubmitBusiness,
  apiSubscribe,
} from "@/lib/authClient";

// ─── Types ───────────────────────────────────────────────────────────────────

type Business = {
  id: string;
  name: string;
  website: string;
  category: string;
  description: string;
  contact_email: string;
  country: string;
  city: string;
  sponsorship_status: string;
  quality_score: number | null;
  ai_assessment: {
    summary?: string;
    signals?: Record<string, unknown>;
    confidence?: string;
  } | null;
};

type Subscription = {
  status: string;
  plan: string;
  current_period_end?: string;
};

// ─── Main page ────────────────────────────────────────────────────────────────

export default function BusinessPage() {
  const { user, loading: authLoading } = useAuth();
  const [business, setBusiness] = useState<Business | null>(null);
  const [subscription, setSubscription] = useState<Subscription | null>(null);
  const [pageLoading, setPageLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const loadBusiness = useCallback(async () => {
    try {
      const [biz, sub] = await Promise.allSettled([
        apiMyBusiness(),
        fetch("/api/billing/subscription", {
          headers: {
            Authorization: `Bearer ${typeof window !== "undefined" ? localStorage.getItem("atp_token") : ""}`,
          },
        }).then((r) => (r.ok ? r.json() : null)),
      ]);
      setBusiness(biz.status === "fulfilled" ? (biz.value as Business) : null);
      setSubscription(sub.status === "fulfilled" ? (sub.value as Subscription) : null);
    } catch {
      setBusiness(null);
    } finally {
      setPageLoading(false);
    }
  }, []);

  useEffect(() => {
    if (!authLoading && user) {
      loadBusiness();
    } else if (!authLoading) {
      setPageLoading(false);
    }
  }, [authLoading, user, loadBusiness]);

  if (authLoading || pageLoading) {
    return (
      <main className="min-h-screen text-white">
        <PremiumNav />
        <div className="flex min-h-[60vh] items-center justify-center">
          <div className="flex flex-col items-center gap-4">
            <div className="h-8 w-8 rounded-full border-2 border-accent border-t-transparent animate-spin" />
            <p className="text-sm text-muted">Loading your business profile…</p>
          </div>
        </div>
      </main>
    );
  }

  if (!user) {
    return (
      <main className="min-h-screen text-white">
        <PremiumNav />
        <RoleNotice
          title="Sign in required"
          body="Please sign in to access the business portal."
          cta="Sign in"
          href="/login"
        />
      </main>
    );
  }

  if (user.role !== "business") {
    return (
      <main className="min-h-screen text-white">
        <PremiumNav />
        <RoleNotice
          title="Business account required"
          body="This area is for business partners only. Register a business account to get your company featured as a sponsored listing in AI-generated travel recommendations."
          cta="Register as a business"
          href="/register"
        />
      </main>
    );
  }

  const hasActiveSub =
    subscription?.status === "active" && subscription?.plan === "pro";

  return (
    <main className="min-h-screen text-white">
      <PremiumNav />
      <section className="mx-auto max-w-4xl px-6 pb-20 pt-8">
        {/* Header */}
        <div className="mb-10 reveal" style={{ animationDelay: "60ms" }}>
          <span className="pill">
            <Building2 size={13} className="text-accent" aria-hidden="true" />
            Business Portal
          </span>
          <h1 className="mt-4 font-display text-5xl font-800 leading-none tracking-tight">
            {business ? "Your Sponsorship" : "Partner with AI Travel Planner"}
          </h1>
          <p className="mt-4 max-w-2xl text-lg text-muted">
            {business
              ? "Manage your AI-powered sponsorship listing and review status."
              : "Get your hotel, flight, or tour featured in AI-generated travel recommendations to thousands of travellers."}
          </p>
        </div>

        {error && (
          <div
            role="alert"
            className="mb-6 flex items-start gap-3 rounded-2xl bg-rose-500/10 border border-rose-500/20 px-5 py-4 text-sm text-rose-400 reveal"
          >
            <AlertCircle size={16} className="mt-0.5 shrink-0" aria-hidden="true" />
            {error}
          </div>
        )}

        {!business ? (
          <OnboardingForm
            onCreated={(biz) => {
              setBusiness(biz as Business);
              setError(null);
            }}
            onError={setError}
          />
        ) : (
          <StatusDashboard
            business={business}
            hasActiveSub={hasActiveSub}
            onRefresh={loadBusiness}
            onError={setError}
            onBusinessUpdate={setBusiness}
          />
        )}
      </section>
    </main>
  );
}

// ─── Role Notice ─────────────────────────────────────────────────────────────

function RoleNotice({
  title,
  body,
  cta,
  href,
}: {
  title: string;
  body: string;
  cta: string;
  href: string;
}) {
  return (
    <div className="flex min-h-[60vh] items-center justify-center p-6">
      <div className="glass-card glass-hi max-w-sm w-full p-10 text-center reveal">
        <div className="mx-auto mb-6 flex h-16 w-16 items-center justify-center rounded-full bg-accent/15 ring-1 ring-accent/30">
          <Building2 size={32} className="text-accent" aria-hidden="true" />
        </div>
        <h2 className="font-display text-2xl font-700 text-white">{title}</h2>
        <p className="mt-3 text-sm text-muted">{body}</p>
        <a
          href={href}
          className="btn-primary mt-6 inline-flex items-center justify-center gap-2"
        >
          {cta}
          <ArrowRight size={14} aria-hidden="true" />
        </a>
      </div>
    </div>
  );
}

// ─── Onboarding Form ─────────────────────────────────────────────────────────

function OnboardingForm({
  onCreated,
  onError,
}: {
  onCreated: (biz: unknown) => void;
  onError: (msg: string) => void;
}) {
  const [submitting, setSubmitting] = useState(false);

  async function handleSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setSubmitting(true);
    const form = new FormData(e.currentTarget);
    const payload: Record<string, string> = {
      name: String(form.get("name") ?? ""),
      website: String(form.get("website") ?? ""),
      category: String(form.get("category") ?? "hotel"),
      description: String(form.get("description") ?? ""),
      contact_email: String(form.get("contact_email") ?? ""),
      country: String(form.get("country") ?? ""),
      city: String(form.get("city") ?? ""),
    };
    try {
      const biz = await apiCreateBusiness(payload);
      onCreated(biz);
    } catch (err) {
      onError(err instanceof Error ? err.message : "Failed to create business profile.");
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="glass-strong rounded-3xl p-8 reveal" style={{ animationDelay: "120ms" }}>
      <div className="mb-6 flex items-center gap-3">
        <div className="flex h-10 w-10 items-center justify-center rounded-full bg-accent/15 ring-1 ring-accent/30">
          <Building2 size={20} className="text-accent" aria-hidden="true" />
        </div>
        <h2 className="font-display text-xl font-700 text-white">Create your business profile</h2>
      </div>

      <form onSubmit={handleSubmit} className="grid gap-5">
        <div className="grid gap-5 md:grid-cols-2">
          <Field label="Business name" required>
            <input
              name="name"
              placeholder="e.g. Cappadocia Luxury Hotels"
              className="input-premium"
              required
            />
          </Field>
          <Field label="Website" required>
            <input
              name="website"
              type="url"
              placeholder="https://yourcompany.com"
              className="input-premium"
              required
            />
          </Field>
        </div>

        <div className="grid gap-5 md:grid-cols-2">
          <Field label="Category" required>
            <select name="category" className="input-premium" defaultValue="hotel">
              <option value="hotel">Hotel</option>
              <option value="flight">Flight</option>
              <option value="tour">Tour</option>
              <option value="other">Other</option>
            </select>
          </Field>
          <Field label="Contact email" required>
            <input
              name="contact_email"
              type="email"
              placeholder="partner@yourcompany.com"
              className="input-premium"
              required
            />
          </Field>
        </div>

        <div className="grid gap-5 md:grid-cols-2">
          <Field label="Country" required>
            <input
              name="country"
              placeholder="e.g. Turkey"
              className="input-premium"
              required
            />
          </Field>
          <Field label="City" required>
            <input
              name="city"
              placeholder="e.g. Istanbul"
              className="input-premium"
              required
            />
          </Field>
        </div>

        <Field label="Description" required>
          <textarea
            name="description"
            rows={4}
            placeholder="Tell us about your business, what makes it unique, and what type of travellers you serve."
            className="input-premium resize-none"
            required
          />
        </Field>

        <div className="flex justify-end pt-2">
          <button
            type="submit"
            disabled={submitting}
            className="btn-primary inline-flex items-center gap-2 disabled:opacity-60"
          >
            {submitting ? (
              <Loader2 size={16} className="animate-spin" aria-hidden="true" />
            ) : (
              <ArrowRight size={16} aria-hidden="true" />
            )}
            {submitting ? "Creating profile…" : "Create profile"}
          </button>
        </div>
      </form>
    </div>
  );
}

// ─── Status Dashboard ─────────────────────────────────────────────────────────

function StatusDashboard({
  business,
  hasActiveSub,
  onRefresh,
  onError,
  onBusinessUpdate,
}: {
  business: Business;
  hasActiveSub: boolean;
  onRefresh: () => Promise<void>;
  onError: (msg: string) => void;
  onBusinessUpdate: (biz: Business) => void;
}) {
  const [subscribing, setSubscribing] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [aiAssessing, setAiAssessing] = useState(false);
  const [subscribeSuccess, setSubscribeSuccess] = useState(false);
  const [subRequired, setSubRequired] = useState(false);

  async function handleSubscribe() {
    setSubscribing(true);
    onError("");
    try {
      await apiSubscribe("pro");
      setSubscribeSuccess(true);
      await onRefresh();
    } catch (err) {
      onError(err instanceof Error ? err.message : "Subscription failed. Please try again.");
    } finally {
      setSubscribing(false);
    }
  }

  async function handleSubmit() {
    setSubmitting(true);
    setSubRequired(false);
    onError("");
    setAiAssessing(false);
    try {
      setAiAssessing(true);
      const updated = await apiSubmitBusiness(business.id);
      onBusinessUpdate(updated as Business);
    } catch (err) {
      const e = err as Error & { status?: number };
      if (e.status === 402) {
        setSubRequired(true);
        onError("Subscription required before submitting for AI review.");
      } else {
        onError(e.message || "Submission failed. Please try again.");
      }
    } finally {
      setSubmitting(false);
      setAiAssessing(false);
    }
  }

  const canSubmit =
    business.sponsorship_status === "draft" ||
    business.sponsorship_status === "rejected";

  return (
    <div className="grid gap-5">
      {/* Business info card */}
      <div className="glass-card glass-hi p-8 reveal" style={{ animationDelay: "120ms" }}>
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div>
            <div className="flex items-center gap-3 flex-wrap">
              <h2 className="font-display text-2xl font-700 text-white">{business.name}</h2>
              <StatusBadge status={business.sponsorship_status} />
            </div>
            <div className="mt-3 flex flex-wrap gap-4 text-sm text-muted">
              <span className="flex items-center gap-1.5">
                <Globe size={14} aria-hidden="true" />
                <a
                  href={business.website}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="underline decoration-white/20 hover:text-white transition-colors"
                >
                  {business.website.replace(/^https?:\/\//, "")}
                </a>
              </span>
              <span className="flex items-center gap-1.5">
                <MapPin size={14} aria-hidden="true" />
                {business.city}, {business.country}
              </span>
              <span className="flex items-center gap-1.5">
                <Mail size={14} aria-hidden="true" />
                {business.contact_email}
              </span>
              <span className="pill capitalize">
                {business.category}
              </span>
            </div>
          </div>
          <button
            type="button"
            onClick={onRefresh}
            className="btn-ghost flex items-center gap-1.5 text-xs px-3 py-1.5"
          >
            <RefreshCw size={12} aria-hidden="true" />
            Refresh
          </button>
        </div>

        {business.description && (
          <p className="mt-4 text-sm leading-6 text-muted">{business.description}</p>
        )}
      </div>

      {/* Quality score */}
      {business.quality_score !== null && business.quality_score !== undefined && (
        <div className="glass-card glass-hi p-8 reveal" style={{ animationDelay: "180ms" }}>
          <h3 className="mb-4 text-xs font-semibold uppercase tracking-widest text-faint">
            AI Quality Score
          </h3>
          <div className="flex items-end gap-4">
            <span className="font-display text-6xl font-700 text-accent">
              {business.quality_score}
            </span>
            <span className="mb-2 text-lg text-faint">/100</span>
          </div>
          <div className="mt-4 score-track">
            <div
              className="score-fill"
              style={{ width: `${business.quality_score}%` }}
            />
          </div>
          {business.ai_assessment?.summary && (
            <div className="mt-5 rounded-2xl bg-white/5 border border-white/10 p-5">
              <p className="mb-2 text-xs font-semibold uppercase tracking-widest text-faint">
                AI Assessment
              </p>
              <p className="text-sm leading-6 text-muted">
                {business.ai_assessment.summary}
              </p>
              {business.ai_assessment.confidence && (
                <p className="mt-2 text-xs text-faint">
                  Confidence:{" "}
                  <span className="capitalize font-medium text-white">
                    {business.ai_assessment.confidence}
                  </span>
                </p>
              )}
            </div>
          )}
        </div>
      )}

      {/* AI assessing spinner */}
      {aiAssessing && (
        <div className="glass-strong rounded-3xl p-8 ring-1 ring-accent/30">
          <div className="flex items-center gap-4">
            <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full bg-accent/15 ring-1 ring-accent/30">
              <Sparkles size={22} className="animate-pulse text-accent" aria-hidden="true" />
            </div>
            <div>
              <p className="font-display font-700 text-white">AI assessing your business…</p>
              <p className="mt-1 text-sm text-muted">
                Researching your profile, scoring signals, and generating an assessment. This may
                take a few seconds.
              </p>
            </div>
            <Loader2 className="ml-auto animate-spin text-accent" size={20} aria-hidden="true" />
          </div>
        </div>
      )}

      {/* Subscription + actions */}
      <div className="glass-strong rounded-3xl p-8 reveal" style={{ animationDelay: "240ms" }}>
        <h3 className="mb-6 text-xs font-semibold uppercase tracking-widest text-faint">
          Sponsorship Actions
        </h3>

        {subRequired && (
          <div
            role="alert"
            className="mb-5 flex items-start gap-3 rounded-2xl bg-gold/10 border border-gold/20 px-5 py-4 text-sm text-gold"
          >
            <AlertCircle size={16} className="mt-0.5 shrink-0" aria-hidden="true" />
            <div>
              <p className="font-semibold">Subscription required</p>
              <p className="mt-1 text-gold/80">
                You need an active sponsorship subscription ($99/mo) before submitting for AI
                review. Subscribe below.
              </p>
            </div>
          </div>
        )}

        <div className="grid gap-4 md:grid-cols-2">
          {/* Subscribe card */}
          <div
            className={`rounded-2xl border p-6 ${
              hasActiveSub
                ? "border-accent/30 bg-accent/5"
                : "border-white/10 bg-white/3"
            }`}
          >
            <div className="mb-3 flex items-center gap-2">
              {hasActiveSub ? (
                <CheckCircle2 size={18} className="text-accent" aria-hidden="true" />
              ) : (
                <CreditCard size={18} className="text-muted" aria-hidden="true" />
              )}
              <h4 className="font-display font-700 text-white">
                {hasActiveSub ? "Subscription Active" : "Subscribe to Sponsor"}
              </h4>
            </div>
            {hasActiveSub ? (
              <p className="text-sm text-muted">
                Your $99/mo sponsorship subscription is active. You can submit for AI review.
              </p>
            ) : (
              <>
                <p className="text-sm text-muted">
                  Activate your sponsorship subscription to submit your business for AI review and
                  appear in travel recommendations.
                </p>
                <div className="mt-4 flex items-baseline gap-1">
                  <span className="font-display text-2xl font-700 text-white">$99</span>
                  <span className="text-sm text-faint">/month</span>
                </div>
                <button
                  type="button"
                  onClick={handleSubscribe}
                  disabled={subscribing}
                  className="btn-primary mt-4 inline-flex w-full items-center justify-center gap-2 disabled:opacity-60"
                >
                  {subscribing ? (
                    <>
                      <Loader2 size={14} className="animate-spin" aria-hidden="true" />
                      Processing payment…
                    </>
                  ) : subscribeSuccess ? (
                    <>
                      <CheckCircle2 size={14} aria-hidden="true" />
                      Subscribed!
                    </>
                  ) : (
                    <>
                      <CreditCard size={14} aria-hidden="true" />
                      Subscribe — $99/mo
                    </>
                  )}
                </button>
              </>
            )}
          </div>

          {/* Submit card */}
          <div
            className={`rounded-2xl border p-6 transition-opacity ${
              canSubmit ? "border-white/10 bg-white/3" : "border-white/5 bg-white/2 opacity-60"
            }`}
          >
            <div className="mb-3 flex items-center gap-2">
              <Send size={18} className="text-muted" aria-hidden="true" />
              <h4 className="font-display font-700 text-white">Submit for AI Review</h4>
            </div>
            <p className="text-sm text-muted">
              {business.sponsorship_status === "approved"
                ? "Your business is already approved and appears in sponsored listings."
                : business.sponsorship_status === "under_review"
                ? "Your business is currently under review. The AI is assessing your profile."
                : "Once subscribed, submit your business for AI quality assessment. High-scoring businesses are auto-approved."}
            </p>
            {canSubmit && (
              <button
                type="button"
                onClick={handleSubmit}
                disabled={submitting || !hasActiveSub}
                className="btn-ghost mt-4 inline-flex w-full items-center justify-center gap-2 disabled:opacity-50 disabled:pointer-events-none"
              >
                {submitting ? (
                  <>
                    <Loader2 size={14} className="animate-spin" aria-hidden="true" />
                    Submitting…
                  </>
                ) : (
                  <>
                    <Sparkles size={14} aria-hidden="true" />
                    Submit for AI review
                  </>
                )}
              </button>
            )}
            {business.sponsorship_status === "approved" && (
              <div className="mt-4 flex items-center gap-2 text-sm text-accent font-medium">
                <BadgeCheck size={16} aria-hidden="true" />
                Listed as sponsored partner
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}

// ─── Field ────────────────────────────────────────────────────────────────────

function Field({
  label,
  children,
  required,
}: {
  label: string;
  children: React.ReactNode;
  required?: boolean;
}) {
  return (
    <label className="grid gap-2">
      <span className="text-sm font-semibold text-muted">
        {label}
        {required && <span className="ml-1 text-rose-400" aria-hidden="true">*</span>}
      </span>
      {children}
    </label>
  );
}
