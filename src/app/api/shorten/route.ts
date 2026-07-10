import { NextRequest } from "next/server";
import { and, eq } from "drizzle-orm";
import { db } from "@/db";
import { links } from "@/db/schema";
import { generateShortCode, isReservedCode, normalizeCustomCode } from "@/lib/short-code";
import { normalizeUrl } from "@/lib/validation";

export const dynamic = "force-dynamic";

interface ShortenRequest {
  url: string;
  customCode?: string;
  title?: string;
  expiresAt?: string | null;
}

const MAX_ATTEMPTS = 8;

export async function POST(request: NextRequest) {
  let body: ShortenRequest;
  try {
    body = (await request.json()) as ShortenRequest;
  } catch {
    return Response.json({ error: "Invalid JSON body" }, { status: 400 });
  }

  const originalUrl = normalizeUrl(body.url ?? "");
  if (!originalUrl) {
    return Response.json(
      { error: "Please provide a valid http(s) URL" },
      { status: 400 },
    );
  }

  let shortCode: string | null = null;

  if (body.customCode && body.customCode.trim().length > 0) {
    const normalized = normalizeCustomCode(body.customCode);
    if (normalized.length < 3 || normalized.length > 32) {
      return Response.json(
        { error: "Custom code must be between 3 and 32 characters" },
        { status: 400 },
      );
    }
    if (isReservedCode(normalized)) {
      return Response.json(
        { error: "That custom code is reserved" },
        { status: 400 },
      );
    }
    const [existing] = await db
      .select({ id: links.id })
      .from(links)
      .where(eq(links.shortCode, normalized))
      .limit(1);
    if (existing) {
      return Response.json(
        { error: "That custom code is already in use" },
        { status: 409 },
      );
    }
    shortCode = normalized;
  } else {
    for (let i = 0; i < MAX_ATTEMPTS; i++) {
      const candidate = generateShortCode(7);
      const [existing] = await db
        .select({ id: links.id })
        .from(links)
        .where(eq(links.shortCode, candidate))
        .limit(1);
      if (!existing) {
        shortCode = candidate;
        break;
      }
    }
  }

  if (!shortCode) {
    return Response.json(
      { error: "Could not allocate a unique code, please try again" },
      { status: 500 },
    );
  }

  const title =
    typeof body.title === "string" && body.title.trim().length > 0
      ? body.title.trim().slice(0, 255)
      : null;

  let expiresAt: Date | null = null;
  if (body.expiresAt) {
    const parsed = new Date(body.expiresAt);
    if (Number.isNaN(parsed.getTime())) {
      return Response.json({ error: "Invalid expiresAt" }, { status: 400 });
    }
    expiresAt = parsed;
  }

  const [created] = await db
    .insert(links)
    .values({
      shortCode,
      originalUrl,
      title,
      expiresAt,
    })
    .returning();

  const baseUrl = getBaseUrl(request);
  return Response.json(
    {
      id: created.id,
      shortCode: created.shortCode,
      shortUrl: `${baseUrl}/${created.shortCode}`,
      originalUrl: created.originalUrl,
      title: created.title,
      createdAt: created.createdAt,
      expiresAt: created.expiresAt,
    },
    { status: 201 },
  );
}

export async function GET(request: NextRequest) {
  const { searchParams } = new URL(request.url);
  const search = searchParams.get("q")?.trim();
  const where = search
    ? undefined // Simple in-memory filter below keeps the demo fast
    : undefined;

  const rows = await db
    .select()
    .from(links)
    .orderBy(links.createdAt)
    .limit(500);

  const filtered = search
    ? rows.filter((row) => {
        const q = search.toLowerCase();
        return (
          row.shortCode.toLowerCase().includes(q) ||
          row.originalUrl.toLowerCase().includes(q) ||
          (row.title ?? "").toLowerCase().includes(q)
        );
      })
    : rows;

  const baseUrl = getBaseUrl(request);
  const enriched = filtered.map((row) => ({
    id: row.id,
    shortCode: row.shortCode,
    shortUrl: `${baseUrl}/${row.shortCode}`,
    originalUrl: row.originalUrl,
    title: row.title,
    clicks: row.clicks,
    isActive: row.isActive,
    createdAt: row.createdAt,
    expiresAt: row.expiresAt,
  }));

  return Response.json({ links: enriched });
}

function getBaseUrl(request: NextRequest): string {
  const fromEnv = process.env.NEXT_PUBLIC_BASE_URL;
  if (fromEnv) return fromEnv.replace(/\/$/, "");
  const url = new URL(request.url);
  return `${url.protocol}//${url.host}`;
}
