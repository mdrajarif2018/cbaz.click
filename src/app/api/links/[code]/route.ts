import { NextRequest } from "next/server";
import { and, desc, eq, gte, sql } from "drizzle-orm";
import { db } from "@/db";
import { linkClicks, links } from "@/db/schema";

export const dynamic = "force-dynamic";

interface RouteContext {
  params: Promise<{ code: string }>;
}

export async function GET(
  request: NextRequest,
  context: RouteContext,
) {
  const { code } = await context.params;

  const [link] = await db
    .select()
    .from(links)
    .where(eq(links.shortCode, code))
    .limit(1);

  if (!link) {
    return Response.json({ error: "Link not found" }, { status: 404 });
  }

  const since = new Date(Date.now() - 7 * 24 * 60 * 60 * 1000);

  const [dailyRows, topReferers, recentClicks, totals] = await Promise.all([
    db
      .select({
        day: sql<string>`to_char(date_trunc('day', ${linkClicks.clickedAt}), 'YYYY-MM-DD')`,
        count: sql<number>`count(*)::int`,
      })
      .from(linkClicks)
      .where(
        and(
          eq(linkClicks.linkId, link.id),
          gte(linkClicks.clickedAt, since),
        ),
      )
      .groupBy(sql`date_trunc('day', ${linkClicks.clickedAt})`)
      .orderBy(sql`date_trunc('day', ${linkClicks.clickedAt})`),
    db
      .select({
        referer: sql<string>`coalesce(nullif(${linkClicks.referer}, ''), 'Direct / None')`,
        count: sql<number>`count(*)::int`,
      })
      .from(linkClicks)
      .where(
        and(
          eq(linkClicks.linkId, link.id),
          gte(linkClicks.clickedAt, since),
        ),
      )
      .groupBy(linkClicks.referer)
      .orderBy(sql`count(*) desc`)
      .limit(5),
    db
      .select({
        id: linkClicks.id,
        clickedAt: linkClicks.clickedAt,
        userAgent: linkClicks.userAgent,
        referer: linkClicks.referer,
        country: linkClicks.country,
      })
      .from(linkClicks)
      .where(eq(linkClicks.linkId, link.id))
      .orderBy(desc(linkClicks.clickedAt))
      .limit(20),
    db
      .select({
        total: sql<number>`count(*)::int`,
        last24h: sql<number>`count(*) filter (where ${linkClicks.clickedAt} >= now() - interval '1 day')::int`,
      })
      .from(linkClicks)
      .where(eq(linkClicks.linkId, link.id)),
  ]);

  return Response.json({
    link: {
      id: link.id,
      shortCode: link.shortCode,
      originalUrl: link.originalUrl,
      title: link.title,
      clicks: link.clicks,
      isActive: link.isActive,
      createdAt: link.createdAt,
      expiresAt: link.expiresAt,
    },
    analytics: {
      totalClicks: totals[0]?.total ?? 0,
      last24h: totals[0]?.last24h ?? 0,
      daily: dailyRows,
      topReferers,
    },
    recentClicks,
  });
}

export async function DELETE(
  _request: NextRequest,
  context: RouteContext,
) {
  const { code } = await context.params;
  const [deleted] = await db
    .delete(links)
    .where(eq(links.shortCode, code))
    .returning({ id: links.id });
  if (!deleted) {
    return Response.json({ error: "Link not found" }, { status: 404 });
  }
  return Response.json({ ok: true });
}
