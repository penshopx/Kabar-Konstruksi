import { Router, type IRouter } from "express";
import { and, asc, desc, eq, ilike, inArray, or } from "drizzle-orm";
import {
  db,
  articlesTable,
  editorialDecisionsTable,
  editorialSourcesTable,
  relatedProductsTable,
  sitePagesTable,
} from "@workspace/db";
import {
  CreateAdminArticleBody,
  CreateAdminProductBody,
  CreateAdminSourceBody,
  DeleteAdminArticleParams,
  DeleteAdminProductParams,
  DeleteAdminSourceParams,
  GetAdminArticleParams,
  ImportAdminArticlesBody,
  ListAdminArticlesQueryParams,
  ManageSampleArticlesBody,
  SubmitBatchDecisionBody,
  SubmitEditorialDecisionBody,
  SubmitEditorialDecisionParams,
  UpdateAdminArticleBody,
  UpdateAdminArticleParams,
  UpdateAdminPageBody,
  UpdateAdminPageParams,
  UpdateAdminProductBody,
  UpdateAdminProductParams,
  UpdateAdminSourceBody,
  UpdateAdminSourceParams,
} from "@workspace/api-zod";
import { requireAuth } from "../lib/auth";
import {
  BATCHES,
  CATEGORIES,
  REGIONS,
  STATUS_LABELS,
  getNextBatchInfo,
} from "../lib/constants";
import {
  buildSiteConfigSummary,
  mapAdminArticle,
  mapDecision,
  mapPage,
  mapProduct,
  mapSource,
} from "../lib/mappers";
import {
  getSampleArticlesEnabled,
  seedSampleArticlesIdempotent,
  setSampleArticlesEnabled,
} from "../lib/seed";
import {
  detectAutoHoldReasons,
  parseCsvRows,
  sanitizeHtml,
  slugify,
  validatePublishReadiness,
} from "../lib/validation";

const router: IRouter = Router();

// All /admin routes require authenticated Admin or Editor session
router.use("/admin", requireAuth);

// ================= DASHBOARD =================
router.get("/admin/dashboard", async (req, res) => {
  try {
    const allArticles = await db
      .select()
      .from(articlesTable)
      .orderBy(desc(articlesTable.updatedAt), desc(articlesTable.id));

    const recentDecisionRows = await db
      .select()
      .from(editorialDecisionsTable)
      .orderBy(desc(editorialDecisionsTable.decidedAt))
      .limit(15);

    const titleById = new Map(allArticles.map((a) => [a.id, a.title]));

    const statusOrder = [
      "draft",
      "menunggu_persetujuan",
      "tayang",
      "pending",
      "revisi",
      "tolak",
      "hold",
    ];
    const statusCounts = statusOrder.map((status) => ({
      status,
      label: STATUS_LABELS[status] ?? status,
      count: allArticles.filter((a) => a.status === status).length,
    }));

    const batchStats = BATCHES.map((batch) => {
      const inBatch = allArticles.filter((a) => a.batchSlot === batch.slot);
      return {
        slot: batch.slot,
        label: batch.label,
        timeWib: batch.timeWib,
        targetCount: batch.targetCount,
        totalCount: inBatch.length,
        tayangCount: inBatch.filter((a) => a.status === "tayang").length,
        pendingApprovalCount: inBatch.filter((a) => a.status === "menunggu_persetujuan").length,
        holdCount: inBatch.filter((a) => a.status === "hold").length,
      };
    });

    const holdArticles = allArticles
      .filter((a) => a.status === "hold")
      .slice(0, 10)
      .map(mapAdminArticle);

    const pendingArticles = allArticles
      .filter((a) => a.status === "menunggu_persetujuan")
      .slice(0, 10)
      .map(mapAdminArticle);

    const nextBatch = getNextBatchInfo();

    res.json({
      statusCounts,
      batchStats,
      pendingApprovalCount: allArticles.filter((a) => a.status === "menunggu_persetujuan").length,
      holdCount: allArticles.filter((a) => a.status === "hold").length,
      totalArticles: allArticles.length,
      sampleCount: allArticles.filter((a) => a.isSample).length,
      nextBatchLabel: nextBatch.label,
      nextBatchTimeWib: nextBatch.timeWib,
      holdArticles,
      pendingArticles,
      recentDecisions: recentDecisionRows.map((d) =>
        mapDecision(d, titleById.get(d.articleId) ?? null),
      ),
    });
  } catch (err) {
    req.log.error({ err }, "Failed to load admin dashboard");
    res.status(500).json({ error: "Gagal memuat dashboard redaksi." });
  }
});

