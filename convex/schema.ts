import { defineSchema, defineTable } from "convex/server";
import { v } from "convex/values";

export default defineSchema({
  recommendations: defineTable({
    title: v.string(),
    genre: v.string(),
    link: v.string(),
    blurb: v.string(),
    createdByUserId: v.string(),
    createdByName: v.string(),
    createdByEmail: v.optional(v.string()),
    isStaffPick: v.boolean(),
    createdAt: v.number(),
    updatedAt: v.number(),
    posterUrl: v.optional(v.string()),
    tmdbId: v.optional(v.number()),
  })
    .index("by_createdAt", ["createdAt"])
    .index("by_staffPick", ["isStaffPick"])
    .index("by_genre", ["genre"])
    .index("by_user", ["createdByUserId"])
    .index("by_user_createdAt", ["createdByUserId", "createdAt"]),
});
