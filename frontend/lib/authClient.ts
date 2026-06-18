// Auth token store + authenticated fetch + typed SaaS API calls (SAAS_SPEC §7).
// Shared foundation consumed by the auth/account pages AND the admin/business pages.

import { API_BASE_URL } from "./api";

const TOKEN_KEY = "atp_token";

export type Role = "user" | "business" | "admin";
export type Plan = "free" | "pro";

export type AuthUser = {
  id: string;
  email: string;
  full_name: string;
  role: Role;
  plan: Plan;
  created_at: string;
};

export function getToken(): string | null {
  if (typeof window === "undefined") return null;
  return window.localStorage.getItem(TOKEN_KEY);
}

export function setToken(token: string | null) {
  if (typeof window === "undefined") return;
  if (token) window.localStorage.setItem(TOKEN_KEY, token);
  else window.localStorage.removeItem(TOKEN_KEY);
}

/** fetch() that attaches the bearer token and throws a friendly error on non-2xx. */
export async function authedFetch(path: string, init: RequestInit = {}) {
  const token = getToken();
  const headers = new Headers(init.headers || {});
  headers.set("Content-Type", "application/json");
  if (token) headers.set("Authorization", `Bearer ${token}`);
  const res = await fetch(`${API_BASE_URL}${path}`, { ...init, headers, cache: "no-store" });
  if (!res.ok) {
    let message = `Request failed (${res.status})`;
    try {
      const body = await res.json();
      message = body.error || body.detail || message;
    } catch {
      /* ignore */
    }
    const err = new Error(message) as Error & { status?: number };
    err.status = res.status;
    throw err;
  }
  if (res.status === 204) return null;
  return res.json();
}

// ---- Auth ----
export async function apiRegister(email: string, password: string, full_name: string, role: Role = "user") {
  const data = await authedFetch(`/api/auth/register`, {
    method: "POST",
    body: JSON.stringify({ email, password, full_name, role })
  });
  setToken(data.token);
  return data.user as AuthUser;
}

export async function apiLogin(email: string, password: string) {
  const data = await authedFetch(`/api/auth/login`, {
    method: "POST",
    body: JSON.stringify({ email, password })
  });
  setToken(data.token);
  return data.user as AuthUser;
}

export async function apiMe(): Promise<AuthUser> {
  return authedFetch(`/api/auth/me`);
}

// ---- Plans / usage / billing ----
export async function apiPlans() {
  return authedFetch(`/api/plans`);
}
export async function apiUsage() {
  return authedFetch(`/api/usage`);
}
export async function apiSubscribe(plan: Plan) {
  return authedFetch(`/api/billing/subscribe`, { method: "POST", body: JSON.stringify({ plan }) });
}
export async function apiCancelSubscription() {
  return authedFetch(`/api/billing/cancel`, { method: "POST" });
}
export async function apiSubscription() {
  return authedFetch(`/api/billing/subscription`);
}
export async function apiInvoices() {
  return authedFetch(`/api/billing/invoices`);
}

// ---- Business / sponsorship ----
export async function apiCreateBusiness(payload: Record<string, unknown>) {
  return authedFetch(`/api/business`, { method: "POST", body: JSON.stringify(payload) });
}
export async function apiMyBusiness() {
  return authedFetch(`/api/business/me`);
}
export async function apiSubmitBusiness(id: string) {
  return authedFetch(`/api/business/${id}/submit`, { method: "POST" });
}
export async function apiSponsored(country?: string) {
  const q = country ? `?country=${encodeURIComponent(country)}` : "";
  return authedFetch(`/api/business/sponsored${q}`);
}

// ---- Admin ----
export async function apiAdminStats() {
  return authedFetch(`/api/admin/stats`);
}
export async function apiAdminUsers() {
  return authedFetch(`/api/admin/users`);
}
export async function apiAdminBusinesses(status?: string) {
  const q = status ? `?status=${encodeURIComponent(status)}` : "";
  return authedFetch(`/api/admin/businesses${q}`);
}
export async function apiAdminReview(id: string, decision: "approve" | "reject", note?: string) {
  return authedFetch(`/api/admin/businesses/${id}/review`, {
    method: "POST",
    body: JSON.stringify({ decision, note })
  });
}