// ================= ARTICLES CRUD =================
router.get("/admin/articles", async (req, res) => {
  try {
    const parsed = ListAdminArticlesQueryParams.safeParse(req.query);
    if (!parsed.success) {
      res.status(400).json({ error: "Parameter filter tidak valid." });
      return;
    }

    const { status, batch, category, region, search, includeSamples = true } = parsed.data;
    const conditions = [];

    if (status) conditions.push(eq(articlesTable.status, status));
    if (batch) conditions.push(eq(articlesTable.batchSlot, batch));
    if (category) conditions.push(eq(articlesTable.categorySlug, category));
    if (region) conditions.push(eq(articlesTable.regionSlug, region));
    if (includeSamples === false) conditions.push(eq(articlesTable.isSample, false));
    if (search?.trim()) {
      const pattern = `%${search.trim()}%`;
      conditions.push(
        or(
          ilike(articlesTable.title, pattern),
          ilike(articlesTable.summary, pattern),
          ilike(articlesTable.slug, pattern),
        )!,
      );
    }

    const rows =
      conditions.length > 0
        ? await db
            .select()
            .from(articlesTable)
            .where(and(...conditions))
            .orderBy(desc(articlesTable.updatedAt), desc(articlesTable.id))
        : await db
            .select()
            .from(articlesTable)
            .orderBy(desc(articlesTable.updatedAt), desc(articlesTable.id));

    res.json(rows.map(mapAdminArticle));
  } catch (err) {
    req.log.error({ err }, "Failed to list admin articles");
    res.status(500).json({ error: "Gagal memuat daftar artikel redaksi." });
  }
});

router.post("/admin/articles", async (req, res) => {
  try {
    const parsed = CreateAdminArticleBody.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({
        error: "Data artikel tidak valid. Pastikan judul, kategori, wilayah, dan batch diisi.",
      });
      return;
    }

    const input = parsed.data;
    const existing = await db
      .select({ title: articlesTable.title, slug: articlesTable.slug })
      .from(articlesTable);

    let baseSlug = slugify(input.slug?.trim() || input.title);
    if (!baseSlug) baseSlug = `artikel-${Date.now()}`;
    let finalSlug = baseSlug;
    const existingSlugs = new Set(existing.map((e) => e.slug));
    let counter = 2;
    while (existingSlugs.has(finalSlug)) {
      finalSlug = `${baseSlug}-${counter++}`;
    }

    const sanitizedContent = sanitizeHtml(input.content);
    const autoHoldReasons = detectAutoHoldReasons(
      {
        title: input.title,
        summary: input.summary,
        content: sanitizedContent,
        sourceName: input.sourceName,
        coverImageCredit: input.coverImageCredit,
        coverImageLicense: input.coverImageLicense,
      },
      existing.map((e) => e.title),
    );

    const combinedHoldReasons = Array.from(
      new Set([...(input.holdReasons ?? []), ...autoHoldReasons]),
    );

    let initialStatus = input.status ?? "draft";
    if (combinedHoldReasons.length > 0 && initialStatus === "menunggu_persetujuan") {
      initialStatus = "hold";
    }

    const scheduledAt = input.scheduledAt ? new Date(input.scheduledAt) : new Date();
    const safeScheduledAt = Number.isNaN(scheduledAt.getTime()) ? new Date() : scheduledAt;

    const [created] = await db
      .insert(articlesTable)
      .values({
        slug: finalSlug,
        title: input.title.trim(),
        summary: input.summary.trim(),
        content: sanitizedContent,
        categorySlug: input.categorySlug,
        regionSlug: input.regionSlug,
        batchSlot: input.batchSlot,
        scheduledAt: safeScheduledAt,
        publishedAt: null,
        authorName: input.authorName?.trim() || req.editorialUser?.displayName || "Redaksi KabarKonstruksi",
        coverImageUrl: input.coverImageUrl ?? null,
        coverImageCredit: input.coverImageCredit?.trim() || null,
        coverImageLicense: input.coverImageLicense?.trim() || null,
        readerProblem: input.readerProblem?.trim() || "",
        verifiedFacts: input.verifiedFacts?.trim() || "",
        sourceName: input.sourceName?.trim() || null,
        sourceUrl: input.sourceUrl?.trim() || null,
        sourceId: input.sourceId ?? null,
        verificationStatus: input.verificationStatus || (input.sourceName ? "perlu_verifikasi" : "sinyal_awal"),
        practicalImpact: input.practicalImpact?.trim() || "",
        nextSteps: input.nextSteps?.trim() || "",
        relatedProductId: input.relatedProductId ?? null,
        ctaText: input.ctaText?.trim() || null,
        ctaUrl: input.ctaUrl?.trim() || null,
        socialCaptionFb: input.socialCaptionFb?.trim() || null,
        socialCaptionIg: input.socialCaptionIg?.trim() || null,
        socialHashtags: input.socialHashtags?.trim() || null,
        socialSuggestedTime: input.socialSuggestedTime?.trim() || null,
        pkbPubTrack: input.pkbPubTrack ?? "none",
        pkbPubNote: input.pkbPubNote?.trim() || null,
        status: initialStatus,
        holdReasons: combinedHoldReasons,
        isFeatured: Boolean(input.isFeatured),
        isSample: Boolean(input.isSample),
      })
      .returning();

    res.status(201).json(mapAdminArticle(created));
  } catch (err) {
    req.log.error({ err }, "Failed to create article");
    res.status(500).json({ error: "Gagal menyimpan artikel baru." });
  }
});

