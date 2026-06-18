"use client";

import { FormEvent, useState } from "react";
import { useRouter } from "next/navigation";
import { Loader2, Globe2, Mail, Lock, User, AlertCircle, Briefcase } from "lucide-react";
import { useAuth } from "@/lib/auth";
import type { Role } from "@/lib/authClient";
import Link from "next/link";
import { PremiumNav } from "@/components/PremiumNav";

export default function RegisterPage() {
  const { register } = useAuth();
  const router = useRouter();
  const [fullName, setFullName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [role, setRole] = useState<Role>("user");
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setError(null);
    setLoading(true);
    try {
      await register(email, password, fullName, role);
      router.push("/dashboard");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Registration failed. Please try again.");
    } finally {
      setLoading(false);
    }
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
          <h1 className="font-display text-4xl font-700 tracking-tight">Create your account</h1>
          <p className="mt-2 text-sm text-muted">Start with a free plan — upgrade anytime</p>
        </div>

        {/* Form card */}
        <div className="reveal glass-strong w-full rounded-3xl p-8" style={{ animationDelay: "120ms" }}>
          <form onSubmit={handleSubmit} className="grid gap-5">
            {/* Role toggle */}
            <div className="grid gap-2">
              <span className="text-sm font-semibold text-white">Account type</span>
              <div className="grid grid-cols-2 gap-2 rounded-2xl bg-white/5 p-1 ring-1 ring-white/10">
                <button
                  type="button"
                  onClick={() => setRole("user")}
                  className={`flex items-center justify-center gap-2 rounded-xl py-2.5 text-sm font-semibold transition-all ${
                    role === "user"
                      ? "bg-white/15 text-white ring-1 ring-white/20 shadow-sm"
                      : "text-muted hover:text-white"
                  }`}
                  aria-pressed={role === "user"}
                >
                  <User size={15} aria-hidden="true" />
                  Traveller
                </button>
                <button
                  type="button"
                  onClick={() => setRole("business")}
                  className={`flex items-center justify-center gap-2 rounded-xl py-2.5 text-sm font-semibold transition-all ${
                    role === "business"
                      ? "bg-white/15 text-white ring-1 ring-white/20 shadow-sm"
                      : "text-muted hover:text-white"
                  }`}
                  aria-pressed={role === "business"}
                >
                  <Briefcase size={15} aria-hidden="true" />
                  Business
                </button>
              </div>
              {role === "business" && (
                <p className="rounded-xl bg-gold/10 px-3 py-2 text-xs text-gold ring-1 ring-gold/20">
                  Business accounts require a $99/mo sponsorship subscription to list your property.
                </p>
              )}
            </div>

            {/* Full name */}
            <label className="grid gap-2">
              <span className="text-sm font-semibold text-white">Full name</span>
              <div className="relative">
                <User size={16} className="absolute left-4 top-1/2 -translate-y-1/2 text-muted" aria-hidden="true" />
                <input
                  type="text"
                  required
                  autoComplete="name"
                  value={fullName}
                  onChange={(e) => setFullName(e.target.value)}
                  placeholder="Jane Smith"
                  className="input-premium pl-10"
                />
              </div>
            </label>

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
                  minLength={8}
                  autoComplete="new-password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Min 8 characters"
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
              {loading ? "Creating account…" : "Create account"}
            </button>

            <p className="text-center text-xs text-faint">
              Free plan includes 10 AI recommendations/day. No credit card required.
            </p>
          </form>
        </div>

        {/* Footer link */}
        <p className="reveal mt-6 text-sm text-muted" style={{ animationDelay: "360ms" }}>
          Already have an account?{" "}
          <Link href="/login" className="font-semibold text-white underline-offset-2 hover:underline">
            Sign in
          </Link>
        </p>
      </section>
    </main>
  );
}
