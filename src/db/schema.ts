import {
  pgTable,
  serial,
  text,
  varchar,
  timestamp,
  integer,
  bigint,
  boolean,
  index,
} from "drizzle-orm/pg-core";

export const links = pgTable(
  "links",
  {
    id: serial("id").primaryKey(),
    shortCode: varchar("short_code", { length: 32 }).notNull().unique(),
    originalUrl: text("original_url").notNull(),
    title: varchar("title", { length: 255 }),
    clicks: bigint("clicks", { mode: "number" }).notNull().default(0),
    isActive: boolean("is_active").notNull().default(true),
    expiresAt: timestamp("expires_at", { withTimezone: true }),
    createdAt: timestamp("created_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
    updatedAt: timestamp("updated_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
  },
  (table) => ({
    shortCodeIdx: index("links_short_code_idx").on(table.shortCode),
    createdAtIdx: index("links_created_at_idx").on(table.createdAt),
  }),
);

export const linkClicks = pgTable(
  "link_clicks",
  {
    id: serial("id").primaryKey(),
    linkId: integer("link_id")
      .notNull()
      .references(() => links.id, { onDelete: "cascade" }),
    clickedAt: timestamp("clicked_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
    userAgent: text("user_agent"),
    referer: text("referer"),
    ipAddress: varchar("ip_address", { length: 64 }),
    country: varchar("country", { length: 8 }),
  },
  (table) => ({
    linkIdIdx: index("link_clicks_link_id_idx").on(table.linkId),
    clickedAtIdx: index("link_clicks_clicked_at_idx").on(table.clickedAt),
  }),
);

export type Link = typeof links.$inferSelect;
export type NewLink = typeof links.$inferInsert;
export type LinkClick = typeof linkClicks.$inferSelect;
export type NewLinkClick = typeof linkClicks.$inferInsert;