// ================= EXPORT / IMPORT / BATCH (MUST COME BEFORE :id) =================
router.get("/admin/articles/export", async (req, res) => {
  try {
    const rows = await db
      .select()
      .from(articlesTable)
      .orderBy(desc(articlesTable.updatedAt), desc(articlesTable.id));
    res.json(rows.map(mapAdminArticle));
  } catch (err) {
    req.log.error({ err }, "Failed to export articles");
    res.status(500).json({ error: "Gagal mengekspor artikel." });
  }
});

router.post("/admin/articles/import", async (req, res) => {
  try {
    const parsed = ImportAdminArticlesBody.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: "Format atau isi impor tidak valid." });
      return;
    }

    const { format, payload } = parsed.data;
    let rawItems: Record<string, unknown>[] = [];

    if (format === "json") {
      try {
        const json = JSON.parse(payload);
        rawItems = Array.isArray(json) ? json : [json];
      } catch {
        res.status(400).json({ error: "JSON tidak valid. Pastikan format array objek JSON benar." });
        return;
      }
    } else {
      rawItems = parseCsvRows(payload);
      if (rawItems.length === 0) {
        res.status(400).json({ error: "CSV kosong atau header tidak terbaca." });
        return;
      }
    }

    const existing = await db
      .select({ title: articlesTable.title, slug: articlesTable.slug })
      .from(articlesTable);
    const existingSlugs = new Set(existing.map((e) => e.slug));
    const existingTitles = existing.map((e) => e.title);

    let importedCount = 0;
    let pendingCount = 0;
    let holdCount = 0;
    const errors: string[] = [];

    const validCategorySlugs = new Set(CATEGORIES.map((c) => c.slug));
    const validRegionSlugs = new Set(REGIONS.map((r) => r.slug));
    const validBatches = new Set(["pagi", "siang", "sore", "malam"]);

    for (let i = 0; i < rawItems.length; i++) {
      const item = rawItems[i];
      const title = String(item.title ?? item.judul ?? "").trim();
      if (!title) {
        errors.push(`Baris ${i + 1}: judul kosong, dilewati.`);
        continue;
      }

      const summary = String(item.summary ?? item.ringkasan ?? "").trim();
      const content = sanitizeHtml(String(item.content ?? item.isi ?? "").trim());
      const rawCategory = String(item.categorySlug ?? item.kategori ?? "nasional").trim();
      const rawRegion = String(item.regionSlug ?? item.wilayah ?? "jadobetabek").trim();
      const rawBatch = String(item.batchSlot ?? item.batch ?? "pagi").trim().toLowerCase();

      const categorySlug = validCategorySlugs.has(rawCategory) ? rawCategory : "nasional";
      const regionSlug = validRegionSlugs.has(rawRegion) ? rawRegion : "jadobetabek";
      const batchSlot = validBatches.has(rawBatch) ? rawBatch : "pagi";

      const sourceName = String(item.sourceName ?? item.sumber ?? "").trim() || null;
      const sourceUrl = String(item.sourceUrl ?? item.tautan_sumber ?? "").trim() || null;
      const coverImageCredit = String(item.coverImageCredit ?? item.kredit_gambar ?? "").trim() || null;
      const coverImageLicense = String(item.coverImageLicense ?? item.lisensi_gambar ?? "").trim() || null;

      const autoHoldReasons = detectAutoHoldReasons(
        {
          title,
          summary,
          content,
          sourceName,
          coverImageCredit,
          coverImageLicense,
        },
        existingTitles,
      );

      if (!content || content.length < 40) {
        autoHoldReasons.push("Isi artikel terlalu singkat (minimal 40 karakter).");
      }

      // Import NEVER auto-publishes: enters menunggu_persetujuan or hold
      const status = autoHoldReasons.length > 0 ? "hold" : "menunggu_persetujuan";

      let baseSlug = slugify(String(item.slug ?? title));
      if (!baseSlug) baseSlug = `impor-${Date.now()}-${i}`;
      let finalSlug = baseSlug;
      let counter = 2;
      while (existingSlugs.has(finalSlug)) {
        finalSlug = `${baseSlug}-${counter++}`;
      }
      existingSlugs.add(finalSlug);
      existingTitles.push(title);

      const scheduledRaw = item.scheduledAt ?? item.jadwal_terbit;
      const parsedDate = scheduledRaw ? new Date(String(scheduledRaw)) : new Date();
      const safeScheduledAt = Number.isNaN(parsedDate.getTime()) ? new Date() : parsedDate;

      const rawTrack = String(item.pkbPubTrack ?? "none").toLowerCase();
      const pkbPubTrack = rawTrack === "pkb" || rawTrack === "pub" ? rawTrack : "none";

      await db.insert(articlesTable).values({
        slug: finalSlug,
        title,
        summary: summary || title,
        content: content || `<p>${title}</p>`,
        categorySlug,
        regionSlug,
        batchSlot,
        scheduledAt: safeScheduledAt,
        publishedAt: null,
        authorName: String(item.authorName ?? item.penulis ?? "Impor Redaksi").trim(),
        coverImageUrl: item.coverImageUrl ? String(item.coverImageUrl).trim() : null,
        coverImageCredit,
        coverImageLicense,
        readerProblem: String(item.readerProblem ?? item.masalah_pembaca ?? "").trim(),
        verifiedFacts: String(item.verifiedFacts ?? item.fakta_terverifikasi ?? "").trim(),
        sourceName,
        sourceUrl,
        verificationStatus: sourceName ? "perlu_verifikasi" : "sinyal_awal",
        practicalImpact: String(item.practicalImpact ?? item.dampak_praktis ?? "").trim(),
        nextSteps: String(item.nextSteps ?? item.langkah_berikutnya ?? "").trim(),
        ctaText: item.ctaText ? String(item.ctaText).trim() : null,
        ctaUrl: item.ctaUrl ? String(item.ctaUrl).trim() : null,
        socialCaptionFb: item.socialCaptionFb ? String(item.socialCaptionFb).trim() : null,
        socialCaptionIg: item.socialCaptionIg ? String(item.socialCaptionIg).trim() : null,
        socialHashtags: item.socialHashtags ? String(item.socialHashtags).trim() : null,
        socialSuggestedTime: item.socialSuggestedTime ? String(item.socialSuggestedTime).trim() : null,
        pkbPubTrack,
        pkbPubNote: item.pkbPubNote ? String(item.pkbPubNote).trim() : null,
        status,
        holdReasons: autoHoldReasons,
        isFeatured: Boolean(item.isFeatured),
        isSample: Boolean(item.isSample),
      });

      importedCount++;
      if (status === "hold") holdCount++;
      else pendingCount++;
    }

    res.json({
      importedCount,
      pendingCount,
      holdCount,
      errors,
    });
  } catch (err) {
    req.log.error({ err }, "Failed to import articles");
    res.status(500).json({ error: "Gagal mengimpor artikel." });
  }
});

