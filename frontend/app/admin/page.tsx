"use client";

import {
  AlertCircle,
  BadgeCheck,
  Building2,
  CheckCircle2,
  DollarSign,
  Globe,
  Loader2,
  MapPin,
  RefreshCw,
  ShieldCheck,
  Sparkles,
  Users,
  XCircle,
} from "lucide-react";
import { useCallback, useEffect, useState } from "react";

import { AdminGuard } from "@/components/AdminGuard";
import { PremiumNav } from "@/components/PremiumNav";
import { StatusBadge } from "@/components/StatusBadge";
import {
  apiAdminBusinesses,
  apiAdminReview,
  apiAdminStats,
  apiAdminUsers,
} from "@/lib/authClient";

// ─── Types ────────────────────────────────────────────────────────────────────

type Stats = {
  total_users?: number;
  users_by_plan?: Record<string, number>;
  users_by_role?: Record<string, number>;
  businesses_by_status?: Record<string, number>;
  revenue_usd?: number;
};

type AdminUser = {
  id: string;
  email: string;
  full_name: string;
  role: string;
  plan: string;
  created_at: string;
};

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
  owner_user_id?: string;
};

// ─── Page ─────────────────────────────────────────────────────────────────────

export default function AdminPage() {
  return (
    <AdminGuard>
      <AdminDashboard />
    </AdminGuard>
  );
}

