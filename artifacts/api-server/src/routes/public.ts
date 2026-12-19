import { Router, type IRouter } from "express";
import { and, asc, desc, eq, ilike, lte, ne, or } from "drizzle-orm";
import {
  db,
  articlesTable,
  editorialSourcesTable,
  relatedProductsTable,
  sitePagesTable,
} from "@workspace/db";
import {
  ListPublicArticlesQueryParams,
  GetPublicArticleBySlugParams,
  GetPublicPkbPubQueryParams,
  GetPublicPageParams,
} from "@workspace/api-zod";
import {
  BATCHES,
  CATEGORIES,
  HOLD_RULES,
  PIPELINE_STAGES,
  PKB_PUB_GUARDRAILS,
  REGIONS,
  formatWibDateLabel,
} from "../lib/constants";
import {
  buildSiteConfigSummary,
  mapPage,
  mapProduct,
  mapPublicArticleDetail,
  mapPublicArticleSummary,
  mapSource,
} from "../lib/mappers";
import { getSampleArticlesEnabled } from "../lib/seed";

const router: IRouter = Router();

function buildPublicVisibilityFilter(sampleEnabled: boolean, now: Date) {
  const conditions = [
    eq(articlesTable.status, "tayang"),
    lte(articlesTable.scheduledAt, now),
  ];
  if (!sampleEnabled) {
    conditions.push(eq(articlesTable.isSample, false));
  }
  return conditions;
}

router.get("/public/home", async (req, res) => {
  try {
    const now = new Date();
    const sampleEnabled = await getSampleArticlesEnabled();
    const allPublished = await db
      .select()
      .from(articlesTable)
      .where(and(...buildPublicVisibilityFilter(sampleEnabled, now)))
      .orderBy(desc(articlesTable.scheduledAt), desc(articlesTable.id));

    const allSamples = await db
      .select({ id: articlesTable.id })
      .from(articlesTable)
      .where(eq(articlesTable.isSample, true));

    const allNonDraft = await db
      .select({
        batchSlot: articlesTable.batchSlot,
        status: articlesTable.status,
      })
      .from(articlesTable);

    const summaries = allPublished.map(mapPublicArticleSummary);
    const featured = summaries.filter((a) => a.isFeatured).slice(0, 6);
    const headline = featured[0] ?? summaries[0] ?? null;
    const latest = summaries.slice(0, 12);

    const batches = BATCHES.map((batch) => {
      const batchPublished = summaries.filter((a) => a.batchSlot === batch.slot);
      const batchScheduled = allNonDraft.filter(
        (a) =>
          a.batchSlot === batch.slot &&
          (a.status === "menunggu_persetujuan" || a.status === "tayang"),
      ).length;

      let statusLabel = "Belum ada terbitan — menunggu jadwal redaksi";
      if (batchPublished.length > 0) {
        const allAreSample = batchPublished.every((a) => a.isSample);
        statusLabel = allAreSample
          ? `${batchPublished.length}/${batch.targetCount} contoh prototipe tayang`
          : `${batchPublished.length}/${batch.targetCount} artikel tayang`;
      }

      return {
        slot: batch.slot,
        label: batch.label,
        timeWib: batch.timeWib,
        targetCount: batch.targetCount,
        publishedCount: batchPublished.length,
        scheduledCount: batchScheduled,
        statusLabel,
        articles: batchPublished.slice(0, 5),
      };
    });

    const categories = CATEGORIES.map((c) => ({
      ...c,
      articleCount: summaries.filter((a) => a.categorySlug === c.slug).length,
    }));

    const regions = REGIONS.map((r) => ({
      ...r,
      articleCount: summaries.filter((a) => a.regionSlug === r.slug).length,
    }));

    res.json({
      headline,
      featured,
      latest,
      batches,
      categories,
      regions,
      siteConfig: buildSiteConfigSummary(
        sampleEnabled,
        allSamples.length,
        req.get("host") ?? undefined,
      ),
      wibDateLabel: formatWibDateLabel(now),
    });
  } catch (err) {
    req.log.error({ err }, "Failed to load public home");
    res.status(500).json({ error: "Gagal memuat data beranda portal." });
  }
});