router.post("/admin/articles/batch-decision", async (req, res) => {
  try {
    const parsed = SubmitBatchDecisionBody.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: "Pilihan artikel atau keputusan batch tidak valid." });
      return;
    }

    const { articleIds, decision, notes = "" } = parsed.data;
    const rows = await db
      .select()
      .from(articlesTable)
      .where(inArray(articlesTable.id, articleIds));

    const updatedIds: number[] = [];
    const skipped: { id: number; title: string; reason: string }[] = [];
    const user = req.editorialUser!;

    for (const article of rows) {
      // Hold articles can NEVER be bypassed via batch approval
      if (article.status === "hold" && decision === "tayang") {
        skipped.push({
          id: article.id,
          title: article.title,
          reason:
            "Artikel berstatus Hold tidak dapat ditayangkan melalui persetujuan batch. Wajib ditinjau manusia secara individual.",
        });
        continue;
      }

      if (decision === "tayang") {
        const readiness = validatePublishReadiness(article);
        if (!readiness.ready) {
          skipped.push({
            id: article.id,
            title: article.title,
            reason: readiness.holdBlocking
              ? "Masih memiliki catatan Hold aktif."
              : `Field wajib belum lengkap: ${readiness.missingFields.join(", ")}.`,
          });
          continue;
        }
      }

      const previousStatus = article.status;
      await db
        .update(articlesTable)
        .set({
          status: decision,
          publishedAt: decision === "tayang" ? article.publishedAt ?? new Date() : article.publishedAt,
          updatedAt: new Date(),
        })
        .where(eq(articlesTable.id, article.id));

      await db.insert(editorialDecisionsTable).values({
        articleId: article.id,
        previousStatus,
        newStatus: decision,
        notes: notes || `Keputusan batch (${STATUS_LABELS[decision] ?? decision})`,
        decidedBy: user.displayName,
        decidedRole: user.role,
      });

      updatedIds.push(article.id);
    }

    res.json({ updatedIds, skipped });
  } catch (err) {
    req.log.error({ err }, "Failed to apply batch decision");
    res.status(500).json({ error: "Gagal memproses keputusan batch." });
  }
});

// ================= SINGLE ARTICLE DETAIL / UPDATE / DELETE / DECISION =================
router.get("/admin/articles/:id", async (req, res) => {
  try {
    const parsed = GetAdminArticleParams.safeParse(req.params);
    if (!parsed.success) {
      res.status(400).json({ error: "ID artikel tidak valid." });
      return;
    }

    const rows = await db
      .select()
      .from(articlesTable)
      .where(eq(articlesTable.id, parsed.data.id))
      .limit(1);

    if (rows.length === 0) {
      res.status(404).json({ error: "Artikel tidak ditemukan." });
      return;
    }

    const article = rows[0];
    const decisions = await db
      .select()
      .from(editorialDecisionsTable)
      .where(eq(editorialDecisionsTable.articleId, article.id))
      .orderBy(desc(editorialDecisionsTable.decidedAt));

    res.json({
      article: mapAdminArticle(article),
      decisions: decisions.map((d) => mapDecision(d, article.title)),
      publishReadiness: validatePublishReadiness(article),
    });
  } catch (err) {
    req.log.error({ err }, "Failed to load admin article detail");
    res.status(500).json({ error: "Gagal memuat detail artikel redaksi." });
  }
});

