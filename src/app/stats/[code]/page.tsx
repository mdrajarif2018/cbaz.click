import Link from "next/link";
import { notFound } from "next/navigation";
import { and, desc, eq, gte, sql } from "drizzle-orm";
import { db } from "@/db";
import { linkClicks, links } from "@/db/schema";
import { StatsView } from "./stats-view";

export const dynamic = "force-dynamic";

interface PageProps {
  params: Promise<{ code: string }>;
}

export default async function StatsPage({ params }: PageProps) {
  const { code } = await params;

  const [link] = await db
    .select()
    .from(links)
    .where(eq(links.shortCode, code))
    .limit(1);

  if (!link) notFound();

  const since = new Date(Date.now() - 7 * 24 * 60 * 60 * 1000);

  const [daily, topReferers, recent, totals] = await Promise.all([
    db
      .select({
        day: sql<string>`to_char(date_trunc('day', ${linkClicks.clickedAt}), 'YYYY-MM-DD')`,
        count: sql<number>`count(*)::int`,
      })
      .from(linkClicks)
      .where(
        and(eq(linkClicks.linkId, link.id), gte(linkClicks.clickedAt, since)),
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
        and(eq(linkClicks.linkId, link.id), gte(linkClicks.clickedAt, since)),
      )
      .groupBy(linkClicks.referer)
      .orderBy(sql`count(*) desc`)
      .limit(8),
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
      .limit(50),
    db
      .select({
        total: sql<number>`count(*)::int`,
        last24h: sql<number>`count(*) filter (where ${linkClicks.clickedAt} >= now() - interval '1 day')::int`,
        last7d: sql<number>`count(*) filter (where ${linkClicks.clickedAt} >= now() - interval '7 days')::int`,
        uniqueCountries: sql<number>`count(distinct ${linkClicks.country})::int`,
      })
      .from(linkClicks)
      .where(eq(linkClicks.linkId, link.id)),
  ]);

  const baseUrl = process.env.NEXT_PUBLIC_BASE_URL ?? "";
  const shortUrl = `${baseUrl ? baseUrl.replace(/\/$/, "") : ""}/${link.shortCode}`;

  return (
    <StatsView
      link={{
        id: link.id,
        shortCode: link.shortCode,
        shortUrl,
        originalUrl: link.originalUrl,
        title: link.title,
        clicks: link.clicks,
        isActive: link.isActive,
        createdAt: link.createdAt.toISOString(),
        expiresAt: link.expiresAt ? link.expiresAt.toISOString() : null,
      }}
      analytics={{
        totalClicks: totals[0]?.total ?? 0,
        last24h: totals[0]?.last24h ?? 0,
        last7d: totals[0]?.last7d ?? 0,
        uniqueCountries: totals[0]?.uniqueCountries ?? 0,
        daily: daily,
        topReferers: topReferers,
      }}
      recentClicks={recent.map((row) => ({
        id: row.id,
        clickedAt: row.clickedAt.toISOString(),
        userAgent: row.userAgent,
        referer: row.referer,
        country: row.country,
      }))}
    />
  );
}