function AdminDashboard() {
  const [stats, setStats] = useState<Stats | null>(null);
  const [users, setUsers] = useState<AdminUser[]>([]);
  const [queue, setQueue] = useState<Business[]>([]);
  const [statsLoading, setStatsLoading] = useState(true);
  const [usersLoading, setUsersLoading] = useState(true);
  const [queueLoading, setQueueLoading] = useState(true);
  const [statsError, setStatsError] = useState<string | null>(null);
  const [usersError, setUsersError] = useState<string | null>(null);
  const [queueError, setQueueError] = useState<string | null>(null);

  const loadStats = useCallback(async () => {
    setStatsLoading(true);
    setStatsError(null);
    try {
      const s = await apiAdminStats();
      setStats(s as Stats);
    } catch (err) {
      setStatsError(err instanceof Error ? err.message : "Failed to load stats.");
      setStats(null);
    } finally {
      setStatsLoading(false);
    }
  }, []);

  const loadUsers = useCallback(async () => {
    setUsersLoading(true);
    setUsersError(null);
    try {
      const u = await apiAdminUsers();
      setUsers(Array.isArray(u) ? (u as AdminUser[]) : []);
    } catch (err) {
      setUsersError(err instanceof Error ? err.message : "Failed to load users.");
      setUsers([]);
    } finally {
      setUsersLoading(false);
    }
  }, []);

  const loadQueue = useCallback(async () => {
    setQueueLoading(true);
    setQueueError(null);
    try {
      const q = await apiAdminBusinesses("under_review");
      setQueue(Array.isArray(q) ? (q as Business[]) : []);
    } catch (err) {
      setQueueError(err instanceof Error ? err.message : "Failed to load review queue.");
      setQueue([]);
    } finally {
      setQueueLoading(false);
    }
  }, []);

  useEffect(() => {
    loadStats();
    loadUsers();
    loadQueue();
  }, [loadStats, loadUsers, loadQueue]);

  function handleReviewed(id: string) {
    setQueue((prev) => prev.filter((b) => b.id !== id));
  }

  return (
    <main className="min-h-screen text-white">
      <PremiumNav />
      <section className="mx-auto max-w-7xl px-6 pb-20 pt-8">
        {/* Header */}
        <div className="mb-10 flex flex-wrap items-end justify-between gap-4 reveal" style={{ animationDelay: "60ms" }}>
          <div>
            <span className="pill">
              <ShieldCheck size={13} className="text-accent" aria-hidden="true" />
              Admin Portal
            </span>
            <h1 className="mt-4 font-display text-5xl font-800 leading-none tracking-tight">
              Control Centre
            </h1>
            <p className="mt-3 text-lg text-muted">
              Manage users, review sponsorship applications, and track revenue.
            </p>
          </div>
          <button
            type="button"
            onClick={() => {
              loadStats();
              loadUsers();
              loadQueue();
            }}
            className="btn-ghost flex items-center gap-2 text-sm"
          >
            <RefreshCw size={14} aria-hidden="true" />
            Refresh all
          </button>
        </div>

        {/* Stats */}
        <div className="reveal" style={{ animationDelay: "120ms" }}>
          <StatsSection stats={stats} loading={statsLoading} error={statsError} />
        </div>

        {/* Review queue */}
        <div className="mt-12 reveal" style={{ animationDelay: "200ms" }}>
          <div className="mb-6 flex items-center justify-between">
            <div className="flex items-center gap-3">
              <div className="flex h-9 w-9 items-center justify-center rounded-full bg-gold/15 ring-1 ring-gold/30">
                <ShieldCheck size={18} className="text-gold" aria-hidden="true" />
              </div>
              <div>
                <h2 className="font-display text-xl font-700">Sponsorship Review Queue</h2>
                <p className="text-sm text-muted">
                  Borderline AI scores awaiting manual decision
                </p>
              </div>
            </div>
            {!queueLoading && (
              <span className="pill pill-gold">
                {queue.length} pending
              </span>
            )}
          </div>

          {queueLoading ? (
            <LoadingCard />
          ) : queueError ? (
            <ErrorCard message={queueError} onRetry={loadQueue} />
          ) : queue.length === 0 ? (
            <div className="glass-card glass-hi p-10 text-center">
              <div className="mx-auto mb-4 flex h-14 w-14 items-center justify-center rounded-full bg-accent/15 ring-1 ring-accent/30">
                <CheckCircle2 size={24} className="text-accent" aria-hidden="true" />
              </div>
              <p className="font-display font-700 text-white">Queue is clear</p>
              <p className="mt-1 text-sm text-muted">
                No businesses awaiting manual review right now.
              </p>
            </div>
          ) : (
            <div className="grid gap-5">
              {queue.map((biz, i) => (
                <ReviewCard
                  key={biz.id}
                  business={biz}
                  onReviewed={handleReviewed}
                  delay={i * 80}
                />
              ))}
            </div>
          )}
        </div>

        {/* Users table */}
        <div className="mt-12 reveal" style={{ animationDelay: "280ms" }}>
          <div className="mb-6 flex items-center gap-3">
            <div className="flex h-9 w-9 items-center justify-center rounded-full bg-accent2/15 ring-1 ring-accent2/30">
              <Users size={18} className="text-accent2" aria-hidden="true" />
            </div>
            <div>
              <h2 className="font-display text-xl font-700">Users</h2>
              <p className="text-sm text-muted">All registered accounts</p>
            </div>
          </div>

          {usersLoading ? (
            <LoadingCard />
          ) : usersError ? (
            <ErrorCard message={usersError} onRetry={loadUsers} />
          ) : (
            <UsersTable users={users} />
          )}
        </div>
      </section>
    </main>
  );
}

// ─── Stats Section ────────────────────────────────────────────────────────────

