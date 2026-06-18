import Link from "next/link";
import { FileSearch, Search } from "lucide-react";

export default function ResultsNotFound() {
  return (
    <main className="grid min-h-screen place-items-center px-6 text-white">
      <div className="w-full max-w-lg reveal text-center">
        <div className="glass-card glass-hi mx-auto mb-6 grid h-20 w-20 place-items-center rounded-3xl text-accent">
          <FileSearch size={36} aria-hidden="true" />
        </div>
        <h1 className="font-display text-4xl font-700 text-white">Result deck not found</h1>
        <p className="mx-auto mt-4 max-w-sm leading-7 text-muted">
          This recommendation deck may have expired or the link is incorrect.
          Start a new search to get a fresh set of ranked travel cards.
        </p>
        <div className="mt-8 flex flex-col items-center gap-3 sm:flex-row sm:justify-center">
          <Link href="/dashboard/requirements" className="btn-primary">
            <Search size={16} aria-hidden="true" />
            New search
          </Link>
          <Link href="/dashboard" className="btn-ghost">
            Go to dashboard
          </Link>
        </div>
      </div>
    </main>
  );
}