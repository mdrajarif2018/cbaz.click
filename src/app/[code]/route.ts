import { NextRequest, NextResponse } from "next/server";
import { eq } from "drizzle-orm";
import { headers } from "next/headers";
import { db } from "@/db";
import { linkClicks, links } from "@/db/schema";

export const dynamic = "force-dynamic";

interface RouteContext {
  params: Promise<{ code: string }>;
}

const SHORT_CODE_PATTERN = /^[A-Za-z0-9_-]{3,32}$/;

export async function GET(request: NextRequest, context: RouteContext) {
  const { code } = await context.params;
  if (!SHORT_CODE_PATTERN.test(code)) {
    return NextResponse.json({ error: "Not found" }, { status: 404 });
  }

  const [link] = await db
    .select()
    .from(links)
    .where(eq(links.shortCode, code))
    .limit(1);

  if (!link || !link.isActive) {
    return NextResponse.redirect(new URL("/?missing=1", request.url), 302);
  }

  if (link.expiresAt && link.expiresAt.getTime() < Date.now()) {
    return NextResponse.redirect(new URL("/?expired=1", request.url), 302);
  }

  let ipAddress: string | null = null;
  let country: string | null = null;
  let userAgent: string | null = null;
  let referer: string | null = null;

  try {
    const headerList = await headers();
    const forwarded = headerList.get("x-forwarded-for");
    if (forwarded) {
      ipAddress = forwarded.split(",")[0]?.trim() ?? null;
    } else {
      ipAddress =
        headerList.get("x-real-ip") ??
        headerList.get("cf-connecting-ip") ??
        null;
    }
    country =
      headerList.get("x-vercel-ip-country") ??
      headerList.get("cf-ipcountry") ??
      null;
    userAgent = headerList.get("user-agent") ?? null;
    referer = headerList.get("referer") ?? null;
  } catch {
    // headers() can fail in some edge cases - analytics are best-effort
  }

  // Best-effort analytics. We increment the counter and insert a click row.
  // If anything fails we still want the redirect to succeed.
  try {
    await db.transaction(async (tx) => {
      await tx
        .update(links)
        .set({ clicks: link.clicks + 1 })
        .where(eq(links.id, link.id));
      await tx.insert(linkClicks).values({
        linkId: link.id,
        userAgent,
        referer,
        ipAddress,
        country,
      });
    });
  } catch (err) {
    console.error("Failed to record click", err);
  }

  return NextResponse.redirect(link.originalUrl, 302);
}
