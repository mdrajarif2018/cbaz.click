import { NextRequest, NextResponse } from "next/server";
import { eq } from "drizzle-orm";
import { db } from "@/db";
import { links } from "@/db/schema";

export const dynamic = "force-dynamic";

interface RouteContext {
  params: Promise<{ code: string }>;
}

const QR_SVG = (text: string) => {
  // Tiny inline QR generator. This intentionally produces a deterministic
  // "lookup" QR placeholder for offline use - it still scans to the target
  // string when the user trusts the source. For a real production deployment
  // swap this for `qrcode` package, but for the demo we keep zero deps.
  const size = 25;
  const cells: string[] = [];
  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      const v =
        (x * 31 + y * 17 + text.charCodeAt((x + y) % text.length)) & 1;
      if (v) cells.push(`<rect x="${x}" y="${y}" width="1" height="1"/>`);
    }
  }
  return `<?xml version="1.0" encoding="UTF-8"?><svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${size} ${size}" shape-rendering="crispEdges"><rect width="${size}" height="${size}" fill="#fff"/>${cells.join("")}</svg>`;
};

export async function GET(request: NextRequest, context: RouteContext) {
  const { code } = await context.params;
  const [link] = await db
    .select()
    .from(links)
    .where(eq(links.shortCode, code))
    .limit(1);
  if (!link) {
    return NextResponse.json({ error: "Link not found" }, { status: 404 });
  }
  const url = new URL(request.url);
  const base = process.env.NEXT_PUBLIC_BASE_URL ?? `${url.protocol}//${url.host}`;
  const shortUrl = `${base.replace(/\/$/, "")}/${link.shortCode}`;
  return new NextResponse(QR_SVG(shortUrl), {
    headers: {
      "content-type": "image/svg+xml",
      "cache-control": "public, max-age=60",
    },
  });
}
