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
    <main className="min-h-screen bg-gray-50 text-gray-900">
      <PremiumNav />
      <section className="mx-auto max-w-7xl px-6 pb-20 pt-8">
        {/* Header */}
        <div className="mb-10 flex flex-wrap items-end justify-between gap-4">
          <div>
            <p className="text-sm font-semibold uppercase tracking-widest text-gray-400">
              Admin Portal
            </p>
            <h1 className="mt-3 text-5xl font-semibold leading-none text-[#202A36]">
              Control Centre
            </h1>
            <p className="mt-3 text-lg text-gray-500">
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
            className="flex items-center gap-2 rounded-full border border-gray-200 bg-white px-4 py-2 text-sm font-medium text-gray-600 shadow-sm transition-colors hover:bg-gray-50"
          >
            <RefreshCw size={14} />
            Refresh all
          </button>
        </div>

        {/* Stats */}
        <StatsSection stats={stats} loading={statsLoading} error={statsError} />

        {/* Review queue — the demo centerpiece */}
        <div className="mt-10">
          <div className="mb-5 flex items-center justify-between">
            <div className="flex items-center gap-3">
              <div className="flex h-9 w-9 items-center justify-center rounded-full bg-amber-100">
                <ShieldCheck size={18} className="text-amber-600" />
              </div>
              <div>
                <h2 className="text-xl font-semibold text-[#202A36]">Sponsorship Review Queue</h2>
                <p className="text-sm text-gray-500">
                  Borderline AI scores awaiting manual decision
                </p>
              </div>
            </div>
            {!queueLoading && (
              <span className="rounded-full bg-amber-100 px-3 py-1 text-xs font-semibold text-amber-700">
                {queue.length} pending
              </span>
            )}
          </div>

          {queueLoading ? (
            <LoadingCard />
          ) : queueError ? (
            <ErrorCard message={queueError} onRetry={loadQueue} />
          ) : queue.length === 0 ? (
            <div className="rounded-3xl border border-gray-200 bg-white p-10 text-center shadow-[0_24px_70px_rgba(32,42,54,0.08)]">
              <div className="mx-auto mb-4 flex h-14 w-14 items-center justify-center rounded-full bg-emerald-50">
                <CheckCircle2 size={24} className="text-emerald-500" />
              </div>
              <p className="font-semibold text-[#202A36]">Queue is clear</p>
              <p className="mt-1 text-sm text-gray-500">
                No businesses awaiting manual review right now.
              </p>
            </div>
          ) : (
            <div className="grid gap-5">
              {queue.map((biz) => (
                <ReviewCard
                  key={biz.id}
                  business={biz}
                  onReviewed={handleReviewed}
                />
              ))}
            </div>
          )}
        </div>

        {/* Users table */}
        <div className="mt-10">
          <div className="mb-5 flex items-center gap-3">
            <div className="flex h-9 w-9 items-center justify-center rounded-full bg-[#202A36]/5">
              <Users size={18} className="text-[#202A36]" />
            </div>
            <div>
              <h2 className="text-xl font-semibold text-[#202A36]">Users</h2>
              <p className="text-sm text-gray-500">All registered accounts</p>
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
            className="h-28 rounded-3xl bg-white border border-gray-200 shadow-[0_24px_70px_rgba(32,42,54,0.08)] animate-pulse"
          />
        ))}
      </div>
    );
  }

  if (error) {
    return (
      <div
        role="alert"
        className="flex items-center gap-3 rounded-2xl bg-red-50 border border-red-100 px-5 py-4 text-sm text-red-700"
      >
        <AlertCircle size={16} className="shrink-0" />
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
    },
    {
      label: "Revenue",
      value: stats?.revenue_usd !== undefined ? `$${stats.revenue_usd.toLocaleString()}` : "—",
      icon: <DollarSign size={20} />,
      sub: "Simulated billing",
    },
  ];

  return (
    <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
      {cards.map((card) => (
        <div
          key={card.label}
          className="rounded-3xl bg-white border border-gray-200 shadow-[0_24px_70px_rgba(32,42,54,0.08)] p-6"
        >
          <div className="mb-3 flex h-10 w-10 items-center justify-center rounded-full bg-[#202A36]/5 text-[#202A36]">
            {card.icon}
          </div>
          <p className="text-xs font-semibold uppercase tracking-widest text-gray-400">
            {card.label}
          </p>
          <p className="mt-1 text-3xl font-semibold text-[#202A36]">{card.value}</p>
          {card.sub && (
            <p className="mt-1 text-xs text-gray-400 truncate">{card.sub}</p>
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
}: {
  business: Business;
  onReviewed: (id: string) => void;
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
        className={`rounded-3xl border p-8 text-center transition-all ${
          done === "approved"
            ? "border-emerald-100 bg-emerald-50"
            : "border-red-100 bg-red-50"
        }`}
      >
        <div className="mx-auto mb-3 flex h-12 w-12 items-center justify-center rounded-full bg-white">
          {done === "approved" ? (
            <CheckCircle2 size={24} className="text-emerald-500" />
          ) : (
            <XCircle size={24} className="text-red-500" />
          )}
        </div>
        <p className="font-semibold text-[#202A36]">
          {business.name} — {done === "approved" ? "Approved" : "Rejected"}
        </p>
        <p className="mt-1 text-sm text-gray-500">Removing from queue…</p>
      </div>
    );
  }

  return (
    <div className="rounded-3xl bg-white border border-gray-200 shadow-[0_24px_70px_rgba(32,42,54,0.08)] overflow-hidden">
      {/* Header */}
      <div className="border-b border-gray-100 px-8 py-6">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div>
            <div className="flex items-center gap-3 flex-wrap">
              <h3 className="text-xl font-semibold text-[#202A36]">{business.name}</h3>
              <StatusBadge status={business.sponsorship_status} />
              <span className="capitalize rounded-full bg-gray-100 px-2.5 py-0.5 text-xs font-medium text-gray-600">
                {business.category}
              </span>
            </div>
            <div className="mt-2 flex flex-wrap gap-4 text-sm text-gray-500">
              <span className="flex items-center gap-1.5">
                <Globe size={13} />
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
                <MapPin size={13} />
                {business.city}, {business.country}
              </span>
            </div>
          </div>
          {business.quality_score !== null && business.quality_score !== undefined && (
            <div className="text-right">
              <p className="text-xs font-semibold uppercase tracking-widest text-gray-400">
                AI Score
              </p>
              <p className="mt-0.5 text-4xl font-semibold text-[#202A36]">
                {business.quality_score}
                <span className="text-base text-gray-400">/100</span>
              </p>
            </div>
          )}
        </div>
      </div>

      {/* Description + AI assessment */}
      <div className="px-8 py-6 grid gap-5 lg:grid-cols-2">
        <div>
          <p className="mb-2 text-xs font-semibold uppercase tracking-widest text-gray-400">
            Business Description
          </p>
          <p className="text-sm leading-6 text-gray-600">{business.description || "—"}</p>
        </div>

        {business.ai_assessment && (
          <div className="rounded-2xl bg-[#202A36] p-5 text-white">
            <div className="mb-3 flex items-center gap-2">
              <Sparkles size={15} className="text-white/60" />
              <p className="text-xs font-semibold uppercase tracking-widest text-white/60">
                AI Assessment
              </p>
            </div>
            {business.ai_assessment.summary && (
              <p className="text-sm leading-6 text-white/85">
                {business.ai_assessment.summary}
              </p>
            )}
            {business.ai_assessment.confidence && (
              <div className="mt-3 flex items-center gap-2">
                <span className="text-xs text-white/40">Confidence:</span>
                <span className="text-xs font-semibold capitalize text-white/70">
                  {business.ai_assessment.confidence}
                </span>
              </div>
            )}
            {business.quality_score !== null && business.quality_score !== undefined && (
              <div className="mt-3">
                <div className="score-track opacity-30">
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
      <div className="border-t border-gray-100 px-8 py-6">
        {error && (
          <div
            role="alert"
            className="mb-4 flex items-center gap-2 rounded-xl bg-red-50 px-4 py-3 text-sm text-red-600"
          >
            <AlertCircle size={14} className="shrink-0" />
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
              className="inline-flex items-center gap-2 rounded-full border border-red-200 bg-red-50 px-5 py-2.5 text-sm font-semibold text-red-600 transition-colors hover:bg-red-100 disabled:opacity-50"
            >
              {rejecting ? (
                <Loader2 size={14} className="animate-spin" />
              ) : (
                <XCircle size={14} />
              )}
              Reject
            </button>
            <button
              type="button"
              onClick={() => decide("approve")}
              disabled={busy}
              className="inline-flex items-center gap-2 rounded-full bg-emerald-600 px-5 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-emerald-700 disabled:opacity-50"
            >
              {approving ? (
                <Loader2 size={14} className="animate-spin" />
              ) : (
                <CheckCircle2 size={14} />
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
      <div className="rounded-3xl border border-gray-200 bg-white p-10 text-center shadow-[0_24px_70px_rgba(32,42,54,0.08)]">
        <p className="text-sm text-gray-400">No users found.</p>
      </div>
    );
  }

  return (
    <div className="rounded-3xl bg-white border border-gray-200 shadow-[0_24px_70px_rgba(32,42,54,0.08)] overflow-hidden">
      <div className="overflow-x-auto">
        <table className="w-full text-sm">
          <thead>
            <tr className="border-b border-gray-100 bg-gray-50/60">
              <th className="px-6 py-4 text-left text-xs font-semibold uppercase tracking-widest text-gray-400">
                Name
              </th>
              <th className="px-6 py-4 text-left text-xs font-semibold uppercase tracking-widest text-gray-400">
                Email
              </th>
              <th className="px-6 py-4 text-left text-xs font-semibold uppercase tracking-widest text-gray-400">
                Role
              </th>
              <th className="px-6 py-4 text-left text-xs font-semibold uppercase tracking-widest text-gray-400">
                Plan
              </th>
              <th className="px-6 py-4 text-left text-xs font-semibold uppercase tracking-widest text-gray-400">
                Joined
              </th>
            </tr>
          </thead>
          <tbody>
            {users.map((u, i) => (
              <tr
                key={u.id}
                className={`border-b border-gray-50 transition-colors hover:bg-gray-50/50 ${
                  i === users.length - 1 ? "border-b-0" : ""
                }`}
              >
                <td className="px-6 py-4 font-medium text-[#202A36]">{u.full_name}</td>
                <td className="px-6 py-4 text-gray-500">{u.email}</td>
                <td className="px-6 py-4">
                  <span
                    className={`rounded-full px-2.5 py-0.5 text-xs font-semibold capitalize ${
                      u.role === "admin"
                        ? "bg-[#202A36] text-white"
                        : u.role === "business"
                        ? "bg-blue-50 text-blue-700"
                        : "bg-gray-100 text-gray-600"
                    }`}
                  >
                    {u.role}
                  </span>
                </td>
                <td className="px-6 py-4">
                  <span
                    className={`rounded-full px-2.5 py-0.5 text-xs font-semibold capitalize ${
                      u.plan === "pro"
                        ? "bg-amber-50 text-amber-700"
                        : "bg-gray-100 text-gray-500"
                    }`}
                  >
                    {u.plan}
                  </span>
                </td>
                <td className="px-6 py-4 text-gray-400">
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
    <div className="flex items-center justify-center rounded-3xl border border-gray-200 bg-white p-14 shadow-[0_24px_70px_rgba(32,42,54,0.08)]">
      <div className="flex flex-col items-center gap-3">
        <div className="h-7 w-7 rounded-full border-2 border-[#202A36] border-t-transparent animate-spin" />
        <p className="text-sm text-gray-400">Loading…</p>
      </div>
    </div>
  );
}

function ErrorCard({ message, onRetry }: { message: string; onRetry: () => void }) {
  return (
    <div className="rounded-3xl border border-red-100 bg-red-50 p-8 text-center">
      <AlertCircle size={24} className="mx-auto mb-3 text-red-400" />
      <p className="text-sm font-medium text-red-700">{message}</p>
      <button
        type="button"
        onClick={onRetry}
        className="mt-4 inline-flex items-center gap-2 rounded-full border border-red-200 px-4 py-2 text-xs font-semibold text-red-600 transition-colors hover:bg-red-100"
      >
        <RefreshCw size={12} />
        Retry
      </button>
    </div>
  );
}
