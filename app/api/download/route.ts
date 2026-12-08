import { NextRequest, NextResponse } from "next/server";

export const runtime = "nodejs";

export async function GET(req: NextRequest) {
  const url = req.nextUrl.searchParams.get("url");
  if (!url) return NextResponse.json({ error: "missing url" }, { status: 400 });

  const backend = "https://baemlabs-production.up.railway.app";

  const r = await fetch(`${backend}/info?url=${encodeURIComponent(url)}`);
  const data = await r.json();
  return NextResponse.json(data);
}