function StatsSection({
  stats,
  loading,
  error,
}: {
  stats: Stats | null;
  loading: boolean;
  error: string | null;
}) {
  if (loading) {
    return (
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {[...Array(4)].map((_, i) => (
          <div
            key={i}
            className="h-28 glass-card animate-pulse"
          />
        ))}
      </div>
    );
  }

  if (error) {
    return (
      <div
        role="alert"
        className="flex items-center gap-3 rounded-2xl bg-rose-500/10 border border-rose-500/20 px-5 py-4 text-sm text-rose-400"
      >
        <AlertCircle size={16} className="shrink-0" aria-hidden="true" />
        {error}
      </div>
    );
  }

  const cards = [
    {
      label: "Total Users",
      value: stats?.total_users ?? "—",
      icon: <Users size={20} />,
      sub: stats?.users_by_role
        ? Object.entries(stats.users_by_role)
            .map(([k, v]) => `${k}: ${v}`)
            .join(" · ")
        : null,
      accent: "text-accent",
    },
    {
      label: "By Plan",
      value: stats?.users_by_plan
        ? `${stats.users_by_plan.pro ?? 0} pro`
        : "—",
      icon: <BadgeCheck size={20} />,
      sub: stats?.users_by_plan
        ? `${stats.users_by_plan.free ?? 0} free · ${stats.users_by_plan.pro ?? 0} pro`
        : null,
      accent: "text-gold",
    },
    {
      label: "Businesses",
      value: stats?.businesses_by_status
        ? Object.values(stats.businesses_by_status).reduce((a, b) => a + b, 0)
        : "—",
      icon: <Building2 size={20} />,
      sub: stats?.businesses_by_status
        ? Object.entries(stats.businesses_by_status)
            .map(([k, v]) => `${k}: ${v}`)
            .join(" · ")
        : null,
      accent: "text-accent2",
    },
    {
      label: "Revenue",
      value: stats?.revenue_usd !== undefined ? `$${stats.revenue_usd.toLocaleString()}` : "—",
      icon: <DollarSign size={20} />,
      sub: "Simulated billing",
      accent: "text-accent",
    },
  ];

  return (
    <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
      {cards.map((card, i) => (
        <div
          key={card.label}
          className="glass-card glass-hi p-6 hover:-translate-y-1 transition-transform duration-200 reveal"
          style={{ animationDelay: `${i * 70}ms` }}
        >
          <div className={`mb-3 flex h-10 w-10 items-center justify-center rounded-full bg-white/8 ${card.accent}`}>
            {card.icon}
          </div>
          <p className="text-xs font-semibold uppercase tracking-widest text-faint">
            {card.label}
          </p>
          <p className={`mt-1 font-display text-3xl font-700 ${card.accent}`}>{card.value}</p>
          {card.sub && (
            <p className="mt-1 text-xs text-faint truncate">{card.sub}</p>
          )}
        </div>
      ))}
    </div>
  );
}

// ─── Review Card ──────────────────────────────────────────────────────────────

