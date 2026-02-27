import { query } from "./_generated/server";
import { getUserRole } from "./lib/auth";

export const myRole = query({
  args: {},
  handler: async (ctx) => {
    const identity = await ctx.auth.getUserIdentity();
    if (!identity) return { signedIn: false, role: null };

    const role = await getUserRole(ctx);
    return { signedIn: true, role, userId: identity.subject };
  },
});
