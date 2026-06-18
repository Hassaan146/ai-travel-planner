"use client";

import { FormEvent, useState } from "react";
import { useRouter } from "next/navigation";
import { Loader2, Plane, Mail, Lock, User, AlertCircle, Briefcase } from "lucide-react";
import { useAuth } from "@/lib/auth";
import type { Role } from "@/lib/authClient";
import Link from "next/link";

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
    <main className="min-h-screen bg-gray-50 flex flex-col items-center justify-center px-4 py-16">
      {/* Header */}
      <div className="mb-8 flex flex-col items-center text-center">
        <div className="mb-4 flex h-12 w-12 items-center justify-center rounded-2xl bg-[#202A36] text-white shadow-lg">
          <Plane size={22} />
        </div>
        <h1 className="text-3xl font-semibold text-[#202A36]">Create your account</h1>
        <p className="mt-2 text-sm text-gray-500">Start with a free plan — upgrade anytime</p>
      </div>

      {/* Card */}
      <div className="w-full max-w-md rounded-3xl border border-gray-200 bg-white p-8 shadow-[0_24px_70px_rgba(32,42,54,0.10)]">
        <form onSubmit={handleSubmit} className="grid gap-5">
          {/* Role toggle */}
          <div className="grid gap-2">
            <span className="text-sm font-semibold text-gray-700">Account type</span>
            <div className="grid grid-cols-2 gap-2 rounded-2xl border border-gray-200 bg-gray-50 p-1">
              <button
                type="button"
                onClick={() => setRole("user")}
                className={`flex items-center justify-center gap-2 rounded-xl py-2.5 text-sm font-semibold transition-all ${
                  role === "user"
                    ? "bg-white text-[#202A36] shadow-sm"
                    : "text-gray-500 hover:text-gray-700"
                }`}
              >
                <User size={15} />
                Traveller
              </button>
              <button
                type="button"
                onClick={() => setRole("business")}
                className={`flex items-center justify-center gap-2 rounded-xl py-2.5 text-sm font-semibold transition-all ${
                  role === "business"
                    ? "bg-white text-[#202A36] shadow-sm"
                    : "text-gray-500 hover:text-gray-700"
                }`}
              >
                <Briefcase size={15} />
                Business
              </button>
            </div>
            {role === "business" && (
              <p className="rounded-xl bg-amber-50 px-3 py-2 text-xs text-amber-700">
                Business accounts require a $99/mo sponsorship subscription to list your property.
              </p>
            )}
          </div>

          {/* Full name */}
          <label className="grid gap-2">
            <span className="text-sm font-semibold text-gray-700">Full name</span>
            <div className="relative">
              <User size={16} className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-400" />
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
            {loading ? "Creating account…" : "Create account"}
          </button>

          <p className="text-center text-xs text-gray-400">
            Free plan includes 10 AI recommendations/day. No credit card required.
          </p>
        </form>
      </div>

      {/* Footer link */}
      <p className="mt-6 text-sm text-gray-500">
        Already have an account?{" "}
        <Link href="/login" className="font-semibold text-[#202A36] hover:underline">
          Sign in
        </Link>
      </p>
    </main>
  );
}