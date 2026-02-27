import { mutation, query } from "./_generated/server";
import { v } from "convex/values";
import type { Doc } from "./_generated/dataModel";
import { getUserRole, requireAdmin, requireIdentity } from "./lib/auth";

export const GENRES = [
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

type Genre = (typeof GENRES)[number];

function normalizeGenre(input: string) {
  return input.trim().toLowerCase();
}

function validateGenre(genre: string): Genre {
  const g = normalizeGenre(genre);
  if (!GENRES.includes(g as Genre)) {
    throw new Error(`Invalid genre. Allowed: ${GENRES.join(", ")}`);
  }
  return g as Genre;
}

function validateLink(link: string) {
  try {
    const url = new URL(link);
    if (!["http:", "https:"].includes(url.protocol)) {
      throw new Error("Link must be http/https");
    }
    return url.toString();
  } catch {
    throw new Error("Invalid link URL");
  }
}

function validateText(name: string, value: string, max: number) {
  const trimmed = value.trim();
  if (!trimmed) throw new Error(`${name} is required`);
  if (trimmed.length > max) throw new Error(`${name} must be <= ${max} chars`);
  return trimmed;
}

type RecommendationDoc = Doc<"recommendations">;

function toClient(rec: RecommendationDoc) {
  return {
    _id: rec._id,
    title: rec.title,
    genre: rec.genre,
    link: rec.link,
    blurb: rec.blurb,
    createdByUserId: rec.createdByUserId,
    createdByName: rec.createdByName,
    isStaffPick: rec.isStaffPick,
    createdAt: rec.createdAt,
    posterUrl: rec.posterUrl,
    tmdbId: rec.tmdbId,
  };
}

export const getLatestPublicRecs = query({
  args: { limit: v.optional(v.number()) },
  handler: async (ctx, args) => {
    const limit = Math.min(Math.max(args.limit ?? 5, 1), 50);

    const recs = await ctx.db
      .query("recommendations")
      .withIndex("by_createdAt")
      .order("desc")
      .take(limit);

    return recs.map(toClient);
  },
});

export const getAllRecs = query({
  args: { genre: v.optional(v.string()) },
  handler: async (ctx, args) => {
    await requireIdentity(ctx);

    const genre = args.genre ? validateGenre(args.genre) : undefined;

    let recs: RecommendationDoc[];

    if (genre) {
      recs = await ctx.db
        .query("recommendations")
        .withIndex("by_genre", (q) => q.eq("genre", genre))
        .collect();

      recs.sort((a, b) => b.createdAt - a.createdAt);
    } else {
      recs = await ctx.db
        .query("recommendations")
        .withIndex("by_createdAt")
        .order("desc")
        .collect();
    }

    return recs.map(toClient);
  },
});

export const createRec = mutation({
  args: {
    title: v.string(),
    genre: v.string(),
    link: v.string(),
    blurb: v.string(),
    posterUrl: v.optional(v.string()),
    tmdbId: v.optional(v.number()),
  },
  handler: async (ctx, args) => {
    const identity = await requireIdentity(ctx);

    const title = validateText("Title", args.title, 120);
    const genre = validateGenre(args.genre);
    const link = validateLink(args.link);
    const blurb = validateText("Blurb", args.blurb, 280);

    const posterUrl = args.posterUrl ? validateLink(args.posterUrl) : undefined;
    const tmdbId =
      typeof args.tmdbId === "number" ? Math.floor(args.tmdbId) : undefined;

    const now = Date.now();

    const createdByName =
      identity.name?.trim() ||
      identity.givenName?.trim() ||
      identity.nickname?.trim() ||
      "Anonymous";

    const createdByEmail =
      typeof identity.email === "string" ? identity.email : undefined;

    const recId = await ctx.db.insert("recommendations", {
      title,
      genre,
      link,
      blurb,
      createdByUserId: identity.subject,
      createdByName,
      createdByEmail,
      isStaffPick: false,
      createdAt: now,
      updatedAt: now,
      posterUrl,
      tmdbId,
    });

    return { recId };
  },
});

export const deleteRec = mutation({
  args: { recId: v.id("recommendations") },
  handler: async (ctx, args) => {
    const identity = await requireIdentity(ctx);

    const rec = await ctx.db.get(args.recId);
    if (!rec) throw new Error("Recommendation not found");

    const role = await getUserRole(ctx);
    const isOwner = rec.createdByUserId === identity.subject;
    const isAdmin = role === "admin";

    if (!isOwner && !isAdmin) {
      throw new Error(
        "Forbidden: You can only delete your own recommendations"
      );
    }

    await ctx.db.delete(args.recId);
    return { success: true };
  },
});

export const markStaffPick = mutation({
  args: {
    recId: v.id("recommendations"),
    isStaffPick: v.optional(v.boolean()),
  },
  handler: async (ctx, args) => {
    await requireAdmin(ctx);

    const rec = await ctx.db.get(args.recId);
    if (!rec) throw new Error("Recommendation not found");

    const nextValue = args.isStaffPick ?? true;

    if (nextValue) {
      const existing = await ctx.db
        .query("recommendations")
        .withIndex("by_staffPick", (q) => q.eq("isStaffPick", true))
        .collect();

      const now = Date.now();
      for (const r of existing) {
        if (r._id !== args.recId) {
          await ctx.db.patch(r._id, { isStaffPick: false, updatedAt: now });
        }
      }
    }

    await ctx.db.patch(args.recId, {
      isStaffPick: nextValue,
      updatedAt: Date.now(),
    });

    return { success: true };
  },
});