router.patch("/admin/articles/:id", async (req, res) => {
  try {
    const paramParsed = UpdateAdminArticleParams.safeParse(req.params);
    const bodyParsed = UpdateAdminArticleBody.safeParse(req.body);
    if (!paramParsed.success || !bodyParsed.success) {
      res.status(400).json({ error: "Data pembaruan artikel tidak valid." });
      return;
    }

    const existingRows = await db
      .select()
      .from(articlesTable)
      .where(eq(articlesTable.id, paramParsed.data.id))
      .limit(1);

    if (existingRows.length === 0) {
      res.status(404).json({ error: "Artikel tidak ditemukan." });
      return;
    }

    const current = existingRows[0];
    const patch = bodyParsed.data;
    const updates: Record<string, unknown> = { updatedAt: new Date() };

    if (patch.title !== undefined) updates.title = patch.title.trim();
    if (patch.slug !== undefined && patch.slug.trim()) updates.slug = slugify(patch.slug);
    if (patch.summary !== undefined) updates.summary = patch.summary.trim();
    if (patch.content !== undefined) updates.content = sanitizeHtml(patch.content);
    if (patch.categorySlug !== undefined) updates.categorySlug = patch.categorySlug;
    if (patch.regionSlug !== undefined) updates.regionSlug = patch.regionSlug;
    if (patch.batchSlot !== undefined) updates.batchSlot = patch.batchSlot;
    if (patch.scheduledAt !== undefined) {
      const d = new Date(patch.scheduledAt);
      if (!Number.isNaN(d.getTime())) updates.scheduledAt = d;
    }
    if (patch.authorName !== undefined) updates.authorName = patch.authorName.trim();
    if (patch.coverImageUrl !== undefined) updates.coverImageUrl = patch.coverImageUrl;
    if (patch.coverImageCredit !== undefined) updates.coverImageCredit = patch.coverImageCredit?.trim() || null;
    if (patch.coverImageLicense !== undefined) updates.coverImageLicense = patch.coverImageLicense?.trim() || null;
    if (patch.readerProblem !== undefined) updates.readerProblem = patch.readerProblem.trim();
    if (patch.verifiedFacts !== undefined) updates.verifiedFacts = patch.verifiedFacts.trim();
    if (patch.sourceName !== undefined) updates.sourceName = patch.sourceName?.trim() || null;
    if (patch.sourceUrl !== undefined) updates.sourceUrl = patch.sourceUrl?.trim() || null;
    if (patch.sourceId !== undefined) updates.sourceId = patch.sourceId;
    if (patch.verificationStatus !== undefined) updates.verificationStatus = patch.verificationStatus;
    if (patch.practicalImpact !== undefined) updates.practicalImpact = patch.practicalImpact.trim();
    if (patch.nextSteps !== undefined) updates.nextSteps = patch.nextSteps.trim();
    if (patch.relatedProductId !== undefined) updates.relatedProductId = patch.relatedProductId;
    if (patch.ctaText !== undefined) updates.ctaText = patch.ctaText?.trim() || null;
    if (patch.ctaUrl !== undefined) updates.ctaUrl = patch.ctaUrl?.trim() || null;
    if (patch.socialCaptionFb !== undefined) updates.socialCaptionFb = patch.socialCaptionFb?.trim() || null;
    if (patch.socialCaptionIg !== undefined) updates.socialCaptionIg = patch.socialCaptionIg?.trim() || null;
    if (patch.socialHashtags !== undefined) updates.socialHashtags = patch.socialHashtags?.trim() || null;
    if (patch.socialSuggestedTime !== undefined) updates.socialSuggestedTime = patch.socialSuggestedTime?.trim() || null;
    if (patch.pkbPubTrack !== undefined) updates.pkbPubTrack = patch.pkbPubTrack;
    if (patch.pkbPubNote !== undefined) updates.pkbPubNote = patch.pkbPubNote?.trim() || null;
    if (patch.holdReasons !== undefined) updates.holdReasons = patch.holdReasons;
    if (patch.isFeatured !== undefined) updates.isFeatured = patch.isFeatured;
    if (patch.isSample !== undefined) updates.isSample = patch.isSample;

    // If article is already published and someone removes required source or image credit/license, block!
    const mergedForCheck = {
      title: (updates.title as string | undefined) ?? current.title,
      content: (updates.content as string | undefined) ?? current.content,
      categorySlug: (updates.categorySlug as string | undefined) ?? current.categorySlug,
      regionSlug: (updates.regionSlug as string | undefined) ?? current.regionSlug,
      sourceName:
        updates.sourceName !== undefined ? (updates.sourceName as string | null) : current.sourceName,
      coverImageCredit:
        updates.coverImageCredit !== undefined
          ? (updates.coverImageCredit as string | null)
          : current.coverImageCredit,
      coverImageLicense:
        updates.coverImageLicense !== undefined
          ? (updates.coverImageLicense as string | null)
          : current.coverImageLicense,
      status: current.status,
      holdReasons: (updates.holdReasons as string[] | undefined) ?? current.holdReasons,
    };

    if (current.status === "tayang") {
      const readiness = validatePublishReadiness({ ...mergedForCheck, holdReasons: [] });
      if (readiness.missingFields.length > 0) {
        res.status(400).json({
          error: "Artikel yang sedang Tayang tidak boleh kehilangan field wajib.",
          missingFields: readiness.missingFields,
        });
        return;
      }
    }

    const [updated] = await db
      .update(articlesTable)
      .set(updates)
      .where(eq(articlesTable.id, current.id))
      .returning();

    res.json(mapAdminArticle(updated));
  } catch (err) {
    req.log.error({ err }, "Failed to update article");
    res.status(500).json({ error: "Gagal memperbarui artikel." });
  }
});

