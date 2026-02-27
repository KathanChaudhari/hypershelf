"use client";

import Image from "next/image";
import { ExternalLink, Trash2 } from "lucide-react";
import type { Id } from "@/convex/_generated/dataModel";

import { GenreFilters } from "../genre-filters";
import { GENRES } from "@/lib/genres";
import type { Genre } from "./recommendation-form";

type Recommendation = {
  _id: Id<"recommendations">;
  title: string;
  genre: string;
  link: string;
  blurb: string;
  createdByUserId: string;
  createdByName: string;
  isStaffPick: boolean;
  createdAt: number;
  posterUrl?: string | null;
};

type FilterValue = "all" | Genre;

type MyRecommendationsPanelProps = {
  recommendations: Recommendation[] | undefined;
  actionId: string | null;
  onDeleteRequest: (recId: Id<"recommendations">, title?: string) => void;

  selectedGenre: FilterValue;
  onGenreChange: (value: FilterValue) => void;
};

function truncate(text: string, max: number) {
  const t = text.trim();
  if (t.length <= max) return t;
  return t.slice(0, max - 3).trimEnd() + "...";
}

export function MyRecommendations({
  recommendations,
  actionId,
  onDeleteRequest,
  selectedGenre,
  onGenreChange,
}: MyRecommendationsPanelProps) {
  const filters = ["all", ...GENRES] as const;

  return (
    <section className="space-y-4">
      <div className="space-y-3">
        <h2 className="text-xl font-semibold text-white">My Recommendations</h2>

        <GenreFilters<FilterValue>
          filters={filters}
          selected={selectedGenre}
          onChange={onGenreChange}
          label="Filters"
          className=""
        />
      </div>

      {recommendations === undefined ? (
        <div className="rounded-2xl border border-zinc-800 bg-zinc-950 p-5 text-sm text-zinc-400">
          Loading your recommendations...
        </div>
      ) : recommendations.length === 0 ? (
        <div className="rounded-2xl border border-zinc-800 bg-zinc-950 p-5 text-sm text-zinc-400">
          {selectedGenre !== "all"
            ? `No recommendations found in "${selectedGenre}".`
            : "You haven’t added any recommendations yet."}
        </div>
      ) : (
        <div className="max-h-[65vh] overflow-y-auto pr-1">
          <div className="space-y-3">
            {recommendations.map((rec) => {
              const deleting = actionId === `delete-${rec._id}`;
              const disableRowActions = !!actionId;

              return (
                <article
                  key={rec._id}
                  className="rounded-2xl border border-zinc-800 bg-zinc-950 p-4"
                >
                  <div className="flex gap-4">
                    <div className="relative h-28 w-20 shrink-0 overflow-hidden rounded-xl border border-zinc-800 bg-zinc-900">
                      {rec.posterUrl ? (
                        <Image
                          src={rec.posterUrl}
                          alt={`${rec.title} poster`}
                          fill
                          sizes="80px"
                          className="object-cover"
                        />
                      ) : (
                        <div className="h-full w-full bg-linear-to-br from-zinc-900 via-zinc-800 to-purple-950" />
                      )}
                    </div>

                    <div className="min-w-0 flex-1 space-y-2">
                      <div className="flex flex-wrap items-center gap-2">
                        <h3 className="text-base font-semibold text-white">
                          {truncate(rec.title, 70)}
                        </h3>

                        <span className="rounded-full border border-zinc-700 bg-zinc-900 px-2.5 py-1 text-xs text-zinc-300">
                          {rec.genre}
                        </span>

                        {rec.isStaffPick && (
                          <span className="rounded-full border border-purple-500/40 bg-purple-500/10 px-2.5 py-1 text-xs font-medium text-purple-300">
                            Staff Pick ✦
                          </span>
                        )}
                      </div>

                      <p className="text-sm leading-6 text-zinc-400">
                        {truncate(rec.blurb, 180)}
                      </p>

                      <div className="text-xs text-zinc-500">
                        {new Date(rec.createdAt).toLocaleString(undefined, {
                          year: "numeric",
                          month: "short",
                          day: "2-digit",
                          hour: "2-digit",
                          minute: "2-digit",
                        })}
                      </div>

                      <div className="flex flex-wrap items-center gap-2 pt-1">
                        <a
                          href={rec.link}
                          target="_blank"
                          rel="noreferrer"
                          className="inline-flex items-center gap-1.5 rounded-lg border border-zinc-700 bg-zinc-900 px-3 py-2 text-xs font-medium text-zinc-200 hover:border-purple-500"
                        >
                          <ExternalLink className="h-3.5 w-3.5" />
                          Open link
                        </a>

                        <button
                          type="button"
                          onClick={() => onDeleteRequest(rec._id, rec.title)}
                          disabled={disableRowActions}
                          className="inline-flex items-center gap-1.5 rounded-lg border border-zinc-700 bg-zinc-900 px-3 py-2 text-xs font-medium text-zinc-200 hover:border-purple-500 disabled:opacity-60"
                          title="Delete recommendation"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                          {deleting ? "Deleting..." : "Delete"}
                        </button>
                      </div>
                    </div>
                  </div>
                </article>
              );
            })}
          </div>
        </div>
      )}
    </section>
  );
}
