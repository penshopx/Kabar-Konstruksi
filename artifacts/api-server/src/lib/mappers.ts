import {
  type ArticleRow,
  type EditorialDecisionRow,
  type EditorialSourceRow,
  type RelatedProductRow,
  type SitePageRow,
} from "@workspace/db";
import {
  getCategoryName,
  getRegionName,
  getBatchLabel,
  getSiteUrl,
  getCanonicalHost,
  getAlternateHosts,
  SUPPORTER_LINE,
  ASPEKINDO_FULL,
  ASDAMKINDO_FULL,
} from "./constants";
import { isAuthConfigured } from "./auth";

export function mapProduct(row: RelatedProductRow) {
  return {
    id: row.id,
    slug: row.slug,
    name: row.name,
    shortDescription: row.shortDescription,
    targetUrl: row.targetUrl,
    categoryTag: row.categoryTag,
    isActive: row.isActive,
    sortOrder: row.sortOrder,
  };
}

export function mapSource(row: EditorialSourceRow) {
  return {
    id: row.id,
    name: row.name,
    url: row.url ?? null,
    tier: row.tier as "tier_1" | "tier_2",
    sourceType: row.sourceType,
    regionScope: row.regionScope,
    verificationNotes: row.verificationNotes,
    isActive: row.isActive,
  };
}

export function mapPage(row: SitePageRow) {
  return {
    slug: row.slug,
    title: row.title,
    subtitle: row.subtitle,
    content: row.content,
    updatedAt: row.updatedAt.toISOString(),
  };
}

export function mapPublicArticleSummary(row: ArticleRow) {
  return {
    id: row.id,
    slug: row.slug,
    title: row.title,
    summary: row.summary,
    categorySlug: row.categorySlug,
    categoryName: getCategoryName(row.categorySlug),
    regionSlug: row.regionSlug,
    regionName: getRegionName(row.regionSlug),
    batchSlot: row.batchSlot,
    batchLabel: getBatchLabel(row.batchSlot),
    scheduledAt: row.scheduledAt.toISOString(),
    publishedAt: row.publishedAt ? row.publishedAt.toISOString() : null,
    authorName: row.authorName,
    coverImageUrl: row.coverImageUrl ?? null,
    coverImageCredit: row.coverImageCredit ?? null,
    isSample: row.isSample,
    isFeatured: row.isFeatured,
    pkbPubTrack: row.pkbPubTrack,
    verificationStatus: row.verificationStatus,
    sourceName: row.sourceName ?? null,
  };
}

export function mapPublicArticleDetail(
  row: ArticleRow,
  relatedProduct: RelatedProductRow | null,
  sourceTier: string | null,
  reqHost?: string,
) {
  const siteUrl = getSiteUrl(reqHost);
  return {
    ...mapPublicArticleSummary(row),
    content: row.content,
    coverImageLicense: row.coverImageLicense ?? null,
    readerProblem: row.readerProblem,
    verifiedFacts: row.verifiedFacts,
    sourceUrl: row.sourceUrl ?? null,
    sourceTier,
    practicalImpact: row.practicalImpact,
    nextSteps: row.nextSteps,
    pkbPubNote: row.pkbPubNote ?? null,
    ctaText: row.ctaText ?? null,
    ctaUrl: row.ctaUrl ?? null,
    relatedProduct: relatedProduct && relatedProduct.isActive ? mapProduct(relatedProduct) : null,
    canonicalUrl: `${siteUrl}/artikel/${row.slug}`,
  };
}

export function mapAdminArticle(row: ArticleRow) {
  return {
    id: row.id,
    slug: row.slug,
    title: row.title,
    summary: row.summary,
    content: row.content,
    categorySlug: row.categorySlug,
    regionSlug: row.regionSlug,
    batchSlot: row.batchSlot,
    scheduledAt: row.scheduledAt.toISOString(),
    publishedAt: row.publishedAt ? row.publishedAt.toISOString() : null,
    authorName: row.authorName,
    coverImageUrl: row.coverImageUrl ?? null,
    coverImageCredit: row.coverImageCredit ?? null,
    coverImageLicense: row.coverImageLicense ?? null,
    readerProblem: row.readerProblem,
    verifiedFacts: row.verifiedFacts,
    sourceName: row.sourceName ?? null,
    sourceUrl: row.sourceUrl ?? null,
    sourceDate: row.sourceDate ?? null,
    holdRisk: row.holdRisk ?? null,
    wordCount: row.wordCount ?? null,
    sourceId: row.sourceId ?? null,
    verificationStatus: row.verificationStatus,
    practicalImpact: row.practicalImpact,
    nextSteps: row.nextSteps,
    relatedProductId: row.relatedProductId ?? null,
    ctaText: row.ctaText ?? null,
    ctaUrl: row.ctaUrl ?? null,
    socialCaptionFb: row.socialCaptionFb ?? null,
    socialCaptionIg: row.socialCaptionIg ?? null,
    socialHashtags: row.socialHashtags ?? null,
    socialSuggestedTime: row.socialSuggestedTime ?? null,
    pkbPubTrack: row.pkbPubTrack,
    pkbPubNote: row.pkbPubNote ?? null,
    status: row.status as
      | "draft"
      | "menunggu_persetujuan"
      | "tayang"
      | "pending"
      | "revisi"
      | "tolak"
      | "hold",
    holdReasons: Array.isArray(row.holdReasons) ? row.holdReasons : [],
    isSample: row.isSample,
    isFeatured: row.isFeatured,
    createdAt: row.createdAt.toISOString(),
    updatedAt: row.updatedAt.toISOString(),
  };
}

export function mapDecision(row: EditorialDecisionRow, articleTitle?: string | null) {
  return {
    id: row.id,
    articleId: row.articleId,
    articleTitle: articleTitle ?? null,
    previousStatus: row.previousStatus,
    newStatus: row.newStatus,
    notes: row.notes,
    decidedBy: row.decidedBy,
    decidedRole: row.decidedRole,
    decidedAt: row.decidedAt.toISOString(),
  };
}

export function buildSiteConfigSummary(
  sampleArticlesEnabled: boolean,
  sampleArticlesCount: number,
  reqHost?: string,
) {
  return {
    siteUrl: getSiteUrl(reqHost),
    canonicalHost: getCanonicalHost(),
    alternateHosts: getAlternateHosts(),
    sampleArticlesEnabled,
    sampleArticlesCount,
    supporterLine: SUPPORTER_LINE,
    aspekindoFull: ASPEKINDO_FULL,
    asdamkindoFull: ASDAMKINDO_FULL,
    authConfigured: isAuthConfigured(),
  };
}
