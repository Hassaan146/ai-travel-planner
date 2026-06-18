"use client";

import { useAuth } from "@/lib/auth";
import { ShieldX } from "lucide-react";

export function AdminGuard({ children }: { children: React.ReactNode }) {
  const { user, loading } = useAuth();

  if (loading) {
    return (
      <div className="min-h-screen text-white flex items-center justify-center">
        <div className="flex flex-col items-center gap-4">
          <div className="h-8 w-8 rounded-full border-2 border-accent border-t-transparent animate-spin" />
          <p className="text-sm text-muted">Verifying access…</p>
        </div>
      </div>
    );
  }

  if (!user || user.role !== "admin") {
    return (
      <div className="min-h-screen text-white flex items-center justify-center p-6">
        <div className="glass-card glass-hi max-w-sm w-full p-10 text-center reveal">
          <div className="mx-auto mb-6 flex h-16 w-16 items-center justify-center rounded-full bg-rose-500/15 ring-1 ring-rose-500/30">
            <ShieldX size={32} className="text-rose-400" aria-hidden="true" />
          </div>
          <h1 className="font-display text-2xl font-700 text-white">Admin access required</h1>
          <p className="mt-3 text-sm text-muted">
            This page is restricted to administrators. Please sign in with an admin account to
            continue.
          </p>
          <a
            href="/login"
            className="btn-primary mt-6 inline-flex items-center justify-center"
          >
            Sign in
          </a>
        </div>
      </div>
    );
  }

  return <>{children}</>;
}
