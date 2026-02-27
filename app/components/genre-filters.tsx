"use client";

import { Funnel } from "lucide-react";

type Props<T extends string> = {
  filters: readonly T[];
  selected: T;
  onChange: (next: T) => void;
  label?: string;
  className?: string;
};

export function GenreFilters<T extends string>({
  filters,
  selected,
  onChange,
  label = "Filters",
  className = "mb-6",
}: Props<T>) {
  return (
    <section className={className}>
    <div className="flex flex-wrap items-start gap-x-3 gap-y-2">
      <div className="flex shrink-0 items-center gap-2 pt-0.5 text-sm text-zinc-300">
        <Funnel className="h-4 w-4 text-purple-300" />
        <span className="font-medium">{label}</span>
      </div>
  
      <div className="min-w-0 flex flex-1 flex-wrap gap-2">
        {filters.map((filter) => {
          const active = selected === filter;
          const isAll = String(filter).toLowerCase() === "all";
  
          return (
            <button
              key={String(filter)}
              type="button"
              onClick={() => onChange(filter)}
              aria-pressed={active}
              className={[
                "rounded-full border px-3 py-1.5 text-xs font-medium transition",
                active
                  ? "border-purple-500/60 bg-purple-500/15 text-purple-300"
                  : "border-zinc-700 bg-zinc-900 text-zinc-300 hover:border-zinc-500",
              ].join(" ")}
            >
              {isAll ? "All" : String(filter)}
            </button>
          );
        })}
      </div>
    </div>
  </section>
  );
}