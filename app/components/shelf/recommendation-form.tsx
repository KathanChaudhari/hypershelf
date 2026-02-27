"use client";

import { useMemo, useState } from "react";
import { SelectedMoviePreview } from "./selected-movie-preview";
import { TmdbSearchBox, type TmdbResult } from "./tmdb-search-box";

const GENRES = [
  "horror",
  "action",
  "comedy",
  "drama",
  "sci-fi",
  "romance",
  "thriller",
  "fantasy",
  "animation",
  "documentary",
] as const;

export type Genre = (typeof GENRES)[number];

type RecommendationFormValues = {
  title: string;
  genre: Genre;
  link: string;
  blurb: string;
  posterUrl?: string;
  tmdbId?: number;
};

type RecommendationFormProps = {
  onSubmit: (values: RecommendationFormValues) => Promise<void>;
  submitting?: boolean;
  serverError?: string;
};

type FormErrors = Partial<Record<keyof RecommendationFormValues, string>>;

function isValidHttpUrl(value: string) {
  try {
    const url = new URL(value);
    return url.protocol === "http:" || url.protocol === "https:";
  } catch {
    return false;
  }
}

function buildPosterUrl(posterPath: string | null) {
  if (!posterPath) return undefined;
  return `https://image.tmdb.org/t/p/w500${posterPath}`;
}

function buildTmdbMovieLink(tmdbId: number) {
  return `https://www.themoviedb.org/movie/${tmdbId}`;
}

const TMDB_TO_APP_GENRE: Record<string, Genre | undefined> = {
  Horror: "horror",
  Action: "action",
  Comedy: "comedy",
  Drama: "drama",
  "Science Fiction": "sci-fi",
  Romance: "romance",
  Thriller: "thriller",
  Fantasy: "fantasy",
  Animation: "animation",
  Documentary: "documentary",
};

function pickGenreFromTmdb(genres?: string[]): Genre | null {
  if (!genres?.length) return null;
  for (const g of genres) {
    const mapped = TMDB_TO_APP_GENRE[g];
    if (mapped) return mapped;
  }
  return null;
}

function upsertFieldError<K extends keyof RecommendationFormValues>(
  field: K,
  nextErrors: FormErrors,
  prev: FormErrors
) {
  const updated = { ...prev };
  const msg = nextErrors[field];
  if (msg) updated[field] = msg;
  else delete updated[field];
  return updated;
}