router.delete("/admin/articles/:id", async (req, res) => {
  try {
    const parsed = DeleteAdminArticleParams.safeParse(req.params);
    if (!parsed.success) {
      res.status(400).json({ error: "ID artikel tidak valid." });
      return;
    }

    await db.delete(articlesTable).where(eq(articlesTable.id, parsed.data.id));
    res.json({ success: true, message: "Artikel berhasil dihapus." });
  } catch (err) {
    req.log.error({ err }, "Failed to delete article");
    res.status(500).json({ error: "Gagal menghapus artikel." });
  }
});

router.post("/admin/articles/:id/decision", async (req, res) => {
  try {
    const paramParsed = SubmitEditorialDecisionParams.safeParse(req.params);
    const bodyParsed = SubmitEditorialDecisionBody.safeParse(req.body);
    if (!paramParsed.success || !bodyParsed.success) {
      res.status(400).json({ error: "Keputusan redaksi tidak valid." });
      return;
    }

    const rows = await db
      .select()
      .from(articlesTable)
      .where(eq(articlesTable.id, paramParsed.data.id))
      .limit(1);

    if (rows.length === 0) {
      res.status(404).json({ error: "Artikel tidak ditemukan." });
      return;
    }

    const article = rows[0];
    const { decision, notes = "", holdReasons, humanReviewed = false } = bodyParsed.data;
    const user = req.editorialUser!;

    // Pre-publish validation when setting status to "tayang"
    if (decision === "tayang") {
      if (article.status === "hold" && !humanReviewed) {
        res.status(400).json({
          error:
            "Artikel berstatus Hold wajib dibaca langsung oleh manusia. Centang konfirmasi tinjauan manusia sebelum menayangkan.",
          holdReasons: article.holdReasons,
        });
        return;
      }

      const readiness = validatePublishReadiness({
        ...article,
        status: "menunggu_persetujuan",
        holdReasons: [],
      });

      if (readiness.missingFields.length > 0) {
        res.status(400).json({
          error: `Artikel tidak dapat ditayangkan. Lengkapi field wajib terlebih dahulu: ${readiness.missingFields.join(", ")}.`,
          missingFields: readiness.missingFields,
        });
        return;
      }
    }

    const nextHoldReasons =
      decision === "hold"
        ? holdReasons && holdReasons.length > 0
          ? holdReasons
          : article.holdReasons.length > 0
            ? article.holdReasons
            : ["Ditahan manual oleh Editor untuk verifikasi lanjutan."]
        : decision === "tayang"
          ? []
          : article.holdReasons;

    const [updated] = await db
      .update(articlesTable)
      .set({
        status: decision,
        holdReasons: nextHoldReasons,
        publishedAt: decision === "tayang" ? article.publishedAt ?? new Date() : article.publishedAt,
        updatedAt: new Date(),
      })
      .where(eq(articlesTable.id, article.id))
      .returning();

    await db.insert(editorialDecisionsTable).values({
      articleId: article.id,
      previousStatus: article.status,
      newStatus: decision,
      notes:
        notes.trim() ||
        (decision === "tayang" && article.status === "hold"
          ? "Hold dibuka setelah tinjauan manusia dan artikel disetujui Tayang."
          : `Status diubah menjadi ${STATUS_LABELS[decision] ?? decision}`),
      decidedBy: user.displayName,
      decidedRole: user.role,
    });

    const decisions = await db
      .select()
      .from(editorialDecisionsTable)
      .where(eq(editorialDecisionsTable.articleId, article.id))
      .orderBy(desc(editorialDecisionsTable.decidedAt));

    res.json({
      article: mapAdminArticle(updated),
      decisions: decisions.map((d) => mapDecision(d, updated.title)),
      publishReadiness: validatePublishReadiness(updated),
    });
  } catch (err) {
    req.log.error({ err }, "Failed to record editorial decision");
    res.status(500).json({ error: "Gagal menyimpan keputusan redaksi." });
  }
});

// ================= SAMPLE DATA MANAGEMENT =================
router.post("/admin/samples/seed", async (req, res) => {
  try {
    const result = await seedSampleArticlesIdempotent();
    res.json({
      success: true,
      message: `Seed idempoten selesai: ${result.inserted} artikel contoh ditambahkan, ${result.skipped} sudah ada (keputusan redaksi tetap aman).`,
      affectedCount: result.inserted,
    });
  } catch (err) {
    req.log.error({ err }, "Failed to seed sample articles");
    res.status(500).json({ error: "Gagal menjalankan seed artikel contoh." });
  }
});

