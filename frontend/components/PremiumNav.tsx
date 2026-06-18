"use client";

import { Menu, X, Zap, User, LogOut, LogIn, UserPlus, Globe2, ShieldCheck } from "lucide-react";
import { useEffect, useState } from "react";
import Link from "next/link";
import { TransitionLink } from "@/components/TransitionLink";
import { useAuth } from "@/lib/auth";
import { apiUsage } from "@/lib/authClient";

const NAV_ITEMS: [string, string][] = [
  ["Dashboard", "/dashboard"],
  ["Plan a trip", "/dashboard/requirements"],
  ["Pricing", "/plans"],
  ["For business", "/business"]
];

type UsageSnap = { remaining: number; limit: number };

export function PremiumNav({ dark = true }: { dark?: boolean }) {
  const [open, setOpen] = useState(false);
  const { user, logout } = useAuth();
  const [usage, setUsage] = useState<UsageSnap | null>(null);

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
  const isAdmin = user?.role === "admin";

  return (
    <div className="sticky top-0 z-40 px-4 pt-4 md:px-8">
      <nav className="glass-nav glass-hi mx-auto flex w-full max-w-7xl items-center justify-between rounded-full px-5 py-3 shadow-glass">
        <TransitionLink href="/" className="flex items-center gap-2 font-display text-lg font-700 text-white">
          <Globe2 size={20} className="text-accent" aria-hidden="true" />
          <span className="font-semibold">AI Travel Planner</span>
        </TransitionLink>

        {/* Desktop nav */}
        <div className="hidden items-center gap-7 lg:flex">
          {NAV_ITEMS.map(([label, href]) => (
            <TransitionLink
              key={href}
              href={href}
              className="text-sm font-medium text-muted transition-colors hover:text-white"
            >
              {label}
            </TransitionLink>
          ))}
          {isAdmin && (
            <Link href="/admin" className="flex items-center gap-1 text-sm font-medium text-muted transition-colors hover:text-white">
              <ShieldCheck size={14} aria-hidden="true" /> Admin
            </Link>
          )}
        </div>

        {/* Right section */}
        <div className="hidden items-center gap-2.5 md:flex">
          {user ? (
            <>
              {usage && (
                <span className="pill" title={`${usage.remaining} of ${usage.limit} runs remaining today`}>
                  {usage.remaining}/{usage.limit} runs
                </span>
              )}
              <span className={isPro ? "pill pill-gold" : "pill"}>
                {isPro ? <Zap size={11} fill="currentColor" /> : null}
                {isPro ? "Pro" : "Free"}
              </span>
              <Link href="/account" className="btn-ghost px-4 py-1.5 text-sm">
                <User size={14} aria-hidden="true" /> Account
              </Link>
              <button type="button" onClick={logout} className="px-3 py-1.5 text-sm font-medium text-muted transition-colors hover:text-white" aria-label="Log out">
                <LogOut size={14} aria-hidden="true" />
              </button>
            </>
          ) : (
            <>
              <Link href="/login" className="btn-ghost px-4 py-1.5 text-sm">
                <LogIn size={14} aria-hidden="true" /> Log in
              </Link>
              <Link href="/register" className="btn-primary px-4 py-1.5 text-sm">
                <UserPlus size={14} aria-hidden="true" /> Sign up
              </Link>
            </>
          )}
        </div>

        {/* Mobile toggle */}
        <button
          type="button"
          className="rounded-full bg-white/10 p-2 text-white transition-colors hover:bg-white/20 md:hidden"
          onClick={() => setOpen((v) => !v)}
          aria-label="Toggle menu"
          aria-expanded={open}
        >
          {open ? <X size={20} /> : <Menu size={20} />}
        </button>
      </nav>

      {/* Mobile dropdown */}
      {open && (
        <div className="glass-strong mx-auto mt-2 w-full max-w-7xl rounded-3xl p-3 shadow-glass md:hidden">
          {NAV_ITEMS.map(([label, href]) => (
            <TransitionLink key={href} href={href} onClick={() => setOpen(false)} className="block rounded-xl px-4 py-3 text-sm font-medium text-white/90 transition-colors hover:bg-white/10">
              {label}
            </TransitionLink>
          ))}
          {isAdmin && (
            <Link href="/admin" onClick={() => setOpen(false)} className="block rounded-xl px-4 py-3 text-sm font-medium text-white/90 hover:bg-white/10">
              Admin
            </Link>
          )}
          <div className="my-2 h-px bg-white/10" />
          {user ? (
            <>
              <div className="mb-1 flex items-center justify-between px-4 py-2">
                <span className={isPro ? "pill pill-gold" : "pill"}>{isPro ? "Pro" : "Free"}</span>
                {usage && <span className="text-xs text-muted">{usage.remaining}/{usage.limit} runs left</span>}
              </div>
              <Link href="/account" onClick={() => setOpen(false)} className="block rounded-xl px-4 py-3 text-sm font-medium text-white/90 hover:bg-white/10">Account</Link>
              <button type="button" onClick={logout} className="flex w-full items-center gap-2 rounded-xl px-4 py-3 text-sm font-medium text-muted hover:bg-white/10">
                <LogOut size={14} aria-hidden="true" /> Log out
              </button>
            </>
          ) : (
            <>
              <Link href="/login" onClick={() => setOpen(false)} className="block rounded-xl px-4 py-3 text-sm font-medium text-white/90 hover:bg-white/10">Log in</Link>
              <Link href="/register" onClick={() => setOpen(false)} className="block rounded-xl px-4 py-3 text-sm font-semibold text-accent hover:bg-white/10">Sign up free</Link>
            </>
          )}
        </div>
      )}
    </div>
  );
}