router.get("/public/articles", async (req, res) => {
  try {
    const parsed = ListPublicArticlesQueryParams.safeParse(req.query);
    if (!parsed.success) {
      res.status(400).json({ error: "Parameter filter tidak valid." });
      return;
    }

    const { category, region, batch, search, pkbPubTrack, featured, page = 1, limit = 20 } =
      parsed.data;

    const now = new Date();
    const sampleEnabled = await getSampleArticlesEnabled();
    const conditions = buildPublicVisibilityFilter(sampleEnabled, now);

    if (category) conditions.push(eq(articlesTable.categorySlug, category));
    if (region) conditions.push(eq(articlesTable.regionSlug, region));
    if (batch) conditions.push(eq(articlesTable.batchSlot, batch));
    if (pkbPubTrack) conditions.push(eq(articlesTable.pkbPubTrack, pkbPubTrack));
    if (featured !== undefined) conditions.push(eq(articlesTable.isFeatured, featured));
    if (search?.trim()) {
      const pattern = `%${search.trim()}%`;
      conditions.push(
        or(
          ilike(articlesTable.title, pattern),
          ilike(articlesTable.summary, pattern),
          ilike(articlesTable.content, pattern),
          ilike(articlesTable.readerProblem, pattern),
        )!,
      );
    }

    const allMatched = await db
      .select()
      .from(articlesTable)
      .where(and(...conditions))
      .orderBy(desc(articlesTable.scheduledAt), desc(articlesTable.id));

    const safePage = Math.max(1, page);
    const safeLimit = Math.min(50, Math.max(1, limit));
    const offset = (safePage - 1) * safeLimit;
    const paged = allMatched.slice(offset, offset + safeLimit);

    res.json({
      items: paged.map(mapPublicArticleSummary),
      total: allMatched.length,
      page: safePage,
      limit: safeLimit,
    });
  } catch (err) {
    req.log.error({ err }, "Failed to list public articles");
    res.status(500).json({ error: "Gagal memuat daftar artikel." });
  }
});

router.get("/public/articles/:slug", async (req, res) => {
  try {
    const parsed = GetPublicArticleBySlugParams.safeParse(req.params);
    if (!parsed.success) {
      res.status(400).json({ error: "Slug artikel tidak valid." });
      return;
    }

    const now = new Date();
    const sampleEnabled = await getSampleArticlesEnabled();
    const conditions = [
      eq(articlesTable.slug, parsed.data.slug),
      ...buildPublicVisibilityFilter(sampleEnabled, now),
    ];

    const rows = await db
      .select()
      .from(articlesTable)
      .where(and(...conditions))
      .limit(1);

    if (rows.length === 0) {
      res.status(404).json({ error: "Artikel tidak ditemukan atau belum tayang ke publik." });
      return;
    }

    const article = rows[0];
    let relatedProduct = null;
    if (article.relatedProductId) {
      const prodRows = await db
        .select()
        .from(relatedProductsTable)
        .where(eq(relatedProductsTable.id, article.relatedProductId))
        .limit(1);
      relatedProduct = prodRows[0] ?? null;
    }

    let sourceTier: string | null = null;
    if (article.sourceId) {
      const srcRows = await db
        .select()
        .from(editorialSourcesTable)
        .where(eq(editorialSourcesTable.id, article.sourceId))
        .limit(1);
      sourceTier = srcRows[0]?.tier ?? null;
    } else if (article.sourceName) {
      sourceTier = "tier_1";
    }

    const relatedRows = await db
      .select()
      .from(articlesTable)
      .where(
        and(
          ne(articlesTable.id, article.id),
          ...buildPublicVisibilityFilter(sampleEnabled, now),
          or(
            eq(articlesTable.categorySlug, article.categorySlug),
            eq(articlesTable.regionSlug, article.regionSlug),
          )!,
        ),
      )
      .orderBy(desc(articlesTable.scheduledAt))
      .limit(4);

    const sampleCountRows = await db
      .select({ id: articlesTable.id })
      .from(articlesTable)
      .where(eq(articlesTable.isSample, true));

    res.json({
      article: mapPublicArticleDetail(
        article,
        relatedProduct,
        sourceTier,
        req.get("host") ?? undefined,
      ),
      relatedArticles: relatedRows.map(mapPublicArticleSummary),
      siteConfig: buildSiteConfigSummary(
        sampleEnabled,
        sampleCountRows.length,
        req.get("host") ?? undefined,
      ),
    });
  } catch (err) {
    req.log.error({ err }, "Failed to load public article detail");
    res.status(500).json({ error: "Gagal memuat detail artikel." });
  }
});

