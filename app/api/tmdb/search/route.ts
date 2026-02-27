import { NextResponse } from "next/server";

export const dynamic = "force-dynamic";

async function fetchWithTimeout(url: string, init: RequestInit, ms = 8000) {
  const controller = new AbortController();
  const id = setTimeout(() => controller.abort(), ms);
  try {
    return await fetch(url, { ...init, signal: controller.signal });
  } finally {
    clearTimeout(id);
  }
}

async function fetchWithRetry(url: string, init: RequestInit, tries = 3) {
  let lastErr: unknown;
  for (let i = 0; i < tries; i++) {
    try {
      return await fetchWithTimeout(url, init, 10000);
    } catch (err) {
      lastErr = err;
      await new Promise((r) => setTimeout(r, 300 * (i + 1)));
    }
  }
  throw lastErr;
}

let genreCache: { map: Map<number, string>; fetchedAt: number } | null = null;

type TmdbGenre = { id: number; name: string };
type TmdbGenreListResponse = { genres?: TmdbGenre[] };

function isTmdbGenreListResponse(v: unknown): v is TmdbGenreListResponse {
  if (typeof v !== "object" || v === null) return false;
  const obj = v as Record<string, unknown>;
  if (obj.genres === undefined) return true;
  if (!Array.isArray(obj.genres)) return false;
  return obj.genres.every((g) => {
    if (typeof g !== "object" || g === null) return false;
    const gg = g as Record<string, unknown>;
    return typeof gg.id === "number" && typeof gg.name === "string";
  });
}

async function getGenreMap(headers: Record<string, string>, apiKey?: string) {
  const ONE_DAY = 24 * 60 * 60 * 1000;

  if (genreCache && Date.now() - genreCache.fetchedAt < ONE_DAY) {
    return genreCache.map;
  }

  const url = new URL("https://api.themoviedb.org/3/genre/movie/list");
  url.searchParams.set("language", "en-US");
  if (apiKey) url.searchParams.set("api_key", apiKey);

  const resp = await fetchWithRetry(url.toString(), { headers }, 3);

  if (!resp.ok) {
    genreCache = { map: new Map(), fetchedAt: Date.now() };
    return genreCache.map;
  }

  const raw: unknown = await resp.json();
  if (!isTmdbGenreListResponse(raw)) {
    genreCache = { map: new Map(), fetchedAt: Date.now() };
    return genreCache.map;
  }

  const map = new Map<number, string>();
  for (const g of raw.genres ?? []) map.set(g.id, g.name);

  genreCache = { map, fetchedAt: Date.now() };
  return map;
}

type TmdbMovie = {
  id: number;
  title: string;
  release_date?: string;
  poster_path?: string | null;
  genre_ids?: number[];
};

type TmdbSearchResponse = { results?: TmdbMovie[] };

function isTmdbSearchResponse(v: unknown): v is TmdbSearchResponse {
  if (typeof v !== "object" || v === null) return false;
  const obj = v as Record<string, unknown>;
  if (obj.results === undefined) return true;
  if (!Array.isArray(obj.results)) return false;

  return obj.results.every((m) => {
    if (typeof m !== "object" || m === null) return false;
    const mm = m as Record<string, unknown>;

    const idOk = typeof mm.id === "number";
    const titleOk = typeof mm.title === "string";
    const releaseOk =
      mm.release_date === undefined || typeof mm.release_date === "string";
    const posterOk =
      mm.poster_path === undefined ||
      mm.poster_path === null ||
      typeof mm.poster_path === "string";
    const genreIdsOk =
      mm.genre_ids === undefined ||
      (Array.isArray(mm.genre_ids) &&
        mm.genre_ids.every((x) => typeof x === "number"));

    return idOk && titleOk && releaseOk && posterOk && genreIdsOk;
  });
}

export async function GET(req: Request) {
  const { searchParams } = new URL(req.url);
  const q = searchParams.get("q")?.trim();
  if (!q) return NextResponse.json({ results: [] });

  const token = process.env.TMDB_READ_TOKEN;
  const apiKey = process.env.TMDB_API_KEY;

  // ✅ No "disabled" response here anymore (status route handles that)
  if (!token && !apiKey) {
    return NextResponse.json(
      { error: "TMDB is not configured" },
      { status: 500, headers: { "Cache-Control": "no-store" } }
    );
  }

  const url = new URL("https://api.themoviedb.org/3/search/movie");
  url.searchParams.set("query", q);
  url.searchParams.set("include_adult", "false");
  url.searchParams.set("language", "en-US");
  url.searchParams.set("page", "1");

  const headers: Record<string, string> = { "Content-Type": "application/json" };

  if (token) {
    headers.Authorization = `Bearer ${token}`;
  } else if (apiKey) {
    url.searchParams.set("api_key", apiKey);
  }

  try {
    const [resp, genreMap] = await Promise.all([
      fetchWithRetry(url.toString(), { headers }, 3),
      getGenreMap(headers, token ? undefined : apiKey),
    ]);

    if (!resp.ok) {
      const text = await resp.text();
      return NextResponse.json(
        { error: "TMDB request failed", status: resp.status, detail: text },
        { status: 502, headers: { "Cache-Control": "no-store" } }
      );
    }

    const raw: unknown = await resp.json();
    if (!isTmdbSearchResponse(raw)) {
      return NextResponse.json(
        { error: "TMDB response shape unexpected" },
        { status: 502, headers: { "Cache-Control": "no-store" } }
      );
    }

    const results = (raw.results ?? []).slice(0, 8).map((m) => {
      const genreIds = m.genre_ids ?? [];
      const genres = genreIds
        .map((id) => genreMap.get(id))
        .filter((x): x is string => Boolean(x));

      return {
        tmdbId: m.id,
        title: m.title,
        year: m.release_date ? m.release_date.slice(0, 4) : null,
        posterPath: m.poster_path ?? null,
        genreIds,
        genres,
      };
    });

    return NextResponse.json(
      { results },
      { headers: { "Cache-Control": "no-store" } }
    );
  } catch (err) {
    const message = err instanceof Error ? err.message : String(err);
    return NextResponse.json(
      { error: "Network error calling TMDB", message },
      { status: 502, headers: { "Cache-Control": "no-store" } }
    );
  }
}