function ReviewCard({
  business,
  onReviewed,
  delay = 0,
}: {
  business: Business;
  onReviewed: (id: string) => void;
  delay?: number;
}) {
  const [note, setNote] = useState("");
  const [approving, setApproving] = useState(false);
  const [rejecting, setRejecting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [done, setDone] = useState<"approved" | "rejected" | null>(null);

  async function decide(decision: "approve" | "reject") {
    const setter = decision === "approve" ? setApproving : setRejecting;
    setter(true);
    setError(null);
    try {
      await apiAdminReview(business.id, decision, note || undefined);
      setDone(decision === "approve" ? "approved" : "rejected");
      setTimeout(() => onReviewed(business.id), 1200);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Action failed. Please try again.");
    } finally {
      setter(false);
    }
  }

  const busy = approving || rejecting;

  if (done) {
    return (
      <div
        className={`glass-card p-8 text-center transition-all ${
          done === "approved"
            ? "ring-1 ring-accent/40"
            : "ring-1 ring-rose-500/30"
        }`}
      >
        <div className={`mx-auto mb-3 flex h-12 w-12 items-center justify-center rounded-full ${
          done === "approved" ? "bg-accent/15" : "bg-rose-500/15"
        }`}>
          {done === "approved" ? (
            <CheckCircle2 size={24} className="text-accent" aria-hidden="true" />
          ) : (
            <XCircle size={24} className="text-rose-400" aria-hidden="true" />
          )}
        </div>
        <p className="font-display font-700 text-white">
          {business.name} — {done === "approved" ? "Approved" : "Rejected"}
        </p>
        <p className="mt-1 text-sm text-muted">Removing from queue…</p>
      </div>
    );
  }

  return (
    <div className="glass-strong overflow-hidden rounded-3xl reveal" style={{ animationDelay: `${delay}ms` }}>
      {/* Header */}
      <div className="border-b border-white/8 px-8 py-6">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div>
            <div className="flex items-center gap-3 flex-wrap">
              <h3 className="font-display text-xl font-700 text-white">{business.name}</h3>
              <StatusBadge status={business.sponsorship_status} />
              <span className="pill capitalize">
                {business.category}
              </span>
            </div>
            <div className="mt-2 flex flex-wrap gap-4 text-sm text-muted">
              <span className="flex items-center gap-1.5">
                <Globe size={13} aria-hidden="true" />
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
                <MapPin size={13} aria-hidden="true" />
                {business.city}, {business.country}
              </span>
            </div>
          </div>
          {business.quality_score !== null && business.quality_score !== undefined && (
            <div className="text-right">
              <p className="text-xs font-semibold uppercase tracking-widest text-faint">
                AI Score
              </p>
              <p className="mt-0.5 font-display text-4xl font-700 text-accent">
                {business.quality_score}
                <span className="text-base text-faint">/100</span>
              </p>
            </div>
          )}
        </div>
      </div>

      {/* Description + AI assessment */}
      <div className="px-8 py-6 grid gap-5 lg:grid-cols-2">
        <div>
          <p className="mb-2 text-xs font-semibold uppercase tracking-widest text-faint">
            Business Description
          </p>
          <p className="text-sm leading-6 text-muted">{business.description || "—"}</p>
        </div>

        {business.ai_assessment && (
          <div className="rounded-2xl bg-white/5 border border-white/10 p-5">
            <div className="mb-3 flex items-center gap-2">
              <Sparkles size={15} className="text-accent" aria-hidden="true" />
              <p className="text-xs font-semibold uppercase tracking-widest text-faint">
                AI Assessment
              </p>
            </div>
            {business.ai_assessment.summary && (
              <p className="text-sm leading-6 text-muted">
                {business.ai_assessment.summary}
              </p>
            )}
            {business.ai_assessment.confidence && (
              <div className="mt-3 flex items-center gap-2">
                <span className="text-xs text-faint">Confidence:</span>
                <span className="text-xs font-semibold capitalize text-white">
                  {business.ai_assessment.confidence}
                </span>
              </div>
            )}
            {business.quality_score !== null && business.quality_score !== undefined && (
              <div className="mt-3">
                <div className="score-track">
                  <div
                    className="score-fill"
                    style={{ width: `${business.quality_score}%` }}
                  />
                </div>
              </div>
            )}
          </div>
        )}
      </div>

      {/* Actions */}
      <div className="border-t border-white/8 px-8 py-6">
        {error && (
          <div
            role="alert"
            className="mb-4 flex items-center gap-2 rounded-xl bg-rose-500/10 border border-rose-500/20 px-4 py-3 text-sm text-rose-400"
          >
            <AlertCircle size={14} className="shrink-0" aria-hidden="true" />
            {error}
          </div>
        )}
        <div className="flex flex-wrap items-center gap-4">
          <input
            type="text"
            value={note}
            onChange={(e) => setNote(e.target.value)}
            placeholder="Optional note for the business owner…"
            className="input-premium flex-1 min-w-48 text-sm"
          />
          <div className="flex gap-3">
            <button
              type="button"
              onClick={() => decide("reject")}
              disabled={busy}
              className="inline-flex items-center gap-2 rounded-full bg-rose-500/15 border border-rose-500/30 px-5 py-2.5 text-sm font-semibold text-rose-400 transition-all hover:bg-rose-500/25 disabled:opacity-50"
            >
              {rejecting ? (
                <Loader2 size={14} className="animate-spin" aria-hidden="true" />
              ) : (
                <XCircle size={14} aria-hidden="true" />
              )}
              Reject
            </button>
            <button
              type="button"
              onClick={() => decide("approve")}
              disabled={busy}
              className="btn-primary inline-flex items-center gap-2 disabled:opacity-50"
            >
              {approving ? (
                <Loader2 size={14} className="animate-spin" aria-hidden="true" />
              ) : (
                <CheckCircle2 size={14} aria-hidden="true" />
              )}
              Approve
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}

// ─── Users Table ──────────────────────────────────────────────────────────────

function UsersTable({ users }: { users: AdminUser[] }) {
  if (users.length === 0) {
    return (
      <div className="glass-card p-10 text-center">
        <p className="text-sm text-muted">No users found.</p>
      </div>
    );
  }

  return (
    <div className="glass-strong overflow-hidden rounded-3xl">
      <div className="overflow-x-auto">
        <table className="w-full text-sm">
          <thead>
            <tr className="border-b border-white/8">
              <th className="px-6 py-4 text-left text-xs font-semibold uppercase tracking-widest text-faint">
                Name
              </th>
              <th className="px-6 py-4 text-left text-xs font-semibold uppercase tracking-widest text-faint">
                Email
              </th>
              <th className="px-6 py-4 text-left text-xs font-semibold uppercase tracking-widest text-faint">
                Role
              </th>
              <th className="px-6 py-4 text-left text-xs font-semibold uppercase tracking-widest text-faint">
                Plan
              </th>
              <th className="px-6 py-4 text-left text-xs font-semibold uppercase tracking-widest text-faint">
                Joined
              </th>
            </tr>
          </thead>
          <tbody>
            {users.map((u, i) => (
              <tr
                key={u.id}
                className={`border-b border-white/5 transition-colors hover:bg-white/5 ${
                  i === users.length - 1 ? "border-b-0" : ""
                }`}
              >
                <td className="px-6 py-4 font-medium text-white">{u.full_name}</td>
                <td className="px-6 py-4 text-muted">{u.email}</td>
                <td className="px-6 py-4">
                  <span
                    className={`rounded-full px-2.5 py-0.5 text-xs font-semibold capitalize ${
                      u.role === "admin"
                        ? "bg-accent/15 text-accent ring-1 ring-accent/30"
                        : u.role === "business"
                        ? "bg-accent2/15 text-accent2 ring-1 ring-accent2/30"
                        : "pill"
                    }`}
                  >
                    {u.role}
                  </span>
                </td>
                <td className="px-6 py-4">
                  <span
                    className={`rounded-full px-2.5 py-0.5 text-xs font-semibold capitalize ${
                      u.plan === "pro"
                        ? "pill pill-gold"
                        : "pill"
                    }`}
                  >
                    {u.plan}
                  </span>
                </td>
                <td className="px-6 py-4 text-faint">
                  {u.created_at
                    ? new Date(u.created_at).toLocaleDateString("en-US", {
                        year: "numeric",
                        month: "short",
                        day: "numeric",
                      })
                    : "—"}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}

// ─── Helpers ──────────────────────────────────────────────────────────────────

function LoadingCard() {
  return (
    <div className="glass-card flex items-center justify-center p-14">
      <div className="flex flex-col items-center gap-3">
        <div className="h-7 w-7 rounded-full border-2 border-accent border-t-transparent animate-spin" />
        <p className="text-sm text-muted">Loading…</p>
      </div>
    </div>
  );
}

function ErrorCard({ message, onRetry }: { message: string; onRetry: () => void }) {
  return (
    <div className="glass-card p-8 text-center ring-1 ring-rose-500/20">
      <AlertCircle size={24} className="mx-auto mb-3 text-rose-400" aria-hidden="true" />
      <p className="text-sm font-medium text-rose-400">{message}</p>
      <button
        type="button"
        onClick={onRetry}
        className="btn-ghost mt-4 inline-flex items-center gap-2 text-xs"
      >
        <RefreshCw size={12} aria-hidden="true" />
        Retry
      </button>
    </div>
  );
}