router.post("/admin/samples/manage", async (req, res) => {
  try {
    const parsed = ManageSampleArticlesBody.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: "Aksi pengelolaan data contoh tidak valid." });
      return;
    }

    const { action } = parsed.data;
    if (action === "hide") {
      await setSampleArticlesEnabled(false);
      const samples = await db
        .select({ id: articlesTable.id })
        .from(articlesTable)
        .where(eq(articlesTable.isSample, true));
      res.json({
        success: true,
        message: "Seluruh artikel CONTOH/PROTOTIPE disembunyikan dari situs publik.",
        affectedCount: samples.length,
      });
      return;
    }

    if (action === "show") {
      await setSampleArticlesEnabled(true);
      const samples = await db
        .select({ id: articlesTable.id })
        .from(articlesTable)
        .where(eq(articlesTable.isSample, true));
      res.json({
        success: true,
        message: "Artikel CONTOH/PROTOTIPE ditampilkan kembali di situs publik.",
        affectedCount: samples.length,
      });
      return;
    }

    const deleted = await db
      .delete(articlesTable)
      .where(eq(articlesTable.isSample, true))
      .returning({ id: articlesTable.id });

    await setSampleArticlesEnabled(false);

    res.json({
      success: true,
      message: `${deleted.length} artikel CONTOH/PROTOTIPE dihapus permanen. Portal siap untuk konten produksi.`,
      affectedCount: deleted.length,
    });
  } catch (err) {
    req.log.error({ err }, "Failed to manage sample articles");
    res.status(500).json({ error: "Gagal mengelola data contoh." });
  }
});

// ================= RELATED PRODUCTS / CTA =================
router.get("/admin/products", async (req, res) => {
  try {
    const rows = await db
      .select()
      .from(relatedProductsTable)
      .orderBy(asc(relatedProductsTable.sortOrder), asc(relatedProductsTable.id));
    res.json(rows.map(mapProduct));
  } catch (err) {
    req.log.error({ err }, "Failed to list products");
    res.status(500).json({ error: "Gagal memuat daftar produk terkait." });
  }
});

router.post("/admin/products", async (req, res) => {
  try {
    const parsed = CreateAdminProductBody.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: "Data produk terkait tidak valid." });
      return;
    }

    const [created] = await db
      .insert(relatedProductsTable)
      .values({
        slug: slugify(parsed.data.slug),
        name: parsed.data.name.trim(),
        shortDescription: parsed.data.shortDescription.trim(),
        targetUrl: parsed.data.targetUrl.trim(),
        categoryTag: parsed.data.categoryTag ?? "umum",
        isActive: parsed.data.isActive ?? true,
        sortOrder: parsed.data.sortOrder ?? 10,
      })
      .returning();

    res.status(201).json(mapProduct(created));
  } catch (err) {
    req.log.error({ err }, "Failed to create product");
    res.status(500).json({ error: "Gagal menambah produk terkait." });
  }
});

router.patch("/admin/products/:id", async (req, res) => {
  try {
    const paramParsed = UpdateAdminProductParams.safeParse(req.params);
    const bodyParsed = UpdateAdminProductBody.safeParse(req.body);
    if (!paramParsed.success || !bodyParsed.success) {
      res.status(400).json({ error: "Data pembaruan produk tidak valid." });
      return;
    }

    const updates: Record<string, unknown> = { updatedAt: new Date() };
    const p = bodyParsed.data;
    if (p.name !== undefined) updates.name = p.name.trim();
    if (p.shortDescription !== undefined) updates.shortDescription = p.shortDescription.trim();
    if (p.targetUrl !== undefined) updates.targetUrl = p.targetUrl.trim();
    if (p.categoryTag !== undefined) updates.categoryTag = p.categoryTag;
    if (p.isActive !== undefined) updates.isActive = p.isActive;
    if (p.sortOrder !== undefined) updates.sortOrder = p.sortOrder;

    const [updated] = await db
      .update(relatedProductsTable)
      .set(updates)
      .where(eq(relatedProductsTable.id, paramParsed.data.id))
      .returning();

    if (!updated) {
      res.status(404).json({ error: "Produk tidak ditemukan." });
      return;
    }

    res.json(mapProduct(updated));
  } catch (err) {
    req.log.error({ err }, "Failed to update product");
    res.status(500).json({ error: "Gagal memperbarui produk terkait." });
  }
});

router.delete("/admin/products/:id", async (req, res) => {
  try {
    const parsed = DeleteAdminProductParams.safeParse(req.params);
    if (!parsed.success) {
      res.status(400).json({ error: "ID produk tidak valid." });
      return;
    }

    await db.delete(relatedProductsTable).where(eq(relatedProductsTable.id, parsed.data.id));
    res.json({ success: true, message: "Produk terkait berhasil dihapus." });
  } catch (err) {
    req.log.error({ err }, "Failed to delete product");
    res.status(500).json({ error: "Gagal menghapus produk terkait." });
  }
});

// ================= SOURCES REGISTRY =================
router.get("/admin/sources", async (req, res) => {
  try {
    const rows = await db
      .select()
      .from(editorialSourcesTable)
      .orderBy(asc(editorialSourcesTable.tier), asc(editorialSourcesTable.name));
    res.json(rows.map(mapSource));
  } catch (err) {
    req.log.error({ err }, "Failed to list sources");
    res.status(500).json({ error: "Gagal memuat daftar sumber." });
  }
});

