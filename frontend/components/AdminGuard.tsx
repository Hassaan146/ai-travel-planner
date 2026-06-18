"use client";

import { useAuth } from "@/lib/auth";
import { ShieldX } from "lucide-react";

export function AdminGuard({ children }: { children: React.ReactNode }) {
  const { user, loading } = useAuth();

  if (loading) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <div className="flex flex-col items-center gap-4">
          <div className="h-8 w-8 rounded-full border-2 border-[#202A36] border-t-transparent animate-spin" />
          <p className="text-sm text-gray-500">Loading…</p>
        </div>
      </div>
    );
  }

  if (!user || user.role !== "admin") {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center p-6">
        <div className="max-w-sm w-full rounded-3xl bg-white border border-gray-200 shadow-[0_24px_70px_rgba(32,42,54,0.08)] p-10 text-center">
          <div className="mx-auto mb-6 flex h-16 w-16 items-center justify-center rounded-full bg-red-50">
            <ShieldX size={32} className="text-red-500" />
          </div>
          <h1 className="text-2xl font-semibold text-[#202A36]">Admin access required</h1>
          <p className="mt-3 text-sm text-gray-500">
            This page is restricted to administrators. Please sign in with an admin account to
            continue.
          </p>
          <a
            href="/login"
            className="mt-6 inline-flex items-center justify-center rounded-full bg-[#202A36] px-6 py-3 text-sm font-semibold text-white transition-colors hover:bg-[#1a2229]"
          >
            Sign in
          </a>
        </div>
      </div>
    );
  }

  return <>{children}</>;
}
