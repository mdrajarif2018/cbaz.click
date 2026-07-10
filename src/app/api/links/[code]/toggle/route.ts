import { NextRequest } from "next/server";
import { eq } from "drizzle-orm";
import { db } from "@/db";
import { links } from "@/db/schema";

export const dynamic = "force-dynamic";

interface RouteContext {
  params: Promise<{ code: string }>;
}

export async function PATCH(
  _request: NextRequest,
  context: RouteContext,
) {
  const { code } = await context.params;
  const [existing] = await db
    .select()
    .from(links)
    .where(eq(links.shortCode, code))
    .limit(1);
  if (!existing) {
    return Response.json({ error: "Link not found" }, { status: 404 });
  }

  const [updated] = await db
    .update(links)
    .set({ isActive: !existing.isActive, updatedAt: new Date() })
    .where(eq(links.id, existing.id))
    .returning();

  return Response.json({ link: updated });
}
