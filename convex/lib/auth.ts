import type { QueryCtx, MutationCtx } from "../_generated/server";
import type { UserIdentity } from "convex/server";

type Ctx = QueryCtx | MutationCtx;
export type AppRole = "admin" | "user";

export async function requireIdentity(ctx: Ctx): Promise<UserIdentity> {
  const identity = await ctx.auth.getUserIdentity();
  if (!identity) throw new Error("Unauthorized: Sign in required");
  return identity;
}

function readRoleFromPublicMetadata(value: unknown): AppRole {
  if (typeof value !== "object" || value === null) return "user";
  const rec = value as Record<string, unknown>;
  return rec.role === "admin" ? "admin" : "user";
}

export function roleFromIdentity(identity: UserIdentity | null): AppRole {
  if (!identity) return "user";
  return readRoleFromPublicMetadata(identity.publicMetadata);
}

export async function getUserRole(ctx: Ctx): Promise<AppRole> {
  const identity = await ctx.auth.getUserIdentity();
  return roleFromIdentity(identity);
}

export async function requireAdmin(ctx: Ctx): Promise<{ identity: UserIdentity; role: "admin" }> {
  const identity = await requireIdentity(ctx);
  const role = roleFromIdentity(identity);

  if (role !== "admin") throw new Error("Forbidden: Admin access required");
  return { identity, role: "admin" };
}