router.post("/admin/sources", async (req, res) => {
  try {
    const parsed = CreateAdminSourceBody.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: "Data sumber tidak valid." });
      return;
    }

    const [created] = await db
      .insert(editorialSourcesTable)
      .values({
        name: parsed.data.name.trim(),
        url: parsed.data.url?.trim() || null,
        tier: parsed.data.tier,
        sourceType: parsed.data.sourceType.trim(),
        regionScope: parsed.data.regionScope.trim(),
        verificationNotes: parsed.data.verificationNotes?.trim() || "",
        isActive: parsed.data.isActive ?? true,
      })
      .returning();

    res.status(201).json(mapSource(created));
  } catch (err) {
    req.log.error({ err }, "Failed to create source");
    res.status(500).json({ error: "Gagal menambah sumber." });
  }
});

router.patch("/admin/sources/:id", async (req, res) => {
  try {
    const paramParsed = UpdateAdminSourceParams.safeParse(req.params);
    const bodyParsed = UpdateAdminSourceBody.safeParse(req.body);
    if (!paramParsed.success || !bodyParsed.success) {
      res.status(400).json({ error: "Data pembaruan sumber tidak valid." });
      return;
    }

    const updates: Record<string, unknown> = { updatedAt: new Date() };
    const s = bodyParsed.data;
    if (s.name !== undefined) updates.name = s.name.trim();
    if (s.url !== undefined) updates.url = s.url?.trim() || null;
    if (s.tier !== undefined) updates.tier = s.tier;
    if (s.sourceType !== undefined) updates.sourceType = s.sourceType.trim();
    if (s.regionScope !== undefined) updates.regionScope = s.regionScope.trim();
    if (s.verificationNotes !== undefined) updates.verificationNotes = s.verificationNotes.trim();
    if (s.isActive !== undefined) updates.isActive = s.isActive;

    const [updated] = await db
      .update(editorialSourcesTable)
      .set(updates)
      .where(eq(editorialSourcesTable.id, paramParsed.data.id))
      .returning();

    if (!updated) {
      res.status(404).json({ error: "Sumber tidak ditemukan." });
      return;
    }

    res.json(mapSource(updated));
  } catch (err) {
    req.log.error({ err }, "Failed to update source");
    res.status(500).json({ error: "Gagal memperbarui sumber." });
  }
});

router.delete("/admin/sources/:id", async (req, res) => {
  try {
    const parsed = DeleteAdminSourceParams.safeParse(req.params);
    if (!parsed.success) {
      res.status(400).json({ error: "ID sumber tidak valid." });
      return;
    }

    await db.delete(editorialSourcesTable).where(eq(editorialSourcesTable.id, parsed.data.id));
    res.json({ success: true, message: "Sumber berhasil dihapus." });
  } catch (err) {
    req.log.error({ err }, "Failed to delete source");
    res.status(500).json({ error: "Gagal menghapus sumber." });
  }
});

// ================= STATIC PAGES & CONFIG =================
router.get("/admin/pages", async (req, res) => {
  try {
    const rows = await db
      .select()
      .from(sitePagesTable)
      .orderBy(asc(sitePagesTable.slug));
    res.json(rows.map(mapPage));
  } catch (err) {
    req.log.error({ err }, "Failed to list site pages");
    res.status(500).json({ error: "Gagal memuat halaman statis." });
  }
});

router.patch("/admin/pages/:slug", async (req, res) => {
  try {
    const paramParsed = UpdateAdminPageParams.safeParse(req.params);
    const bodyParsed = UpdateAdminPageBody.safeParse(req.body);
    if (!paramParsed.success || !bodyParsed.success) {
      res.status(400).json({ error: "Data pembaruan halaman tidak valid." });
      return;
    }

    const [updated] = await db
      .update(sitePagesTable)
      .set({
        title: bodyParsed.data.title.trim(),
        subtitle: bodyParsed.data.subtitle?.trim() ?? "",
        content: sanitizeHtml(bodyParsed.data.content),
        updatedAt: new Date(),
      })
      .where(eq(sitePagesTable.slug, paramParsed.data.slug))
      .returning();

    if (!updated) {
      res.status(404).json({ error: "Halaman tidak ditemukan." });
      return;
    }

    res.json(mapPage(updated));
  } catch (err) {
    req.log.error({ err }, "Failed to update page");
    res.status(500).json({ error: "Gagal memperbarui halaman." });
  }
});

router.get("/admin/config", async (req, res) => {
  try {
    const sampleEnabled = await getSampleArticlesEnabled();
    const samples = await db
      .select({ id: articlesTable.id })
      .from(articlesTable)
      .where(eq(articlesTable.isSample, true));

    res.json(
      buildSiteConfigSummary(
        sampleEnabled,
        samples.length,
        req.get("host") ?? undefined,
      ),
    );
  } catch (err) {
    req.log.error({ err }, "Failed to load admin config");
    res.status(500).json({ error: "Gagal memuat konfigurasi portal." });
  }
});

export default router;
