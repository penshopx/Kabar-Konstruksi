import { Router, type IRouter } from "express";
import { and, desc, eq, lte } from "drizzle-orm";
import { db, articlesTable } from "@workspace/db";
import { CATEGORIES, REGIONS, getSiteUrl } from "../lib/constants";
import { getSampleArticlesEnabled } from "../lib/seed";

const router: IRouter = Router();

function escapeXml(str: string): string {
  return str
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&apos;");
}

router.get("/robots.txt", (req, res) => {
  const siteUrl = getSiteUrl(req.get("host") ?? undefined);
  const content = [
    "User-agent: *",
    "Allow: /",
    "Disallow: /admin",
    "Disallow: /api/admin",
    `Sitemap: ${siteUrl}/api/sitemap.xml`,
    "",
  ].join("\n");
  res.type("text/plain; charset=utf-8").send(content);
});

router.get("/sitemap.xml", async (req, res) => {
  try {
    const siteUrl = getSiteUrl(req.get("host") ?? undefined);
    const sampleEnabled = await getSampleArticlesEnabled();
    const now = new Date();

    const conditions = [
      eq(articlesTable.status, "tayang"),
      lte(articlesTable.scheduledAt, now),
    ];
    if (!sampleEnabled) {
      conditions.push(eq(articlesTable.isSample, false));
    }

    const articles = await db
      .select({
        slug: articlesTable.slug,
        updatedAt: articlesTable.updatedAt,
      })
      .from(articlesTable)
      .where(and(...conditions))
      .orderBy(desc(articlesTable.scheduledAt))
      .limit(500);

    const staticPaths = [
      "/",
      "/pkb-pub",
      "/pipeline",
      "/halaman/tentang",
      "/halaman/redaksi-etika",
      "/halaman/kontak",
      "/halaman/kebijakan-koreksi",
      "/halaman/privasi",
      ...CATEGORIES.map((c) => `/kategori/${c.slug}`),
      ...REGIONS.map((r) => `/wilayah/${r.slug}`),
    ];

    const urlEntries = [
      ...staticPaths.map(
        (p) => `  <url><loc>${escapeXml(`${siteUrl}${p}`)}</loc><changefreq>daily</changefreq></url>`,
      ),
      ...articles.map(
        (a) =>
          `  <url><loc>${escapeXml(`${siteUrl}/artikel/${a.slug}`)}</loc><lastmod>${a.updatedAt.toISOString()}</lastmod><changefreq>weekly</changefreq></url>`,
      ),
    ];

    const xml = `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${urlEntries.join("\n")}
</urlset>`;

    res.type("application/xml; charset=utf-8").send(xml);
  } catch (err) {
    req.log.error({ err }, "Error generating sitemap.xml");
    res.status(500).type("text/plain").send("Error generating sitemap");
  }
});

router.get("/rss.xml", async (req, res) => {
  try {
    const siteUrl = getSiteUrl(req.get("host") ?? undefined);
    const sampleEnabled = await getSampleArticlesEnabled();
    const now = new Date();

    const conditions = [
      eq(articlesTable.status, "tayang"),
      lte(articlesTable.scheduledAt, now),
    ];
    if (!sampleEnabled) {
      conditions.push(eq(articlesTable.isSample, false));
    }

    const articles = await db
      .select()
      .from(articlesTable)
      .where(and(...conditions))
      .orderBy(desc(articlesTable.scheduledAt))
      .limit(50);

    const itemsXml = articles
      .map((a) => {
        const link = `${siteUrl}/artikel/${a.slug}`;
        const pubDate = (a.publishedAt ?? a.scheduledAt).toUTCString();
        return `    <item>
      <title>${escapeXml(a.title)}</title>
      <link>${escapeXml(link)}</link>
      <guid isPermaLink="true">${escapeXml(link)}</guid>
      <pubDate>${pubDate}</pubDate>
      <description>${escapeXml(a.summary)}</description>
    </item>`;
      })
      .join("\n");

    const xml = `<?xml version="1.0" encoding="UTF-8"?>
<rss version="2.0" xmlns:atom="http://www.w3.org/2005/Atom">
  <channel>
    <title>KabarKonstruksi — Berita Bisnis &amp; Profesi Konstruksi Indonesia</title>
    <link>${escapeXml(siteUrl)}</link>
    <description>Media online harian bidang bisnis dan profesi konstruksi Indonesia. Didukung oleh ASPEKINDO &amp; ASDAMKINDO.</description>
    <language>id</language>
    <atom:link href="${escapeXml(`${siteUrl}/api/rss.xml`)}" rel="self" type="application/rss+xml" />
${itemsXml}
  </channel>
</rss>`;

    res.type("application/rss+xml; charset=utf-8").send(xml);
  } catch (err) {
    req.log.error({ err }, "Error generating rss.xml");
    res.status(500).type("text/plain").send("Error generating RSS feed");
  }
});

export default router;
