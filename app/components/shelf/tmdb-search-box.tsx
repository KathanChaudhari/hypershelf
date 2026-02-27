"use client";

import Image from "next/image";
import { useCallback, useEffect, useRef, useState } from "react";
import { Search } from "lucide-react";

export type TmdbResult = {
  tmdbId: number;
  title: string;
  year: string | null;
  posterPath: string | null;
  genreIds?: number[];
  genres?: string[];
};

type Props = {
  value: string;
  onChange: (v: string) => void;
  onSelect: (m: TmdbResult) => void;
  minChars?: number;
};

function buildPosterUrl(posterPath: string | null) {
  return posterPath ? `https://image.tmdb.org/t/p/w500${posterPath}` : undefined;
}

function getErrorMessage(err: unknown) {
  return err instanceof Error ? err.message : "Network error while searching";
}

function isTmdbResultArray(value: unknown): value is TmdbResult[] {
  if (!Array.isArray(value)) return false;

  return value.every((x) => {
    if (typeof x !== "object" || x === null) return false;
    const r = x as Record<string, unknown>;
    return (
      typeof r.tmdbId === "number" &&
      typeof r.title === "string" &&
      (typeof r.year === "string" || r.year === null) &&
      (typeof r.posterPath === "string" || r.posterPath === null)
    );
  });
}

function readDisabledInfo(data: unknown): { disabled: boolean; message?: string } {
  if (typeof data !== "object" || data === null) return { disabled: false };
  const obj = data as Record<string, unknown>;
  return {
    disabled: obj.disabled === true,
    message: typeof obj.message === "string" ? obj.message : undefined,
  };
}

function readError(data: unknown): string | undefined {
  if (typeof data !== "object" || data === null) return undefined;
  const obj = data as Record<string, unknown>;
  return typeof obj.error === "string" ? obj.error : undefined;
}

type StatusResp = { enabled: boolean; message?: string };
function isStatusResp(v: unknown): v is StatusResp {
  if (typeof v !== "object" || v === null) return false;
  const o = v as Record<string, unknown>;
  return (
    typeof o.enabled === "boolean" &&
    (o.message === undefined || typeof o.message === "string")
  );
}

