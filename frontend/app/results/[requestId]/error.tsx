"use client";

import { useEffect } from "react";
import Link from "next/link";
import { AlertTriangle, RefreshCw, Home } from "lucide-react";

export default function ResultsError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  useEffect(() => {
    // Log to console so it's visible during the demo without a full error service
    console.error("[ResultsPage error]", error);
  }, [error]);

  const is404 =
    error.message?.toLowerCase().includes("not found") ||
    error.message?.toLowerCase().includes("404");

  return (
    <main className="grid min-h-screen place-items-center bg-gray-50 px-6 text-gray-900">
      <div className="w-full max-w-lg">
        {/* Dark header strip */}
        <div className="rounded-3xl bg-[#202A36] p-8 text-white">
          <div className="mb-6 grid h-14 w-14 place-items-center rounded-2xl bg-white/10">
            <AlertTriangle size={28} aria-hidden="true" />
          </div>

          {is404 ? (
            <>
              <p className="text-sm font-semibold uppercase tracking-wider text-white/50">
                Recommendations not found
              </p>
              <h1 className="mt-3 text-4xl font-semibold leading-tight">
                This result deck has expired or doesn&apos;t exist.
              </h1>
              <p className="mt-4 text-base leading-7 text-white/65">
                Recommendation decks are generated on demand. If you followed an old link,
                start a new search to generate a fresh set of ranked cards.
              </p>
            </>
          ) : (
            <>
              <p className="text-sm font-semibold uppercase tracking-wider text-white/50">
                Something went wrong
              </p>
              <h1 className="mt-3 text-4xl font-semibold leading-tight">
                Could not load your recommendation deck.
              </h1>
              <p className="mt-4 text-base leading-7 text-white/65">
                {error.message || "An unexpected error occurred while fetching your results."}
                {error.digest ? (
                  <span className="block mt-2 font-mono text-xs text-white/35">
                    ref: {error.digest}
                  </span>
                ) : null}
              </p>
            </>
          )}
        </div>

        {/* Action buttons */}
        <div className="mt-4 grid gap-3 sm:grid-cols-2">
          {!is404 && (
            <button
              onClick={reset}
              className="inline-flex items-center justify-center gap-2 rounded-2xl border border-gray-200 bg-white px-5 py-4 text-sm font-semibold text-[#202A36] shadow-sm transition-all hover:bg-gray-50 hover:shadow-md focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#202A36] focus-visible:ring-offset-2"
            >
              <RefreshCw size={16} aria-hidden="true" />
              Try again
            </button>
          )}
          <Link
            href="/dashboard/requirements"
            className="inline-flex items-center justify-center gap-2 rounded-2xl bg-[#202A36] px-5 py-4 text-sm font-semibold text-white shadow-sm transition-all hover:bg-[#1a2229] hover:shadow-md focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#202A36] focus-visible:ring-offset-2 sm:col-span-1"
            style={{ gridColumn: is404 ? "1 / -1" : undefined }}
          >
            <Home size={16} aria-hidden="true" />
            New search
          </Link>
        </div>
      </div>
    </main>
  );
}
