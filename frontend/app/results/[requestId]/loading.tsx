export default function ResultsLoading() {
  return (
    <main className="min-h-screen bg-gray-50 text-gray-900">
      {/* Header skeleton */}
      <header className="bg-[#202A36] px-6 py-8 text-white md:px-10 lg:px-16">
        <nav className="mx-auto flex max-w-7xl items-center justify-between">
          <div className="h-7 w-24 animate-pulse rounded-full bg-white/20" />
          <div className="h-9 w-28 animate-pulse rounded-full bg-white/10" />
        </nav>
        <div className="mx-auto mt-14 max-w-7xl">
          <div className="h-4 w-40 animate-pulse rounded-full bg-white/20" />
          <div className="mt-6 grid gap-6 lg:grid-cols-[1fr_380px] lg:items-end">
            <div className="space-y-3">
              <div className="h-16 w-3/4 animate-pulse rounded-2xl bg-white/15" />
              <div className="h-16 w-1/2 animate-pulse rounded-2xl bg-white/10" />
              <div className="mt-4 h-5 w-2/3 animate-pulse rounded-full bg-white/10" />
              <div className="h-5 w-1/2 animate-pulse rounded-full bg-white/10" />
            </div>
            <div className="rounded-3xl border border-white/10 bg-white/10 p-5">
              <div className="flex items-center gap-3">
                <div className="h-6 w-6 animate-pulse rounded-full bg-white/20" />
                <div className="h-4 w-40 animate-pulse rounded-full bg-white/20" />
              </div>
              <div className="mt-3 space-y-2">
                <div className="h-3 w-full animate-pulse rounded-full bg-white/10" />
                <div className="h-3 w-5/6 animate-pulse rounded-full bg-white/10" />
                <div className="h-3 w-4/6 animate-pulse rounded-full bg-white/10" />
              </div>
            </div>
          </div>
        </div>
      </header>

      {/* Cards skeleton */}
      <section className="mx-auto max-w-7xl px-6 py-8 md:px-8">
        <div className="grid gap-6">
          {[0, 1, 2].map((index) => (
            <div
              key={index}
              className="overflow-hidden rounded-3xl border border-gray-200 bg-white shadow-[0_24px_70px_rgba(32,42,54,0.10)]"
              style={{ animationDelay: `${index * 120}ms` }}
            >
              <div className="grid lg:grid-cols-[380px_1fr]">
                {/* Image skeleton */}
                <div className="relative min-h-[260px] animate-pulse bg-gray-200">
                  <div className="absolute bottom-5 left-5 rounded-2xl bg-white/90 px-4 py-3">
                    <div className="h-3 w-12 rounded-full bg-gray-300" />
                    <div className="mt-2 h-7 w-20 rounded-full bg-gray-300" />
                  </div>
                </div>

                {/* Content skeleton */}
                <div className="p-5 md:p-7">
                  <div className="flex flex-col justify-between gap-4 md:flex-row">
                    <div className="space-y-2 flex-1">
                      <div className="h-3 w-24 animate-pulse rounded-full bg-gray-200" />
                      <div className="h-8 w-48 animate-pulse rounded-xl bg-gray-200" />
                      <div className="h-3 w-36 animate-pulse rounded-full bg-gray-200" />
                      <div className="mt-2 flex gap-2">
                        <div className="h-6 w-20 animate-pulse rounded-full bg-gray-100" />
                        <div className="h-6 w-20 animate-pulse rounded-full bg-gray-100" />
                      </div>
                    </div>
                    <div className="rounded-2xl bg-gray-50 p-4 min-w-[160px]">
                      <div className="h-3 w-24 animate-pulse rounded-full bg-gray-200" />
                      <div className="mt-2 h-6 w-40 animate-pulse rounded-xl bg-gray-200" />
                      <div className="mt-2 h-3 w-32 animate-pulse rounded-full bg-gray-200" />
                    </div>
                  </div>

                  <div className="mt-5 space-y-2">
                    <div className="h-4 w-full animate-pulse rounded-full bg-gray-100" />
                    <div className="h-4 w-5/6 animate-pulse rounded-full bg-gray-100" />
                    <div className="h-4 w-4/6 animate-pulse rounded-full bg-gray-100" />
                  </div>

                  <div className="mt-5 grid gap-3 md:grid-cols-4">
                    {[0, 1, 2, 3].map((chip) => (
                      <div key={chip} className="rounded-2xl border border-gray-200 bg-white p-3">
                        <div className="h-3 w-full animate-pulse rounded-full bg-gray-200" />
                        <div className="mt-2 h-5 w-12 animate-pulse rounded-full bg-gray-200" />
                      </div>
                    ))}
                  </div>

                  <div className="mt-6 grid gap-3 md:grid-cols-2">
                    {[0, 1, 2, 3, 4, 5].map((bar) => (
                      <div key={bar} className="space-y-1">
                        <div className="flex justify-between">
                          <div className="h-3 w-20 animate-pulse rounded-full bg-gray-200" />
                          <div className="h-3 w-8 animate-pulse rounded-full bg-gray-200" />
                        </div>
                        <div className="h-2 w-full animate-pulse rounded-full bg-gray-100" />
                      </div>
                    ))}
                  </div>

                  <div className="mt-6 flex flex-col justify-between gap-4 rounded-2xl bg-gray-50 p-4 md:flex-row md:items-center">
                    <div className="space-y-2 flex-1">
                      <div className="h-4 w-24 animate-pulse rounded-full bg-gray-200" />
                      <div className="h-3 w-3/4 animate-pulse rounded-full bg-gray-200" />
                    </div>
                    <div className="h-10 w-32 animate-pulse rounded-full bg-gray-200" />
                  </div>
                </div>
              </div>
            </div>
          ))}
        </div>
      </section>
    </main>
  );
}
