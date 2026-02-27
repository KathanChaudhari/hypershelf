import { NextResponse } from "next/server";
import { auth, clerkClient } from "@clerk/nextjs/server";

export const dynamic = "force-dynamic";

export async function POST(req: Request) {
  const { userId } = await auth();
  if (!userId) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const body = await req.json().catch(() => ({}));
  const makeAdmin = Boolean(body?.makeAdmin);

  const password =
    typeof body?.password === "string" ? body.password : undefined;

  const expected = process.env.ADMIN_TOGGLE_PASS;
  if (!expected) {
    return NextResponse.json(
      { error: "ADMIN_TOGGLE_PASS is not set" },
      { status: 500 }
    );
  }

  if (!password || password !== expected) {
    return NextResponse.json({ error: "Wrong password" }, { status: 403 });
  }

  const role = makeAdmin ? "admin" : "user";

  const client = await clerkClient();

  const existing = await client.users.getUser(userId);
  const existingMeta = (existing.publicMetadata ?? {}) as Record<
    string,
    unknown
  >;

  await client.users.updateUser(userId, {
    publicMetadata: { ...existingMeta, role },
  });

  return NextResponse.json(
    { ok: true, role },
    { headers: { "Cache-Control": "no-store" } }
  );
}