router.get("/public/pkb-pub", async (req, res) => {
  try {
    const parsed = GetPublicPkbPubQueryParams.safeParse(req.query);
    const regionFilter = parsed.success ? parsed.data.region : undefined;

    const now = new Date();
    const sampleEnabled = await getSampleArticlesEnabled();
    const conditions = buildPublicVisibilityFilter(sampleEnabled, now);
    if (regionFilter) {
      conditions.push(eq(articlesTable.regionSlug, regionFilter));
    }

    const published = await db
      .select()
      .from(articlesTable)
      .where(and(...conditions))
      .orderBy(desc(articlesTable.scheduledAt));

    const pkbArticles = published
      .filter((a) => a.pkbPubTrack === "pkb")
      .map(mapPublicArticleSummary);
    const pubArticles = published
      .filter((a) => a.pkbPubTrack === "pub")
      .map(mapPublicArticleSummary);

    const activeProducts = await db
      .select()
      .from(relatedProductsTable)
      .where(eq(relatedProductsTable.isActive, true))
      .orderBy(asc(relatedProductsTable.sortOrder));

    const allPublishedForRegionCounts = await db
      .select({
        regionSlug: articlesTable.regionSlug,
        pkbPubTrack: articlesTable.pkbPubTrack,
      })
      .from(articlesTable)
      .where(and(...buildPublicVisibilityFilter(sampleEnabled, now)));

    const regions = REGIONS.map((r) => ({
      ...r,
      articleCount: allPublishedForRegionCounts.filter(
        (a) => a.regionSlug === r.slug && (a.pkbPubTrack === "pkb" || a.pkbPubTrack === "pub"),
      ).length,
    }));

    res.json({
      pkbArticles,
      pubArticles,
      products: activeProducts.map(mapProduct),
      regions,
      guardrails: PKB_PUB_GUARDRAILS,
    });
  } catch (err) {
    req.log.error({ err }, "Failed to load PKB-PUB hub");
    res.status(500).json({ error: "Gagal memuat halaman PKB-PUB Kontekstual." });
  }
});

router.get("/public/pages/:slug", async (req, res) => {
  try {
    const parsed = GetPublicPageParams.safeParse(req.params);
    if (!parsed.success) {
      res.status(400).json({ error: "Slug halaman tidak valid." });
      return;
    }

    const rows = await db
      .select()
      .from(sitePagesTable)
      .where(eq(sitePagesTable.slug, parsed.data.slug))
      .limit(1);

    if (rows.length === 0) {
      res.status(404).json({ error: "Halaman tidak ditemukan." });
      return;
    }

    res.json(mapPage(rows[0]));
  } catch (err) {
    req.log.error({ err }, "Failed to load public page");
    res.status(500).json({ error: "Gagal memuat halaman." });
  }
});

router.get("/public/pipeline", async (req, res) => {
  try {
    const sources = await db
      .select()
      .from(editorialSourcesTable)
      .where(eq(editorialSourcesTable.isActive, true))
      .orderBy(asc(editorialSourcesTable.tier), asc(editorialSourcesTable.name));

    res.json({
      stages: PIPELINE_STAGES,
      holdRules: HOLD_RULES,
      sources: sources.map(mapSource),
    });
  } catch (err) {
    req.log.error({ err }, "Failed to load pipeline overview");
    res.status(500).json({ error: "Gagal memuat dokumentasi pipeline." });
  }
});

export default router;
