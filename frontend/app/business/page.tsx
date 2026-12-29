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
      <main className="min-h-screen bg-gray-50">
        <PremiumNav />
        <div className="flex min-h-[60vh] items-center justify-center">
          <div className="flex flex-col items-center gap-4">
            <div className="h-8 w-8 rounded-full border-2 border-[#202A36] border-t-transparent animate-spin" />
            <p className="text-sm text-gray-500">Loading your business profile…</p>
          </div>
        </div>
      </main>
    );
  }

  // Not logged in or wrong role
  if (!user) {
    return (
      <main className="min-h-screen bg-gray-50">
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
      <main className="min-h-screen bg-gray-50">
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
    <main className="min-h-screen bg-gray-50 text-gray-900">
      <PremiumNav />
      <section className="mx-auto max-w-4xl px-6 pb-20 pt-8">
        {/* Header */}
        <div className="mb-10">
          <p className="text-sm font-semibold uppercase tracking-widest text-gray-400">
            Business Portal
          </p>
          <h1 className="mt-3 text-5xl font-semibold leading-none text-[#202A36]">
            {business ? "Your Sponsorship" : "Partner with SkyElite"}
          </h1>
          <p className="mt-4 max-w-2xl text-lg text-gray-500">
            {business
              ? "Manage your AI-powered sponsorship listing and review status."
              : "Get your hotel, flight, or tour featured in AI-generated travel recommendations to thousands of travellers."}
          </p>
        </div>

        {error && (
          <div
            role="alert"
            className="mb-6 flex items-start gap-3 rounded-2xl bg-red-50 border border-red-100 px-5 py-4 text-sm text-red-700"
          >
            <AlertCircle size={16} className="mt-0.5 shrink-0" />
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
      <div className="max-w-sm w-full rounded-3xl bg-white border border-gray-200 shadow-[0_24px_70px_rgba(32,42,54,0.08)] p-10 text-center">
        <div className="mx-auto mb-6 flex h-16 w-16 items-center justify-center rounded-full bg-[#202A36]/5">
          <Building2 size={32} className="text-[#202A36]" />
        </div>
        <h2 className="text-2xl font-semibold text-[#202A36]">{title}</h2>
        <p className="mt-3 text-sm text-gray-500">{body}</p>
        <a
          href={href}
          className="mt-6 inline-flex items-center justify-center gap-2 rounded-full bg-[#202A36] px-6 py-3 text-sm font-semibold text-white transition-colors hover:bg-[#1a2229]"
        >
          {cta}
          <ArrowRight size={14} />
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
    <div className="rounded-3xl bg-white border border-gray-200 shadow-[0_24px_70px_rgba(32,42,54,0.08)] p-8">
      <div className="mb-6 flex items-center gap-3">
        <div className="flex h-10 w-10 items-center justify-center rounded-full bg-[#202A36]/5">
          <Building2 size={20} className="text-[#202A36]" />
        </div>
        <h2 className="text-xl font-semibold text-[#202A36]">Create your business profile</h2>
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
            className="inline-flex items-center gap-2 rounded-full bg-[#202A36] px-6 py-3 text-sm font-semibold text-white transition-colors hover:bg-[#1a2229] disabled:opacity-60"
          >
            {submitting ? (
              <Loader2 size={16} className="animate-spin" />
            ) : (
              <ArrowRight size={16} />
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
      <div className="rounded-3xl bg-white border border-gray-200 shadow-[0_24px_70px_rgba(32,42,54,0.08)] p-8">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div>
            <div className="flex items-center gap-3 flex-wrap">
              <h2 className="text-2xl font-semibold text-[#202A36]">{business.name}</h2>
              <StatusBadge status={business.sponsorship_status} />
            </div>
            <div className="mt-3 flex flex-wrap gap-4 text-sm text-gray-500">
              <span className="flex items-center gap-1.5">
                <Globe size={14} />
                <a
                  href={business.website}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="underline hover:text-[#202A36]"
                >
                  {business.website.replace(/^https?:\/\//, "")}
                </a>
              </span>
              <span className="flex items-center gap-1.5">
                <MapPin size={14} />
                {business.city}, {business.country}
              </span>
              <span className="flex items-center gap-1.5">
                <Mail size={14} />
                {business.contact_email}
              </span>
              <span className="capitalize rounded-full bg-gray-100 px-2.5 py-0.5 text-xs font-medium text-gray-600">
                {business.category}
              </span>
            </div>
          </div>
          <button
            type="button"
            onClick={onRefresh}
            className="flex items-center gap-1.5 rounded-full border border-gray-200 px-3 py-1.5 text-xs font-medium text-gray-500 transition-colors hover:bg-gray-50"
          >
            <RefreshCw size={12} />
            Refresh
          </button>
        </div>

        {business.description && (
          <p className="mt-4 text-sm leading-6 text-gray-600">{business.description}</p>
        )}
      </div>

      {/* Quality score */}
      {business.quality_score !== null && business.quality_score !== undefined && (
        <div className="rounded-3xl bg-white border border-gray-200 shadow-[0_24px_70px_rgba(32,42,54,0.08)] p-8">
          <h3 className="mb-4 text-sm font-semibold uppercase tracking-widest text-gray-400">
            AI Quality Score
          </h3>
          <div className="flex items-end gap-4">
            <span className="text-6xl font-semibold text-[#202A36]">
              {business.quality_score}
            </span>
            <span className="mb-2 text-lg text-gray-400">/100</span>
          </div>
          <div className="mt-4 score-track">
            <div
              className="score-fill"
              style={{ width: `${business.quality_score}%` }}
            />
          </div>
          {business.ai_assessment?.summary && (
            <div className="mt-5 rounded-2xl bg-gray-50 border border-gray-100 p-5">
              <p className="mb-2 text-xs font-semibold uppercase tracking-widest text-gray-400">
                AI Assessment
              </p>
              <p className="text-sm leading-6 text-gray-600">
                {business.ai_assessment.summary}
              </p>
              {business.ai_assessment.confidence && (
                <p className="mt-2 text-xs text-gray-400">
                  Confidence:{" "}
                  <span className="capitalize font-medium text-gray-600">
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
        <div className="rounded-3xl bg-[#202A36] p-8 text-white">
          <div className="flex items-center gap-4">
            <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full bg-white/10">
              <Sparkles size={22} className="animate-pulse" />
            </div>
            <div>
              <p className="font-semibold">AI assessing your business…</p>
              <p className="mt-1 text-sm text-white/60">
                Researching your profile, scoring signals, and generating an assessment. This may
                take a few seconds.
              </p>
            </div>
            <Loader2 className="ml-auto animate-spin text-white/60" size={20} />
          </div>
        </div>
      )}

      {/* Subscription + actions */}
      <div className="rounded-3xl bg-white border border-gray-200 shadow-[0_24px_70px_rgba(32,42,54,0.08)] p-8">
        <h3 className="mb-6 text-sm font-semibold uppercase tracking-widest text-gray-400">
          Sponsorship Actions
        </h3>

        {subRequired && (
          <div
            role="alert"
            className="mb-5 flex items-start gap-3 rounded-2xl bg-amber-50 border border-amber-100 px-5 py-4 text-sm text-amber-700"
          >
            <AlertCircle size={16} className="mt-0.5 shrink-0" />
            <div>
              <p className="font-semibold">Subscription required</p>
              <p className="mt-1 text-amber-600">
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
                ? "border-emerald-100 bg-emerald-50"
                : "border-gray-200 bg-gray-50"
            }`}
          >
            <div className="mb-3 flex items-center gap-2">
              {hasActiveSub ? (
                <CheckCircle2 size={18} className="text-emerald-600" />
              ) : (
                <CreditCard size={18} className="text-[#202A36]" />
              )}
              <h4 className="font-semibold text-[#202A36]">
                {hasActiveSub ? "Subscription Active" : "Subscribe to Sponsor"}
              </h4>
            </div>
            {hasActiveSub ? (
              <p className="text-sm text-emerald-700">
                Your $99/mo sponsorship subscription is active. You can submit for AI review.
              </p>
            ) : (
              <>
                <p className="text-sm text-gray-500">
                  Activate your sponsorship subscription to submit your business for AI review and
                  appear in travel recommendations.
                </p>
                <div className="mt-4 flex items-baseline gap-1">
                  <span className="text-2xl font-semibold text-[#202A36]">$99</span>
                  <span className="text-sm text-gray-400">/month</span>
                </div>
                <button
                  type="button"
                  onClick={handleSubscribe}
                  disabled={subscribing}
                  className="mt-4 inline-flex w-full items-center justify-center gap-2 rounded-full bg-[#202A36] px-4 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-[#1a2229] disabled:opacity-60"
                >
                  {subscribing ? (
                    <>
                      <Loader2 size={14} className="animate-spin" />
                      Processing payment…
                    </>
                  ) : subscribeSuccess ? (
                    <>
                      <CheckCircle2 size={14} />
                      Subscribed!
                    </>
                  ) : (
                    <>
                      <CreditCard size={14} />
                      Subscribe — $99/mo
                    </>
                  )}
                </button>
              </>
            )}
          </div>

          {/* Submit card */}
          <div
            className={`rounded-2xl border p-6 ${
              canSubmit ? "border-gray-200 bg-gray-50" : "border-gray-100 bg-gray-50/50 opacity-60"
            }`}
          >
            <div className="mb-3 flex items-center gap-2">
              <Send size={18} className="text-[#202A36]" />
              <h4 className="font-semibold text-[#202A36]">Submit for AI Review</h4>
            </div>
            <p className="text-sm text-gray-500">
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
                className="mt-4 inline-flex w-full items-center justify-center gap-2 rounded-full border border-[#202A36] px-4 py-2.5 text-sm font-semibold text-[#202A36] transition-colors hover:bg-[#202A36] hover:text-white disabled:opacity-50 disabled:pointer-events-none"
              >
                {submitting ? (
                  <>
                    <Loader2 size={14} className="animate-spin" />
                    Submitting…
                  </>
                ) : (
                  <>
                    <Sparkles size={14} />
                    Submit for AI review
                  </>
                )}
              </button>
            )}
            {business.sponsorship_status === "approved" && (
              <div className="mt-4 flex items-center gap-2 text-sm text-emerald-600 font-medium">
                <BadgeCheck size={16} />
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
      <span className="text-sm font-semibold text-gray-700">
        {label}
        {required && <span className="ml-1 text-red-400">*</span>}
      </span>
      {children}
    </label>
  );
}
