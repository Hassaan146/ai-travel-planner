"use client";

export type TripDraft = Record<string, unknown>;

const key = "skyelite-trip-draft";

export function readTripDraft(): TripDraft {
  if (typeof window === "undefined") return {};
  try {
    return JSON.parse(window.localStorage.getItem(key) || "{}");
  } catch {
    return {};
  }
}

export function writeTripDraft(update: TripDraft) {
  if (typeof window === "undefined") return;
  const next = { ...readTripDraft(), ...update };
  window.localStorage.setItem(key, JSON.stringify(next));
}

export function clearTripDraft() {
  if (typeof window === "undefined") return;
  window.localStorage.removeItem(key);
}

