"use client";

import { FormEvent, useState } from "react";
import { useRouter } from "next/navigation";
import { Loader2, Globe2, Mail, Lock, AlertCircle, ChevronRight, Sparkles } from "lucide-react";
import { useAuth } from "@/lib/auth";
import Link from "next/link";
import { PremiumNav } from "@/components/PremiumNav";

const DEMO_ACCOUNTS = [
  { email: "free@demo.com", label: "Free user", chipClass: "pill" },
  { email: "pro@demo.com", label: "Pro user", chipClass: "pill pill-gold" },
  { email: "owner@demo.com", label: "Business owner", chipClass: "pill pill-accent" },
  { email: "admin@demo.com", label: "Admin", chipClass: "pill" },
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
    <main className="min-h-screen text-white">
      <PremiumNav />

      <section className="mx-auto flex min-h-[calc(100vh-5rem)] max-w-lg flex-col items-center justify-center px-4 py-16">
        {/* Header */}
        <div className="reveal mb-8 flex flex-col items-center text-center" style={{ animationDelay: "60ms" }}>
          <div className="mb-4 grid h-14 w-14 place-items-center rounded-2xl bg-white/10 ring-1 ring-white/20">
            <Globe2 size={24} className="text-accent" aria-hidden="true" />
          </div>
          <h1 className="font-display text-4xl font-700 tracking-tight">Welcome back</h1>
          <p className="mt-2 text-sm text-muted">Sign in to continue planning your journey</p>
        </div>

        {/* Form card */}
        <div className="reveal glass-strong w-full rounded-3xl p-8" style={{ animationDelay: "120ms" }}>
          <form onSubmit={handleSubmit} className="grid gap-5">
            {/* Email */}
            <label className="grid gap-2">
              <span className="text-sm font-semibold text-white">Email address</span>
              <div className="relative">
                <Mail size={16} className="absolute left-4 top-1/2 -translate-y-1/2 text-muted" aria-hidden="true" />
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
              <span className="text-sm font-semibold text-white">Password</span>
              <div className="relative">
                <Lock size={16} className="absolute left-4 top-1/2 -translate-y-1/2 text-muted" aria-hidden="true" />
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
              <div role="alert" className="flex items-start gap-2 rounded-2xl bg-rose-500/15 px-4 py-3 text-sm text-rose-400 ring-1 ring-rose-500/30">
                <AlertCircle size={16} className="mt-0.5 shrink-0" aria-hidden="true" />
                <span>{error}</span>
              </div>
            )}

            {/* Submit */}
            <button
              type="submit"
              disabled={loading}
              aria-busy={loading}
              className="btn-primary mt-1 justify-center disabled:opacity-60"
            >
              {loading ? <Loader2 size={16} className="animate-spin" aria-hidden="true" /> : null}
              {loading ? "Signing in…" : "Sign in"}
            </button>
          </form>

          {/* Divider */}
          <div className="my-6 flex items-center gap-3">
            <div className="h-px flex-1 bg-white/10" />
            <span className="flex items-center gap-1.5 text-xs text-faint">
              <Sparkles size={11} className="text-accent" aria-hidden="true" />
              Demo accounts
            </span>
            <div className="h-px flex-1 bg-white/10" />
          </div>

          {/* Demo account chips */}
          <div className="grid gap-2">
            {DEMO_ACCOUNTS.map((acc, i) => (
              <button
                key={acc.email}
                type="button"
                onClick={() => fillDemo(acc.email)}
                className="reveal glass-card flex items-center justify-between rounded-2xl px-4 py-2.5 text-sm transition-all hover:-translate-y-0.5 hover:ring-1 hover:ring-accent/40 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent/60"
                style={{ animationDelay: `${180 + i * 60}ms` }}
                aria-label={`Fill demo credentials for ${acc.label}`}
              >
                <div className="flex items-center gap-3">
                  <span className={acc.chipClass}>{acc.label}</span>
                  <span className="font-mono text-xs text-faint">{acc.email}</span>
                </div>
                <ChevronRight size={14} className="text-faint" aria-hidden="true" />
              </button>
            ))}
            <p className="mt-1 text-center text-xs text-faint">
              Password for all:{" "}
              <span className="font-mono font-medium text-muted">Demo1234!</span>
            </p>
          </div>
        </div>

        {/* Footer link */}
        <p className="reveal mt-6 text-sm text-muted" style={{ animationDelay: "480ms" }}>
          No account?{" "}
          <Link href="/register" className="font-semibold text-white underline-offset-2 hover:underline">
            Create one
          </Link>
        </p>
      </section>
    </main>
  );
}
