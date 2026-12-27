import {
  pgTable,
  serial,
  text,
  integer,
  boolean,
  timestamp,
  jsonb,
} from "drizzle-orm/pg-core";

export const relatedProductsTable = pgTable("related_products", {
  id: serial("id").primaryKey(),
  slug: text("slug").notNull().unique(),
  name: text("name").notNull(),
  shortDescription: text("short_description").notNull(),
  targetUrl: text("target_url").notNull(),
  categoryTag: text("category_tag").notNull().default("umum"),
  isActive: boolean("is_active").notNull().default(true),
  sortOrder: integer("sort_order").notNull().default(0),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
});

export const editorialSourcesTable = pgTable("editorial_sources", {
  id: serial("id").primaryKey(),
  name: text("name").notNull(),
  url: text("url"),
  tier: text("tier").notNull().default("tier_1"),
  sourceType: text("source_type").notNull(),
  regionScope: text("region_scope").notNull(),
  verificationNotes: text("verification_notes").notNull().default(""),
  isActive: boolean("is_active").notNull().default(true),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
});

export const articlesTable = pgTable("articles", {
  id: serial("id").primaryKey(),
  slug: text("slug").notNull().unique(),
  title: text("title").notNull(),
  summary: text("summary").notNull().default(""),
  content: text("content").notNull().default(""),
  categorySlug: text("category_slug").notNull(),
  regionSlug: text("region_slug").notNull(),
  batchSlot: text("batch_slot").notNull().default("pagi"),
  scheduledAt: timestamp("scheduled_at", { withTimezone: true }).notNull().defaultNow(),
  publishedAt: timestamp("published_at", { withTimezone: true }),
  authorName: text("author_name").notNull().default("Redaksi KabarKonstruksi"),
  coverImageUrl: text("cover_image_url"),
  coverImageCredit: text("cover_image_credit"),
  coverImageLicense: text("cover_image_license"),
  readerProblem: text("reader_problem").notNull().default(""),
  verifiedFacts: text("verified_facts").notNull().default(""),
  sourceName: text("source_name"),
  sourceUrl: text("source_url"),
  sourceDate: text("source_date"),
  holdRisk: text("hold_risk"),
  wordCount: integer("word_count"),
  sourceId: integer("source_id").references(() => editorialSourcesTable.id, {
    onDelete: "set null",
  }),
  verificationStatus: text("verification_status").notNull().default("perlu_verifikasi"),
  practicalImpact: text("practical_impact").notNull().default(""),
  nextSteps: text("next_steps").notNull().default(""),
  relatedProductId: integer("related_product_id").references(() => relatedProductsTable.id, {
    onDelete: "set null",
  }),
  ctaText: text("cta_text"),
  ctaUrl: text("cta_url"),
  socialCaptionFb: text("social_caption_fb"),
  socialCaptionIg: text("social_caption_ig"),
  socialHashtags: text("social_hashtags"),
  socialSuggestedTime: text("social_suggested_time"),
  pkbPubTrack: text("pkb_pub_track").notNull().default("none"),
  pkbPubNote: text("pkb_pub_note"),
  status: text("status").notNull().default("draft"),
  holdReasons: jsonb("hold_reasons").$type<string[]>().notNull().default([]),
  isFeatured: boolean("is_featured").notNull().default(false),
  isSample: boolean("is_sample").notNull().default(false),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
});

export const editorialDecisionsTable = pgTable("editorial_decisions", {
  id: serial("id").primaryKey(),
  articleId: integer("article_id")
    .notNull()
    .references(() => articlesTable.id, { onDelete: "cascade" }),
  previousStatus: text("previous_status").notNull(),
  newStatus: text("new_status").notNull(),
  notes: text("notes").notNull().default(""),
  decidedBy: text("decided_by").notNull(),
  decidedRole: text("decided_role").notNull(),
  decidedAt: timestamp("decided_at", { withTimezone: true }).notNull().defaultNow(),
});

export const sitePagesTable = pgTable("site_pages", {
  slug: text("slug").primaryKey(),
  title: text("title").notNull(),
  subtitle: text("subtitle").notNull().default(""),
  content: text("content").notNull(),
  updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
});

export const portalSettingsTable = pgTable("portal_settings", {
  key: text("key").primaryKey(),
  value: text("value").notNull(),
  updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
});

export type RelatedProductRow = typeof relatedProductsTable.$inferSelect;
export type EditorialSourceRow = typeof editorialSourcesTable.$inferSelect;
export type ArticleRow = typeof articlesTable.$inferSelect;
export type EditorialDecisionRow = typeof editorialDecisionsTable.$inferSelect;
export type SitePageRow = typeof sitePagesTable.$inferSelect;
