import { NextRequest, NextResponse } from "next/server";

export const runtime = "nodejs";

export async function GET(req: NextRequest) {
  const url = req.nextUrl.searchParams.get("url");
  if (!url) return NextResponse.json({ error: "missing url" }, { status: 400 });

  const backend = "https://baemlabs-production.up.railway.app";
  if (!backend) {
    return NextResponse.json({
      title: "demo — backend belum diset",
      options: ["360p","480p","720p","1080p","1440p","2160p","4320p (8K)"].map((q) => ({
        label: q, quality: q, format: "video/mp4",
        url: "https://example.com/demo.mp4"
      }))
    });
  }

  const r = await fetch(`${backend}/info?url=${encodeURIComponent(url)}`);
  const data = await r.json();
  return NextResponse.json(data);
}
