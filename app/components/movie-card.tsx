"use client";

import Link from "next/link";
import Image from "next/image";
import { useEffect, useRef, useState } from "react";
import {
  ExternalLink,
  MoreVertical,
  Star,
  StarOff,
  Trash2,
} from "lucide-react";

type MovieCardProps = {
  title: string;
  genre: string;
  blurb: string;
  link: string;
  isStaffPick?: boolean;
  posterUrl?: string | null;
  createdByName?: string;
  isAdmin?: boolean;
  busy?: boolean;
  onDelete?: () => void;
  onToggleStaffPick?: (nextValue: boolean) => void;
  staffPickExists?: boolean;
  staffPickTitle?: string | null;
};

function truncate(text: string, max: number) {
  const t = text.trim();
  if (t.length <= max) return t;
  return t.slice(0, max - 3).trimEnd() + "...";
}

export function MovieCard({
  title,
  genre,
  blurb,
  createdByName,
  link,
  isStaffPick = false,
  posterUrl,
  isAdmin = false,
  busy = false,
  onDelete,
  onToggleStaffPick,
  staffPickExists = false,
}: MovieCardProps) {
  const [menuOpen, setMenuOpen] = useState(false);
  const menuRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    function onDocClick(e: MouseEvent) {
      if (!menuRef.current) return;
      if (!menuRef.current.contains(e.target as Node)) setMenuOpen(false);
    }
    function onKeyDown(e: KeyboardEvent) {
      if (e.key === "Escape") setMenuOpen(false);
    }
    if (menuOpen) {
      document.addEventListener("mousedown", onDocClick);
      document.addEventListener("keydown", onKeyDown);
    }
    return () => {
      document.removeEventListener("mousedown", onDocClick);
      document.removeEventListener("keydown", onKeyDown);
    };
  }, [menuOpen]);

  const staffActionLabel = isStaffPick
    ? "Unmark Staff Pick"
    : staffPickExists
      ? "Replace Staff Pick"
      : "Mark Staff Pick";

  return (
    <article className="relative rounded-2xl border border-zinc-800 bg-zinc-950 p-4 text-zinc-100">
      {isAdmin && (
        <div ref={menuRef} className="absolute right-3 top-3 z-30">
          <button
            type="button"
            onClick={() => setMenuOpen((v) => !v)}
            className="inline-flex items-center justify-center rounded-lg border border-zinc-800 bg-zinc-950/80 p-2 text-zinc-200 hover:border-zinc-600 disabled:opacity-60"
            aria-label="Admin actions"
            disabled={busy}
          >
            <MoreVertical className="h-4 w-4" />
          </button>

          {menuOpen && (
            <div className="absolute right-0 top-full mt-2 w-60 overflow-hidden rounded-xl border border-zinc-800 bg-zinc-950 shadow-xl">
              <button
                type="button"
                disabled={busy}
                onClick={() => {
                  setMenuOpen(false);
                  onToggleStaffPick?.(!isStaffPick);
                }}
                className="flex w-full items-center gap-2 px-3 py-2 text-left text-sm text-zinc-200 hover:bg-zinc-900 disabled:opacity-60"
              >
                {isStaffPick ? (
                  <StarOff className="h-4 w-4 text-zinc-300" />
                ) : (
                  <Star className="h-4 w-4 text-zinc-300" />
                )}
                <span className="min-w-0">{staffActionLabel}</span>
              </button>

              <div className="h-px bg-zinc-800" />

              <button
                type="button"
                disabled={busy}
                onClick={() => {
                  setMenuOpen(false);
                  onDelete?.();
                }}
                className="flex w-full items-center gap-2 px-3 py-2 text-left text-sm text-zinc-200 hover:bg-zinc-900  disabled:opacity-60"
              >
                <Trash2 className="h-4 w-4 text-zinc-300" />
                Delete
              </button>
            </div>
          )}
        </div>
      )}

      <div className="flex min-h-28 gap-4">
        <div className="h-28 w-20 shrink-0 overflow-hidden rounded-xl border border-zinc-800 bg-zinc-900">
          {posterUrl ? (
            <Image
              src={posterUrl}
              alt={`${title} poster`}
              width={320}
              height={480}
              style={{ width: "100%", height: "100%", objectFit: "cover" }}
              sizes="80px"
              priority={false}
            />
          ) : (
            <div className="h-full w-full bg-linear-to-br from-zinc-900 via-zinc-800 to-purple-950" />
          )}
        </div>

        <div className="min-w-0 flex-1 flex flex-col">
          <div className="space-y-2">
            <div className="flex flex-wrap items-center gap-2 pr-10">
              <h3 className="max-w-[60%] truncate text-base font-semibold text-white">
                {title}
              </h3>

              <span className="shrink-0 rounded-full border border-zinc-700 bg-zinc-900 px-2.5 py-1 text-xs text-zinc-300">
                {genre}
              </span>

              {isStaffPick && (
                <span className="shrink-0 rounded-full border border-purple-500/40 bg-purple-500/10 px-2.5 py-1 text-[11px] font-semibold text-purple-300">
                  Staff Pick ✦
                </span>
              )}
            </div>

            <p className="text-sm leading-6 text-zinc-400">
              {truncate(blurb, 180)}
            </p>
          </div>

          <div className="mt-auto flex flex-wrap items-center justify-between gap-2 pt-3">
            {createdByName ? (
              <div className="text-xs text-zinc-500">
                Added by{" "}
                <span className="font-medium text-zinc-300">
                  {createdByName}
                </span>
              </div>
            ) : (
              <span />
            )}

            <Link
              href={link}
              target="_blank"
              rel="noreferrer"
              className="inline-flex items-center gap-1.5 rounded-lg border border-zinc-700 bg-zinc-900 px-3 py-2 text-xs font-medium text-zinc-200 hover:border-purple-500"
            >
              Open link
              <ExternalLink className="h-3.5 w-3.5 text-zinc-300" />
            </Link>
          </div>
        </div>
      </div>
    </article>
  );
}
