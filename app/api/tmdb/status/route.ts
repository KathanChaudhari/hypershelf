import { NextResponse } from "next/server";

export const dynamic = "force-dynamic";

export async function GET() {
  const token = process.env.TMDB_READ_TOKEN;
  const apiKey = process.env.TMDB_API_KEY;

  const enabled = Boolean(token || apiKey);

  return NextResponse.json(
    {
      enabled,
      message: enabled
        ? undefined
        : "Add TMDB APIs to use searchbar",
    },
    { headers: { "Cache-Control": "no-store" } }
  );
}