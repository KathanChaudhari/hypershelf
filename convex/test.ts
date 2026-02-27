import { query } from "./_generated/server";

export const whoAmI = query({
  args: {},
  handler: async (ctx) => {
    const identity = await ctx.auth.getUserIdentity();

    if (!identity) {
      return {
        authenticated: false,
        message: "Not signed in",
      };
    }

    return {
      authenticated: true,
      subject: identity.subject, 
      name: identity.name ?? null,
      email: identity.email ?? null,
      
    };
  },
});