export function RecommendationForm({
  onSubmit,
  submitting = false,
  serverError,
}: RecommendationFormProps) {
  const [search, setSearch] = useState("");

  const [posterUrl, setPosterUrl] = useState<string | undefined>(undefined);
  const [tmdbId, setTmdbId] = useState<number | undefined>(undefined);

  const [title, setTitle] = useState("");
  const [genre, setGenre] = useState<Genre>("action");
  const [link, setLink] = useState("");
  const [blurb, setBlurb] = useState("");

  const [errors, setErrors] = useState<FormErrors>({});
  const [touched, setTouched] = useState<
    Partial<Record<keyof RecommendationFormValues, boolean>>
  >({});

  const values = useMemo(
    () => ({ title, genre, link, blurb, posterUrl, tmdbId }),
    [title, genre, link, blurb, posterUrl, tmdbId]
  );

  function validate(v: RecommendationFormValues): FormErrors {
    const next: FormErrors = {};

    if (!v.title.trim()) next.title = "Title is required";
    else if (v.title.trim().length > 120)
      next.title = "Title must be under 120 characters";

    if (!v.genre.trim()) next.genre = "Genre is required";

    if (!v.link.trim()) next.link = "Link is required";
    else if (!isValidHttpUrl(v.link.trim()))
      next.link = "Enter a valid http/https URL";

    if (!v.blurb.trim()) next.blurb = "Blurb is required";
    else if (v.blurb.trim().length > 280)
      next.blurb = "Blurb must be under 280 characters";

    return next;
  }

  function showError<K extends keyof RecommendationFormValues>(key: K) {
    return Boolean(touched[key] && errors[key]);
  }

  function selectMovie(m: TmdbResult) {
    const nextTitle = m.title;
    const nextPoster = buildPosterUrl(m.posterPath);
    const nextLink = buildTmdbMovieLink(m.tmdbId);
    const suggested = pickGenreFromTmdb(m.genres) ?? genre;

    setTitle(nextTitle);
    setPosterUrl(nextPoster);
    setTmdbId(m.tmdbId);
    setLink(nextLink);
    setGenre(suggested);
    setSearch("");

    const nextSnapshot: RecommendationFormValues = {
      ...values,
      title: nextTitle,
      link: nextLink,
      genre: suggested,
      posterUrl: nextPoster,
      tmdbId: m.tmdbId,
    };

    setTouched((prev) => ({ ...prev, title: true, link: true, genre: true }));

    const nextErrors = validate(nextSnapshot);
    setErrors((prev) => {
      let updated = { ...prev };
      updated = upsertFieldError("title", nextErrors, updated);
      updated = upsertFieldError("link", nextErrors, updated);
      updated = upsertFieldError("genre", nextErrors, updated);
      return updated;
    });
  }

  function clearSelectedMovie() {
    setSearch("");
    setTitle("");
    setGenre("action"); 
    setLink("");
    setBlurb("");
    setPosterUrl(undefined);
    setTmdbId(undefined);
    setErrors({});
    setTouched({});
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();

    const nextErrors = validate(values);
    setErrors(nextErrors);

    setTouched({
      title: true,
      genre: true,
      link: true,
      blurb: true,
    });

    if (Object.keys(nextErrors).length > 0) return;

    await onSubmit({
      title: title.trim(),
      genre,
      link: link.trim(),
      blurb: blurb.trim(),
      posterUrl,
      tmdbId,
    });

    setSearch("");
    setTitle("");
    setGenre("action");
    setLink("");
    setBlurb("");
    setPosterUrl(undefined);
    setTmdbId(undefined);
    setErrors({});
    setTouched({});
  }

  return (
    <section className="rounded-2xl border border-zinc-800 bg-zinc-950 p-5 shadow-sm">
      <div className="mb-4">
        <h2 className="text-lg font-semibold text-white">
          Add a recommendation
        </h2>
      </div>

      <div className="mb-4">
        <TmdbSearchBox
          value={search}
          onChange={setSearch}
          onSelect={selectMovie}
          minChars={2}
        />
      </div>

      <div className="mb-4">
        <SelectedMoviePreview
          title={title}
          posterUrl={posterUrl}
          tmdbId={tmdbId}
          onClear={clearSelectedMovie}
        />
      </div>

      <form onSubmit={handleSubmit} className="space-y-4">
        <div className="space-y-1.5">
          <label className="text-sm font-medium text-zinc-200">
            Movie title
          </label>
          <input
            value={title}
            onChange={(e) => {
              const next = e.target.value;
              setTitle(next);

              if (touched.title) {
                setErrors((prev) => {
                  const nextErrors = validate({ ...values, title: next });
                  return upsertFieldError("title", nextErrors, prev);
                });
              }
            }}
            onBlur={() => {
              setTouched((prev) => ({ ...prev, title: true }));
              setErrors((prev) => ({
                ...prev,
                ...validate(values),
              }));
            }}
            placeholder="Type any movie name…"
            className="w-full rounded-xl border border-zinc-800 bg-zinc-900 px-3 py-2.5 text-sm text-zinc-100 placeholder:text-zinc-500 outline-none focus:border-purple-500"
          />
          {showError("title") && (
            <p className="text-xs text-red-400">{errors.title}</p>
          )}
        </div>

        <div className="space-y-1.5">
          <label className="text-sm font-medium text-zinc-200">Genre</label>
          <select
            value={genre}
            onChange={(e) => {
              const next = e.target.value as Genre;
              setGenre(next);

              if (touched.genre) {
                setErrors((prev) => {
                  const nextErrors = validate({ ...values, genre: next });
                  return upsertFieldError("genre", nextErrors, prev);
                });
              }
            }}
            onBlur={() => {
              setTouched((prev) => ({ ...prev, genre: true }));
              setErrors((prev) => ({
                ...prev,
                ...validate(values),
              }));
            }}
            className="w-full rounded-xl border border-zinc-800 bg-zinc-900 px-3 py-2.5 text-sm text-zinc-100 outline-none focus:border-purple-500"
          >
            {GENRES.map((g) => (
              <option key={g} value={g}>
                {g}
              </option>
            ))}
          </select>
          {showError("genre") && (
            <p className="text-xs text-red-400">{errors.genre}</p>
          )}
        </div>

        <div className="space-y-1.5">
          <label className="text-sm font-medium text-zinc-200">Link</label>
          <input
            value={link}
            onChange={(e) => {
              const next = e.target.value;
              setLink(next);

              if (touched.link) {
                setErrors((prev) => {
                  const nextErrors = validate({ ...values, link: next });
                  return upsertFieldError("link", nextErrors, prev);
                });
              }
            }}
            onBlur={() => {
              setTouched((prev) => ({ ...prev, link: true }));
              setErrors((prev) => ({
                ...prev,
                ...validate(values),
              }));
            }}
            placeholder="https://…"
            className="w-full rounded-xl border border-zinc-800 bg-zinc-900 px-3 py-2.5 text-sm text-zinc-100 placeholder:text-zinc-500 outline-none focus:border-purple-500"
          />
          {showError("link") && (
            <p className="text-xs text-red-400">{errors.link}</p>
          )}
        </div>

        <div className="space-y-1.5">
          <label className="text-sm font-medium text-zinc-200">Blurb</label>
          <textarea
            value={blurb}
            onChange={(e) => {
              const next = e.target.value;
              setBlurb(next);

              if (touched.blurb) {
                setErrors((prev) => {
                  const nextErrors = validate({ ...values, blurb: next });
                  return upsertFieldError("blurb", nextErrors, prev);
                });
              }
            }}
            onBlur={() => {
              setTouched((prev) => ({ ...prev, blurb: true }));
              setErrors((prev) => ({
                ...prev,
                ...validate(values),
              }));
            }}
            rows={4}
            placeholder="Why are you recommending this?"
            className="w-full rounded-xl border border-zinc-800 bg-zinc-900 px-3 py-2.5 text-sm text-zinc-100 placeholder:text-zinc-500 outline-none focus:border-purple-500"
          />
          <div className="flex items-center justify-between">
            <p className="text-xs text-zinc-500">{blurb.trim().length}/280</p>
          </div>
          {showError("blurb") && (
            <p className="text-xs text-red-400">{errors.blurb}</p>
          )}
        </div>

        {serverError ? (
          <div className="rounded-xl border border-red-500/30 bg-red-500/10 px-3 py-2 text-sm text-red-300">
            {serverError}
          </div>
        ) : null}

        <button
          type="submit"
          disabled={submitting}
          className="w-full rounded-xl border border-purple-500/40 bg-purple-600 px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-purple-500 disabled:opacity-60"
        >
          {submitting ? "Adding..." : "Add recommendation"}
        </button>
      </form>
    </section>
  );
}
