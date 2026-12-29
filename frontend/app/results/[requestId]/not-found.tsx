import Link from "next/link";
import { FileSearch, Search } from "lucide-react";

export default function ResultsNotFound() {
  return (
    <main className="grid min-h-screen place-items-center bg-gray-50 px-6 text-gray-900">
      <div className="w-full max-w-lg text-center">
        <div className="mx-auto mb-6 grid h-20 w-20 place-items-center rounded-3xl bg-[#202A36] text-white">
          <FileSearch size={36} aria-hidden="true" />
        </div>
        <h1 className="text-4xl font-semibold text-[#202A36]">Result deck not found</h1>
        <p className="mx-auto mt-4 max-w-sm text-gray-500 leading-7">
          This recommendation deck may have expired or the link is incorrect.
          Start a new search to get a fresh set of ranked travel cards.
        </p>
        <div className="mt-8 flex flex-col items-center gap-3 sm:flex-row sm:justify-center">
          <Link
            href="/dashboard/requirements"
            className="inline-flex items-center gap-2 rounded-full bg-[#202A36] px-6 py-3 text-sm font-semibold text-white transition-colors hover:bg-[#1a2229] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#202A36] focus-visible:ring-offset-2"
          >
            <Search size={16} aria-hidden="true" />
            New search
          </Link>
          <Link
            href="/dashboard"
            className="inline-flex items-center gap-2 rounded-full border border-gray-200 bg-white px-6 py-3 text-sm font-semibold text-[#202A36] transition-colors hover:bg-gray-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#202A36] focus-visible:ring-offset-2"
          >
            Go to dashboard
          </Link>
        </div>
      </div>
    </main>
  );
}
