import { desc } from "drizzle-orm";
import { db } from "@/db";
import { links } from "@/db/schema";
import { HomeView } from "./home-view";

export const dynamic = "force-dynamic";

export default async function HomePage() {
  // Server-render the initial list so the first paint is meaningful.
  const rows = await db
    .select()
    .from(links)
    .orderBy(desc(links.createdAt))
    .limit(50);

  const baseUrl = process.env.NEXT_PUBLIC_BASE_URL ?? "";
  const enriched = rows.map((row) => ({
    id: row.id,
    shortCode: row.shortCode,
    shortUrl: `${baseUrl ? baseUrl.replace(/\/$/, "") : ""}/${row.shortCode}`,
    originalUrl: row.originalUrl,
    title: row.title,
    clicks: row.clicks,
    isActive: row.isActive,
    createdAt: row.createdAt.toISOString(),
    expiresAt: row.expiresAt ? row.expiresAt.toISOString() : null,
  }));

  return <HomeView initialLinks={enriched} />;
}
