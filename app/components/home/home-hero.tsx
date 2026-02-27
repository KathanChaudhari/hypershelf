"use client";

export function HomeHero() {
  return (
    <section className="mb-8 overflow-hidden rounded-3xl border border-zinc-800 bg-linear-to-b from-zinc-950 via-zinc-950 to-zinc-900 p-6 md:p-8">
      <div className="relative">
        <div className="pointer-events-none absolute -left-10 -top-16 h-40 w-40 rounded-full bg-purple-600/15 blur-3xl" />
        <div className="pointer-events-none absolute right-0 top-0 h-32 w-32 rounded-full bg-purple-500/10 blur-2xl" />

        <div className="relative max-w-3xl space-y-3">
          <h2 className="text-2xl font-semibold tracking-tight text-white md:text-3xl">
            Hype your recommendations to friends.
          </h2>

          <p className="text-sm leading-6 text-zinc-400 md:text-base">
            Loved a movie and want to tell people? Search it on TMDB, add a quick
            blurb, and share it on a clean public shelf your friends can browse.
          </p>

          <div className="flex flex-wrap gap-2 pt-2">
            <span className="rounded-full border border-zinc-700 bg-zinc-900 px-3 py-1 text-xs text-zinc-300">
              TMDB search
            </span>
            <span className="rounded-full border border-zinc-700 bg-zinc-900 px-3 py-1 text-xs text-zinc-300">
              Add blurbs
            </span>
            <span className="rounded-full border border-purple-500/40 bg-purple-500/10 px-3 py-1 text-xs text-purple-300">
              Staff Pick
            </span>
          </div>
        </div>
      </div>
    </section>
  );
}