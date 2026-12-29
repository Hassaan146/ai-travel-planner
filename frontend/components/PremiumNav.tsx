"use client";

import { Menu, X, Zap, User, LogOut, LogIn, UserPlus } from "lucide-react";
import { useEffect, useState } from "react";
import { TransitionLink } from "@/components/TransitionLink";
import { useAuth } from "@/lib/auth";
import { apiUsage } from "@/lib/authClient";
import Link from "next/link";

const NAV_ITEMS = [
  ["Dashboard", "/dashboard"],
  ["Plan a trip", "/dashboard/requirements"],
  ["Pricing", "/plans"],
  ["For business", "/business"],
  ["Reviews", "/reviews"],
];

type UsageSnap = { remaining: number; limit: number };

export function PremiumNav({ dark = false }: { dark?: boolean }) {
  const [open, setOpen] = useState(false);
  const { user, logout, loading } = useAuth();
  const [usage, setUsage] = useState<UsageSnap | null>(null);

  const text = dark ? "text-white" : "text-gray-900";
  const hover = dark ? "hover:text-white/75" : "hover:text-gray-700";

  useEffect(() => {
    if (!user) {
      setUsage(null);
      return;
    }
    apiUsage()
      .then((d) => d && setUsage({ remaining: d.remaining, limit: d.limit }))
      .catch(() => null);
  }, [user]);

  const isPro = user?.plan === "pro";

  return (
    <nav className="mx-auto flex w-full max-w-7xl items-center justify-between px-8 py-6">
      <TransitionLink href="/" className={`text-2xl font-semibold ${text}`}>
        SkyElite
      </TransitionLink>

      {/* Desktop nav */}
      <div className="hidden items-center gap-8 md:flex">
        {NAV_ITEMS.map(([label, href]) => (
          <TransitionLink
            key={href}
            href={href}
            className={`text-sm font-medium transition-colors ${text} ${hover}`}
          >
            {label}
          </TransitionLink>
        ))}
        {user?.role === "admin" && (
          <TransitionLink
            href="/admin"
            className={`text-sm font-medium transition-colors ${text} ${hover}`}
          >
            Admin
          </TransitionLink>
        )}
      </div>

      {/* Desktop right section */}
      <div className="hidden items-center gap-3 md:flex">
        {loading ? null : user ? (
          <>
            {/* Usage pill */}
            {usage && (
              <span
                title={`${usage.remaining} of ${usage.limit} runs remaining today`}
                className={`inline-flex items-center gap-1 rounded-full px-3 py-1 text-xs font-semibold ${
                  dark
                    ? "bg-white/15 text-white"
                    : "bg-gray-100 text-gray-700"
                }`}
              >
                {usage.remaining}/{usage.limit} runs
              </span>
            )}

            {/* Plan badge */}
            {isPro ? (
              <span className="inline-flex items-center gap-1 rounded-full bg-amber-100 px-3 py-1 text-xs font-semibold text-amber-800">
                <Zap size={11} fill="currentColor" />
                Pro
              </span>
            ) : (
              <span className="inline-flex items-center rounded-full bg-gray-100 px-3 py-1 text-xs font-semibold text-gray-600">
                Free
              </span>
            )}

            {/* Account link */}
            <Link
              href="/account"
              className={`flex items-center gap-1.5 rounded-full border px-4 py-1.5 text-sm font-medium transition-colors ${
                dark
                  ? "border-white/20 text-white hover:bg-white/10"
                  : "border-gray-200 text-gray-700 hover:bg-gray-50"
              }`}
            >
              <User size={14} />
              Account
            </Link>

            {/* Logout */}
            <button
              type="button"
              onClick={logout}
              className={`flex items-center gap-1.5 rounded-full px-4 py-1.5 text-sm font-medium transition-colors ${
                dark
                  ? "text-white/70 hover:text-white"
                  : "text-gray-500 hover:text-gray-800"
              }`}
              aria-label="Log out"
            >
              <LogOut size={14} />
              Log out
            </button>
          </>
        ) : (
          <>
            <Link
              href="/login"
              className={`flex items-center gap-1.5 rounded-full border px-4 py-1.5 text-sm font-medium transition-colors ${
                dark
                  ? "border-white/20 text-white hover:bg-white/10"
                  : "border-gray-200 text-gray-700 hover:bg-gray-50"
              }`}
            >
              <LogIn size={14} />
              Log in
            </Link>
            <Link
              href="/register"
              className="flex items-center gap-1.5 rounded-full bg-[#202A36] px-4 py-1.5 text-sm font-semibold text-white transition-colors hover:bg-[#1a2229]"
            >
              <UserPlus size={14} />
              Sign up
            </Link>
          </>
        )}
      </div>

      {/* Mobile menu button */}
      <button
        type="button"
        className="rounded-full bg-white/80 p-2 text-gray-900 shadow-sm backdrop-blur transition-colors hover:bg-white md:hidden"
        onClick={() => setOpen((v) => !v)}
        aria-label="Toggle menu"
        aria-expanded={open}
      >
        {open ? <X size={22} /> : <Menu size={22} />}
      </button>

      {/* Mobile dropdown */}
      {open && (
        <div className="absolute right-8 top-20 z-30 w-64 rounded-2xl bg-white/95 p-3 shadow-2xl backdrop-blur md:hidden">
          {NAV_ITEMS.map(([label, href]) => (
            <TransitionLink
              key={href}
              href={href}
              className="block rounded-xl px-4 py-3 text-sm font-medium text-gray-900 transition-colors hover:bg-gray-100"
            >
              {label}
            </TransitionLink>
          ))}
          {user?.role === "admin" && (
            <TransitionLink
              href="/admin"
              className="block rounded-xl px-4 py-3 text-sm font-medium text-gray-900 transition-colors hover:bg-gray-100"
            >
              Admin
            </TransitionLink>
          )}

          <div className="my-2 h-px bg-gray-200" />

          {user ? (
            <>
              <div className="mb-2 flex items-center justify-between px-4 py-2">
                {isPro ? (
                  <span className="inline-flex items-center gap-1 rounded-full bg-amber-100 px-2.5 py-1 text-xs font-semibold text-amber-800">
                    <Zap size={10} fill="currentColor" />
                    Pro
                  </span>
                ) : (
                  <span className="rounded-full bg-gray-100 px-2.5 py-1 text-xs font-semibold text-gray-600">
                    Free
                  </span>
                )}
                {usage && (
                  <span className="text-xs text-gray-500">
                    {usage.remaining}/{usage.limit} runs left
                  </span>
                )}
              </div>
              <Link href="/account" className="block rounded-xl px-4 py-3 text-sm font-medium text-gray-900 hover:bg-gray-100">
                Account
              </Link>
              <button
                type="button"
                onClick={logout}
                className="flex w-full items-center gap-2 rounded-xl px-4 py-3 text-sm font-medium text-gray-600 hover:bg-gray-100"
              >
                <LogOut size={14} />
                Log out
              </button>
            </>
          ) : (
            <>
              <Link href="/login" className="block rounded-xl px-4 py-3 text-sm font-medium text-gray-900 hover:bg-gray-100">
                Log in
              </Link>
              <Link href="/register" className="block rounded-xl px-4 py-3 text-sm font-semibold text-[#202A36] hover:bg-gray-100">
                Sign up free
              </Link>
            </>
          )}
        </div>
      )}
    </nav>
  );
}