"use client";

import { FormEvent, useState } from "react";
import { useRouter } from "next/navigation";
import { Loader2, Plane, Mail, Lock, AlertCircle, ChevronRight } from "lucide-react";
import { useAuth } from "@/lib/auth";
import Link from "next/link";

const DEMO_ACCOUNTS = [
  { email: "free@demo.com", label: "Free user", color: "text-gray-500" },
  { email: "pro@demo.com", label: "Pro user", color: "text-amber-600" },
  { email: "owner@demo.com", label: "Business owner", color: "text-emerald-600" },
  { email: "admin@demo.com", label: "Admin", color: "text-[#202A36]" },
];

export default function LoginPage() {
  const { login } = useAuth();
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setError(null);
    setLoading(true);
    try {
      await login(email, password);
      router.push("/dashboard");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Login failed. Please check your credentials.");
    } finally {
      setLoading(false);
    }
  }

  function fillDemo(demoEmail: string) {
    setEmail(demoEmail);
    setPassword("Demo1234!");
    setError(null);
  }

  return (
    <main className="min-h-screen bg-gray-50 flex flex-col items-center justify-center px-4 py-16">
      {/* Header */}
      <div className="mb-8 flex flex-col items-center text-center">
        <div className="mb-4 flex h-12 w-12 items-center justify-center rounded-2xl bg-[#202A36] text-white shadow-lg">
          <Plane size={22} />
        </div>
        <h1 className="text-3xl font-semibold text-[#202A36]">Welcome back</h1>
        <p className="mt-2 text-sm text-gray-500">Sign in to continue planning your journey</p>
      </div>

      {/* Card */}
      <div className="w-full max-w-md rounded-3xl border border-gray-200 bg-white p-8 shadow-[0_24px_70px_rgba(32,42,54,0.10)]">
        <form onSubmit={handleSubmit} className="grid gap-5">
          {/* Email */}
          <label className="grid gap-2">
            <span className="text-sm font-semibold text-gray-700">Email address</span>
            <div className="relative">
              <Mail size={16} className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-400" />
              <input
                type="email"
                required
                autoComplete="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="you@example.com"
                className="input-premium pl-10"
              />
            </div>
          </label>

          {/* Password */}
          <label className="grid gap-2">
            <span className="text-sm font-semibold text-gray-700">Password</span>
            <div className="relative">
              <Lock size={16} className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-400" />
              <input
                type="password"
                required
                autoComplete="current-password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="••••••••"
                className="input-premium pl-10"
              />
            </div>
          </label>

          {/* Error */}
          {error && (
            <div role="alert" className="flex items-start gap-2 rounded-2xl bg-red-50 px-4 py-3 text-sm text-red-700">
              <AlertCircle size={16} className="mt-0.5 shrink-0" />
              <span>{error}</span>
            </div>
          )}

          {/* Submit */}
          <button
            type="submit"
            disabled={loading}
            aria-busy={loading}
            className="mt-1 inline-flex items-center justify-center gap-2 rounded-full bg-[#202A36] px-6 py-3 font-semibold text-white transition-colors hover:bg-[#1a2229] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#202A36] focus-visible:ring-offset-2 disabled:opacity-60 active:scale-95"
          >
            {loading ? <Loader2 size={16} className="animate-spin" /> : null}
            {loading ? "Signing in…" : "Sign in"}
          </button>
        </form>

        {/* Divider */}
        <div className="my-6 flex items-center gap-3">
          <div className="h-px flex-1 bg-gray-200" />
          <span className="text-xs text-gray-400">Demo accounts</span>
          <div className="h-px flex-1 bg-gray-200" />
        </div>

        {/* Demo accounts */}
        <div className="grid gap-2">
          {DEMO_ACCOUNTS.map((acc) => (
            <button
              key={acc.email}
              type="button"
              onClick={() => fillDemo(acc.email)}
              className="flex items-center justify-between rounded-2xl border border-gray-200 bg-gray-50 px-4 py-2.5 text-sm transition-colors hover:bg-gray-100 hover:border-gray-300 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#202A36] focus-visible:ring-offset-1"
            >
              <div className="flex items-center gap-2">
                <span className={`font-medium ${acc.color}`}>{acc.label}</span>
                <span className="text-gray-400">·</span>
                <span className="font-mono text-xs text-gray-500">{acc.email}</span>
              </div>
              <ChevronRight size={14} className="text-gray-400" />
            </button>
          ))}
          <p className="mt-1 text-center text-xs text-gray-400">Password for all: <span className="font-mono font-medium text-gray-600">Demo1234!</span></p>
        </div>
      </div>

      {/* Footer link */}
      <p className="mt-6 text-sm text-gray-500">
        No account?{" "}
        <Link href="/register" className="font-semibold text-[#202A36] hover:underline">
          Create one
        </Link>
      </p>
    </main>
  );
}