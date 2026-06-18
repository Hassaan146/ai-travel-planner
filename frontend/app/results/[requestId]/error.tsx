"use client";

import { useEffect } from "react";
import Link from "next/link";
import { AlertTriangle, RefreshCw, Search } from "lucide-react";

export default function ResultsError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  useEffect(() => {
    console.error("[ResultsPage error]", error);
  }, [error]);

  const is404 =
    error.message?.toLowerCase().includes("not found") ||
    error.message?.toLowerCase().includes("404");

  return (
    <main className="grid min-h-screen place-items-center px-6 text-white">
      <div className="w-full max-w-lg reveal">
        <div className="glass-card glass-hi p-8">
          <div className="mb-6 grid h-14 w-14 place-items-center rounded-2xl bg-rose-400/10 text-rose-400">
            <AlertTriangle size={28} aria-hidden="true" />
          </div>

          {is404 ? (
            <>
              <span className="pill" style={{ color: "#fb7185", borderColor: "rgba(251,113,133,0.3)", background: "rgba(251,113,133,0.1)" }}>
                Recommendations not found
              </span>
              <h1 className="mt-4 font-display text-3xl font-700 leading-tight text-white">
                This result deck has expired or doesn&apos;t exist.
              </h1>
              <p className="mt-4 text-base leading-7 text-muted">
                Recommendation decks are generated on demand. If you followed an old link,
                start a new search to generate a fresh set of ranked cards.
              </p>
            </>
          ) : (
            <>
              <span className="pill" style={{ color: "#fb7185", borderColor: "rgba(251,113,133,0.3)", background: "rgba(251,113,133,0.1)" }}>
                Something went wrong
              </span>
              <h1 className="mt-4 font-display text-3xl font-700 leading-tight text-white">
                Could not load your recommendation deck.
              </h1>
              <p className="mt-4 text-base leading-7 text-muted">
                {error.message || "An unexpected error occurred while fetching your results."}
                {error.digest ? (
                  <span className="mt-2 block font-mono text-xs text-faint">
                    ref: {error.digest}
                  </span>
                ) : null}
              </p>
            </>
          )}
        </div>

        <div className="mt-4 grid gap-3 sm:grid-cols-2">
          {!is404 && (
            <button
              onClick={reset}
              className="btn-ghost"
            >
              <RefreshCw size={16} aria-hidden="true" />
              Try again
            </button>
          )}
          <Link
            href="/dashboard/requirements"
            className="btn-primary"
            style={{ gridColumn: is404 ? "1 / -1" : undefined }}
          >
            <Search size={16} aria-hidden="true" />
            New search
          </Link>
        </div>
      </div>
    </main>
  );
}