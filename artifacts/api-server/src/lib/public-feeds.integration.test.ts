import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { randomBytes } from "node:crypto";
import { createServer } from "node:http";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import test from "node:test";
import { eq, or } from "drizzle-orm";

const testDatabaseUrl = process.env.TEST_DATABASE_URL;
const isCi = process.env.CI === "true";

function databaseIdentity(connectionString: string): string {
  const url = new URL(connectionString);
  const hostname = url.hostname.toLowerCase();
  const host =
    hostname === "localhost" || hostname === "127.0.0.1" || hostname === "[::1]"
      ? "loopback"
      : hostname;
  return `${host}:${url.port || "5432"}${decodeURIComponent(url.pathname)}`;
}

test(
  "public feeds hide future, sample, and unapproved articles",
  {
    skip:
      !testDatabaseUrl && !isCi
        ? "Set TEST_DATABASE_URL to a dedicated test database."
        : false,
  },
  async (t) => {
    assert.ok(testDatabaseUrl, "TEST_DATABASE_URL is required in CI.");
    const testDatabase = new URL(testDatabaseUrl);
    const testDatabaseName = decodeURIComponent(testDatabase.pathname.slice(1));
    assert.ok(
      testDatabase.protocol === "postgres:" ||
        testDatabase.protocol === "postgresql:",
      "TEST_DATABASE_URL must target PostgreSQL.",
    );
    assert.match(
      testDatabaseName,
      /(?:^|[_-])(ci|test)(?:$|[_-])/i,
      "TEST_DATABASE_URL must target a dedicated test database.",
    );

    const applicationDatabaseUrl = process.env.DATABASE_URL;
    if (applicationDatabaseUrl) {
      assert.notEqual(
        databaseIdentity(testDatabaseUrl),
        databaseIdentity(applicationDatabaseUrl),
        "TEST_DATABASE_URL must not point to the application database.",
      );
    }
    if (isCi) {
      assert.equal(testDatabase.hostname, "127.0.0.1");
      assert.equal(testDatabaseName, "kabarkonstruksi_ci");
    }

    const fixedNow = new Date("2026-12-20T00:00:00.000Z");
    t.mock.timers.enable({ apis: ["Date"], now: fixedNow });

    const testAdminPassword = randomBytes(32).toString("hex");
    process.env.ADMIN_PASSWORD = testAdminPassword;
    process.env.SESSION_SECRET = randomBytes(32).toString("hex");
    process.env.DATABASE_URL = testDatabaseUrl;

    const testDir = dirname(fileURLToPath(import.meta.url));
    const workspaceRoot = join(testDir, "../../../../");
    execFileSync("pnpm", ["--filter", "@workspace/db", "run", "push"], {
      cwd: workspaceRoot,
      env: { ...process.env, DATABASE_URL: testDatabaseUrl },
      stdio: "inherit",
    });

    const [{ default: app }, database, seed] = await Promise.all([
      import("../app"),
      import("@workspace/db"),
      import("./seed"),
    ]);

    const fixtureId = `public-feed-check-${process.pid}`;
    const sampleSlug = `${fixtureId}-sample`;
    const pendingSlug = `${fixtureId}-pending`;
    const approvedSlug = `${fixtureId}-approved`;
    const boundarySlug = `${fixtureId}-boundary`;
    const futureSlug = `${fixtureId}-future`;
    const pastSchedule = new Date(fixedNow.getTime() - 60_000);
    const futureSchedule = new Date(fixedNow.getTime() + 1);
    const server = createServer(app);
    let previousSampleSetting: string | undefined;
    let sampleSettingCaptured = false;

    try {
      const settingRows = await database.db
        .select({ value: database.portalSettingsTable.value })
        .from(database.portalSettingsTable)
        .where(eq(database.portalSettingsTable.key, "sample_articles_enabled"))
        .limit(1);
      previousSampleSetting = settingRows[0]?.value;
      sampleSettingCaptured = true;
      await seed.setSampleArticlesEnabled(false);

      const articleRows = await database.db
        .insert(database.articlesTable)
        .values([
          {
            slug: sampleSlug,
            title: `Hidden sample ${fixtureId}`,
            summary: "Sample fixture for public visibility checks.",
            content: "Sample fixture.",
            categorySlug: "regulasi",
            regionSlug: "nasional",
            batchSlot: "malam",
            scheduledAt: pastSchedule,
            publishedAt: pastSchedule,
            status: "tayang",
            isSample: true,
            pkbPubTrack: "pub",
            isFeatured: true,
          },
          {
            slug: pendingSlug,
            title: `Pending article ${fixtureId}`,
            summary: "Unapproved fixture for public visibility checks.",
            content: "Pending fixture.",
            categorySlug: "regulasi",
            regionSlug: "nasional",
            batchSlot: "malam",
            scheduledAt: pastSchedule,
            publishedAt: null,
            status: "menunggu_persetujuan",
            isSample: false,
            pkbPubTrack: "pub",
            isFeatured: true,
          },
          {
            slug: approvedSlug,
            title: `Visible approved article ${fixtureId}`,
            summary: "Past-scheduled approved fixture.",
            content: "Approved fixture.",
            categorySlug: "regulasi",
            regionSlug: "nasional",
            batchSlot: "malam",
            scheduledAt: pastSchedule,
            publishedAt: pastSchedule,
            status: "tayang",
            isSample: false,
            pkbPubTrack: "pkb",
            isFeatured: true,
          },
          {
            slug: boundarySlug,
            title: `Boundary article ${fixtureId}`,
            summary: "Fixture scheduled exactly at server time.",
            content: "Boundary fixture.",
            categorySlug: "regulasi",
            regionSlug: "nasional",
            batchSlot: "malam",
            scheduledAt: fixedNow,
            publishedAt: fixedNow,
            status: "tayang",
            isSample: false,
            pkbPubTrack: "pub",
            isFeatured: true,
          },
          {
            slug: futureSlug,
            title: `Future article ${fixtureId}`,
            summary: "Fixture scheduled just after server time.",
            content: "Future fixture.",
            categorySlug: "regulasi",
            regionSlug: "nasional",
            batchSlot: "malam",
            scheduledAt: futureSchedule,
            publishedAt: futureSchedule,
            status: "tayang",
            isSample: false,
            pkbPubTrack: "pub",
            isFeatured: true,
          },
        ])
        .returning({
          id: database.articlesTable.id,
          slug: database.articlesTable.slug,
        });
      const futureArticleId = articleRows.find(
        (article) => article.slug === futureSlug,
      )?.id;
      assert.ok(futureArticleId, "future-dated fixture was inserted.");

      await new Promise<void>((resolve, reject) => {
        server.once("error", reject);
        server.listen(0, "127.0.0.1", resolve);
      });
      const address = server.address();
      assert.ok(address && typeof address !== "string");
      const apiUrl = `http://127.0.0.1:${address.port}/api`;

      const loginResponse = await fetch(`${apiUrl}/auth/login`, {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({
          username: "admin",
          password: testAdminPassword,
        }),
      });
      assert.equal(loginResponse.status, 200);
      const setCookie = loginResponse.headers.get("set-cookie");
      assert.ok(setCookie);
      const adminCookie = setCookie.split(";")[0];

      const homepageResponse = await fetch(`${apiUrl}/public/home`);
      assert.equal(homepageResponse.status, 200);
      const homepage = (await homepageResponse.json()) as {
        headline: { slug: string } | null;
        featured: Array<{ slug: string }>;
        latest: Array<{ slug: string }>;
        batches: Array<{ slot: string; articles: Array<{ slug: string }> }>;
      };
      assert.ok(
        homepage.latest.some((article) => article.slug === approvedSlug),
      );
      assert.ok(
        homepage.latest.some((article) => article.slug === boundarySlug),
      );
      const homeSections = [
        homepage.headline ? [homepage.headline] : [],
        homepage.featured,
        homepage.latest,
        ...homepage.batches.map((batch) => batch.articles),
      ];
      for (const section of homeSections) {
        assert.ok(!section.some((article) => article.slug === sampleSlug));
        assert.ok(!section.some((article) => article.slug === pendingSlug));
        assert.ok(!section.some((article) => article.slug === futureSlug));
      }
      const nightBatch = homepage.batches.find(
        (batch) => batch.slot === "malam",
      );
      assert.ok(nightBatch);
      assert.ok(
        nightBatch.articles.some((article) => article.slug === approvedSlug),
      );
      assert.ok(
        nightBatch.articles.some((article) => article.slug === boundarySlug),
      );

      const fetchListing = async (filters: Record<string, string> = {}) => {
        const query = new URLSearchParams(filters).toString();
        const response = await fetch(
          `${apiUrl}/public/articles${query ? `?${query}` : ""}`,
        );
        assert.equal(response.status, 200);
        return (await response.json()) as { items: Array<{ slug: string }> };
      };
      const listingCases = [
        ["all articles", {}, approvedSlug],
        ["category", { category: "regulasi" }, approvedSlug],
        ["region", { region: "nasional" }, approvedSlug],
        ["search", { search: fixtureId }, approvedSlug],
        ["featured", { featured: "true" }, approvedSlug],
        ["daily batch", { batch: "malam" }, approvedSlug],
        ["PKB-PUB track", { pkbPubTrack: "pub" }, boundarySlug],
      ] as const;
      for (const [label, filters, expectedSlug] of listingCases) {
        const listing = await fetchListing(filters);
        assert.ok(
          listing.items.some((article) => article.slug === expectedSlug),
          `${label} includes an eligible article.`,
        );
        assert.ok(
          listing.items.some((article) => article.slug === boundarySlug),
          `${label} includes the article scheduled exactly now.`,
        );
        for (const hiddenSlug of [sampleSlug, pendingSlug, futureSlug]) {
          assert.ok(
            !listing.items.some((article) => article.slug === hiddenSlug),
            `${label} excludes ineligible articles.`,
          );
        }
      }

      for (const [slug, expectedStatus] of [
        [approvedSlug, 200],
        [boundarySlug, 200],
        [sampleSlug, 404],
        [pendingSlug, 404],
        [futureSlug, 404],
      ] as const) {
        const detailResponse = await fetch(`${apiUrl}/public/articles/${slug}`);
        assert.equal(detailResponse.status, expectedStatus);
      }

      const adminListResponse = await fetch(
        `${apiUrl}/admin/articles?search=${encodeURIComponent(fixtureId)}`,
        { headers: { cookie: adminCookie } },
      );
      assert.equal(adminListResponse.status, 200);
      const adminArticles = (await adminListResponse.json()) as Array<{
        id: number;
        slug: string;
      }>;
      assert.ok(adminArticles.some((article) => article.slug === futureSlug));
      const adminDetailResponse = await fetch(
        `${apiUrl}/admin/articles/${futureArticleId}`,
        { headers: { cookie: adminCookie } },
      );
      assert.equal(adminDetailResponse.status, 200);
      const adminDetail = (await adminDetailResponse.json()) as {
        article: { slug: string };
      };
      assert.equal(adminDetail.article.slug, futureSlug);

      const pkbPubResponse = await fetch(`${apiUrl}/public/pkb-pub`);
      assert.equal(pkbPubResponse.status, 200);
      const pkbPub = (await pkbPubResponse.json()) as {
        pkbArticles: Array<{ slug: string }>;
        pubArticles: Array<{ slug: string }>;
      };
      const pkbPubArticles = [...pkbPub.pkbArticles, ...pkbPub.pubArticles];
      for (const hiddenSlug of [sampleSlug, pendingSlug, futureSlug]) {
        assert.ok(
          !pkbPubArticles.some((article) => article.slug === hiddenSlug),
        );
      }

      const rssResponse = await fetch(`${apiUrl}/rss.xml`);
      assert.equal(rssResponse.status, 200);
      const rss = await rssResponse.text();
      const sitemapResponse = await fetch(`${apiUrl}/sitemap.xml`);
      assert.equal(sitemapResponse.status, 200);
      const sitemap = await sitemapResponse.text();
      for (const feed of [rss, sitemap]) {
        assert.ok(feed.includes(approvedSlug));
        assert.ok(feed.includes(boundarySlug));
        for (const hiddenSlug of [sampleSlug, pendingSlug, futureSlug]) {
          assert.ok(!feed.includes(hiddenSlug));
        }
      }
    } finally {
      if (server.listening) {
        await new Promise<void>((resolve, reject) => {
          server.close((error) => (error ? reject(error) : resolve()));
        });
      }
      await database.db
        .delete(database.articlesTable)
        .where(
          or(
            eq(database.articlesTable.slug, sampleSlug),
            eq(database.articlesTable.slug, pendingSlug),
            eq(database.articlesTable.slug, approvedSlug),
            eq(database.articlesTable.slug, boundarySlug),
            eq(database.articlesTable.slug, futureSlug),
          ),
        );
      if (sampleSettingCaptured) {
        if (previousSampleSetting === undefined) {
          await database.db
            .delete(database.portalSettingsTable)
            .where(
              eq(database.portalSettingsTable.key, "sample_articles_enabled"),
            );
        } else {
          await database.db
            .update(database.portalSettingsTable)
            .set({ value: previousSampleSetting })
            .where(
              eq(database.portalSettingsTable.key, "sample_articles_enabled"),
            );
        }
      }
      await database.pool.end();
    }
  },
);
