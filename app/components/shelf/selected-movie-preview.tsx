"use client";

import Image from "next/image";

type Props = {
  title: string;
  posterUrl?: string;
  tmdbId?: number;
  onClear: () => void;
};

export function SelectedMoviePreview({ title, posterUrl, tmdbId, onClear }: Props) {
  const hasSelection = Boolean(tmdbId || posterUrl);
  if (!hasSelection) return null;

  return (
    <div className="flex items-center justify-between rounded-xl border border-zinc-800 bg-zinc-900 px-3 py-2">
      <div className="flex items-center gap-3">
        <div className="relative h-12 w-9 overflow-hidden rounded-md border border-zinc-800 bg-zinc-950">
          {posterUrl ? (
            <Image
              src={posterUrl}
              alt={title ? `${title} poster` : "Movie poster"}
              fill
              sizes="36px"
              className="object-cover"
              priority={false}
            />
          ) : null}
        </div>

        <div className="text-sm text-zinc-300">
          <span className="font-medium text-zinc-100">Selected:</span>{" "}
          {title?.trim() ? title : "—"}
        </div>
      </div>

      <button
        type="button"
        onClick={onClear}
        className="text-xs font-medium text-zinc-300 hover:text-white"
      >
        Clear
      </button>
    </div>
  );
}