export function TmdbSearchBox({ value, onChange, onSelect, minChars = 2}: Props) {
  const [open, setOpen] = useState(false);
  const [loading, setLoading] = useState(false);
  const [err, setErr] = useState("");
  const [results, setResults] = useState<TmdbResult[]>([]);

  const [statusChecked, setStatusChecked] = useState(false);
  const [tmdbDisabled, setTmdbDisabled] = useState(false);
  const [tmdbDisabledMsg, setTmdbDisabledMsg] = useState(
    "Add TMDB APIs to use Searchbar"
  );

  const debounceRef = useRef<number | null>(null);
  const rootRef = useRef<HTMLDivElement | null>(null);
  const abortRef = useRef<AbortController | null>(null);

  useEffect(() => {
    let alive = true;

    (async () => {
      try {
        const resp = await fetch("/api/tmdb/status", { cache: "no-store" });
        const data: unknown = await resp.json().catch(() => null);

        if (!alive) return;

        if (isStatusResp(data)) {
          setTmdbDisabled(!data.enabled);
          if (!data.enabled && data.message) setTmdbDisabledMsg(data.message);
        }
      } catch {
      } finally {
        if (alive) setStatusChecked(true);
      }
    })();

    return () => {
      alive = false;
    };
  }, []);

  const runSearch = useCallback(
    async (q: string) => {
      abortRef.current?.abort();
      const controller = new AbortController();
      abortRef.current = controller;

      setErr("");
      setLoading(true);

      try {
        const resp = await fetch(`/api/tmdb/search?q=${encodeURIComponent(q)}`, {
          signal: controller.signal,
          cache: "no-store",
        });

        const data: unknown = await resp.json().catch(() => ({}));

        const disabledInfo = readDisabledInfo(data);
        if (disabledInfo.disabled) {
          setTmdbDisabled(true);
          setTmdbDisabledMsg(disabledInfo.message ?? tmdbDisabledMsg);
          setResults([]);
          setOpen(false);
          setErr("");
          return;
        }

        if (!resp.ok) {
          setResults([]);
          setErr(readError(data) ?? "TMDB search failed");
          return;
        }

        const obj = data as Record<string, unknown>;
        const next = isTmdbResultArray(obj.results) ? (obj.results as TmdbResult[]) : [];
        setResults(next);
      } catch (e: unknown) {
        if (e instanceof DOMException && e.name === "AbortError") return;
        setResults([]);
        setErr(getErrorMessage(e));
      } finally {
        setLoading(false);
      }
    },
    [tmdbDisabledMsg]
  );

  useEffect(() => {
    if (!statusChecked) return;
    if (tmdbDisabled) return;

    const q = value.trim();

    if (debounceRef.current) window.clearTimeout(debounceRef.current);

    if (q.length < minChars) {
      abortRef.current?.abort();
      setResults([]);
      setErr("");
      setLoading(false);
      setOpen(false);
      return;
    }

    setOpen(true);
    debounceRef.current = window.setTimeout(() => {
      void runSearch(q);
    }, 350);

    return () => {
      if (debounceRef.current) window.clearTimeout(debounceRef.current);
    };
  }, [value, minChars, tmdbDisabled, statusChecked, runSearch]);

  useEffect(() => {
    if (!open) return;

    function onDocClick(e: MouseEvent) {
      if (!rootRef.current) return;
      if (!rootRef.current.contains(e.target as Node)) setOpen(false);
    }
    function onKeyDown(e: KeyboardEvent) {
      if (e.key === "Escape") setOpen(false);
    }

    document.addEventListener("mousedown", onDocClick);
    document.addEventListener("keydown", onKeyDown);
    return () => {
      document.removeEventListener("mousedown", onDocClick);
      document.removeEventListener("keydown", onKeyDown);
    };
  }, [open]);

  const disabled = statusChecked && tmdbDisabled;

  return (
    <div ref={rootRef} className="relative">
      <div className="pointer-events-none absolute top-3.5 left-4  flex items-center text-zinc-500">
        <Search className="h-4 w-4" />
      </div>

      <input
        value={value}
        onChange={(e) => onChange(e.target.value)}
        onFocus={() => {
          if (disabled) return;
          if (value.trim().length >= minChars) setOpen(true);
        }}
        disabled={disabled}
        placeholder={disabled ? "TMDB search disabled" : "Search on TMDB…"}
        className={[
          "h-11 w-full rounded-full border bg-zinc-900 pl-11 pr-4 text-sm outline-none",
          disabled
            ? "cursor-not-allowed border-zinc-800 text-zinc-500 placeholder:text-zinc-600"
            : "border-zinc-800 text-zinc-100 placeholder:text-zinc-500 focus:border-purple-500",
        ].join(" ")}
      />

      {disabled ? (
        <p className="mt-2 text-xs text-zinc-500">{tmdbDisabledMsg}</p>
      ) : null}

      {!disabled && open && (
        <div className="absolute z-20 mt-2 w-full overflow-hidden rounded-xl border border-zinc-800 bg-zinc-950 shadow-lg">
          {loading ? (
            <div className="p-3 text-sm text-zinc-400">Searching…</div>
          ) : err ? (
            <div className="p-3 text-sm text-red-300">{err}</div>
          ) : results.length === 0 ? (
            <div className="p-3 text-sm text-zinc-400">No results.</div>
          ) : (
            <ul className="max-h-72 overflow-y-auto">
              {results.map((m) => {
                const poster = buildPosterUrl(m.posterPath);
                return (
                  <li key={m.tmdbId}>
                    <button
                      type="button"
                      onClick={() => {
                        onSelect(m);
                        setOpen(false);
                      }}
                      className="flex w-full items-center gap-3 px-3 py-2 text-left hover:bg-zinc-900"
                    >
                      <div className="relative h-12 w-9 overflow-hidden rounded-md border border-zinc-800 bg-zinc-900">
                        {poster ? (
                          <Image
                            src={poster}
                            alt={m.title ? `${m.title} poster` : "Movie poster"}
                            fill
                            sizes="36px"
                            className="object-cover"
                            priority={false}
                          />
                        ) : null}
                      </div>

                      <div className="min-w-0">
                        <p className="truncate text-sm font-medium text-zinc-100">
                          {m.title}
                        </p>
                        <p className="text-xs text-zinc-500">{m.year ?? "—"}</p>
                      </div>
                    </button>
                  </li>
                );
              })}
            </ul>
          )}
        </div>
      )}
    </div>
  );
}