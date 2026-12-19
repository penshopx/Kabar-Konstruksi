import { useEffect, useMemo, useState, type ReactNode } from "react";
import { Link, useParams } from "wouter";
import { ArrowUpRight, CheckCircle2, Clock, ExternalLink, FileWarning } from "lucide-react";
import { useGetPublicArticleBySlug, getGetPublicArticleBySlugQueryKey } from "@workspace/api-client-react";
import { PublicLayout } from "@/components/site/public-layout";
import { RowCard } from "@/components/site/article-card";
import { ErrorState, EmptyState, SampleBadge, TierBadge } from "@/components/site/common";
import { Skeleton } from "@/components/ui/skeleton";
import { errStatus, formatWib, sanitizeHtml, splitLines, TRACK_LABEL } from "@/lib/format";
import { applySeo, clearArticleSeo } from "@/lib/seo";

function Box({ label, tone = "default", children, testId }: { label: string; tone?: "default" | "fact" | "action"; children: ReactNode; testId: string }) {
  const cls = tone === "fact" ? "border-primary bg-secondary/60" : tone === "action" ? "border-accent bg-[hsl(28_92%_52%/0.08)]" : "border-foreground bg-card";
  return (
    <section data-testid={testId} className={`border-l-4 ${cls} p-5`}>
      <p className="kicker mb-2">{label}</p>
      <div className="text-[0.97rem] leading-relaxed">{children}</div>
    </section>
  );
}

function Lines({ text }: { text?: string | null }) {
  const ls = splitLines(text);
  if (ls.length === 0) return <p className="text-muted-foreground">Belum diisi redaksi.</p>;
  if (ls.length === 1) return <p>{ls[0]}</p>;
  return <ul className="space-y-1.5">{ls.map((l, i) => <li key={i} className="flex gap-2"><span className="mt-2 h-1.5 w-1.5 shrink-0 bg-current" />{l}</li>)}</ul>;
}

const FONT_STEPS = [0.98, 1.08, 1.18, 1.28, 1.4] as const;

export default function ArticlePage() {
  const { slug = "" } = useParams<{ slug: string }>();
  const { data, isLoading, isError, error, refetch } = useGetPublicArticleBySlug(slug, { query: { enabled: !!slug, queryKey: getGetPublicArticleBySlugQueryKey(slug) } });
  const a = data?.article;
  const body = useMemo(() => (a ? sanitizeHtml(a.content) : ""), [a]);
  const [fontIdx, setFontIdx] = useState(2);
  const [progress, setProgress] = useState(0);

  const readMinutes = useMemo(() => {
    if (!a) return 1;
    const plain = `${a.title} ${a.summary} ${a.content} ${a.readerProblem} ${a.verifiedFacts} ${a.practicalImpact} ${a.nextSteps}`.replace(/<[^>]+>/g, " ");
    const words = plain.trim().split(/\s+/).filter(Boolean).length;
    return Math.max(1, Math.ceil(words / 200));
  }, [a]);

  useEffect(() => {
    const onScroll = () => {
      const doc = document.documentElement;
      const max = doc.scrollHeight - doc.clientHeight;
      if (max <= 0) { setProgress(0); return; }
      setProgress(Math.min(100, Math.max(0, (window.scrollY / max) * 100)));
    };
    window.addEventListener("scroll", onScroll, { passive: true });
    onScroll();
    return () => window.removeEventListener("scroll", onScroll);
  }, [slug]);

  useEffect(() => {
    if (!a) return;
    applySeo({
      title: `${a.title} — KabarKonstruksi`,
      description: a.summary,
      canonical: a.canonicalUrl,
      image: a.coverImageUrl,
      type: "article",
      jsonLd: {
        "@context": "https://schema.org",
        "@type": "NewsArticle",
        headline: a.title,
        description: a.summary,
        image: a.coverImageUrl ? [a.coverImageUrl] : undefined,
        datePublished: a.publishedAt ?? a.scheduledAt,
        dateModified: a.publishedAt ?? a.scheduledAt,
        author: [{ "@type": "Organization", name: a.authorName }],
        publisher: { "@type": "Organization", name: "KabarKonstruksi", url: data?.siteConfig.siteUrl },
        mainEntityOfPage: { "@type": "WebPage", "@id": a.canonicalUrl },
        articleSection: a.categoryName,
        inLanguage: "id-ID",
        isAccessibleForFree: true,
      },
    });
    return () => clearArticleSeo();
  }, [a, data?.siteConfig.siteUrl]);

  return (
    <PublicLayout>
      <div className="fixed inset-x-0 top-0 z-50 h-[3px] bg-transparent" aria-hidden="true">
        <div className="h-full bg-accent transition-[width] duration-75" style={{ width: `${progress}%` }} data-testid="bar-reading-progress" />
      </div>

      <div className="mx-auto max-w-7xl px-4 py-8">
        {isLoading ? (
          <div className="mx-auto max-w-3xl space-y-4"><Skeleton className="h-4 w-40 rounded-none" /><Skeleton className="h-14 w-full rounded-none" /><Skeleton className="aspect-[16/9] w-full rounded-none" /><Skeleton className="h-40 w-full rounded-none" /></div>
        ) : isError || !a ? (
          errStatus(error) === 404 ? (
            <div className="mx-auto max-w-xl py-10"><EmptyState title="Artikel tidak ditemukan">Artikel mungkin belum tayang, sudah ditarik, atau alamatnya salah. <Link href="/" className="text-primary underline">Kembali ke beranda</Link>.</EmptyState></div>
          ) : <ErrorState onRetry={() => refetch()} />
        ) : (
          <div className="grid gap-12 lg:grid-cols-[minmax(0,1fr)_320px]">
            <article className="min-w-0 rise">
              <nav className="flex flex-wrap items-center gap-2 font-mono text-[11px] uppercase tracking-wider">
                <Link href={`/kategori/${a.categorySlug}`} className="font-semibold text-primary hover:underline" data-testid="link-article-category">{a.categoryName}</Link>
                <span>/</span>
                <Link href={`/wilayah/${a.regionSlug}`} className="hover:underline" data-testid="link-article-region">{a.regionName}</Link>
                <span>/</span>
                <span>{a.batchLabel}</span>
                {a.pkbPubTrack !== "none" && <span className="bg-accent px-1.5 py-0.5 text-accent-foreground">{TRACK_LABEL[a.pkbPubTrack] ?? a.pkbPubTrack}</span>}
              </nav>
              {a.isSample && (
                <div className="mt-4 flex flex-wrap items-center gap-3 border border-accent bg-[hsl(28_92%_52%/0.1)] p-3 text-sm">
                  <SampleBadge show className="text-xs" />
                  <span>Artikel ini adalah data contoh untuk keperluan prototipe, bukan berita faktual.</span>
                </div>
              )}
              <h1 className="mt-4 font-display text-4xl font-extrabold leading-[1.06] tracking-tight md:text-[3.2rem]" data-testid="text-article-title">{a.title}</h1>
              <p className="mt-4 font-display text-xl leading-relaxed text-foreground/75">{a.summary}</p>

              <div className="mt-5 flex flex-wrap items-center justify-between gap-3 border-y py-3 font-mono text-xs">
                <div className="flex flex-wrap items-center gap-x-5 gap-y-1.5">
                  <span>Oleh <strong>{a.authorName}</strong></span>
                  <span data-testid="text-article-time">{a.publishedAt ? `Tayang ${formatWib(a.publishedAt)}` : `Dijadwalkan ${formatWib(a.scheduledAt)}`}</span>
                  <span className="inline-flex items-center gap-1 text-muted-foreground" data-testid="text-read-time"><Clock className="h-3.5 w-3.5" />{readMinutes} menit baca</span>
                  {a.verificationStatus === "terverifikasi" && (
                    <span className="inline-flex items-center gap-1 bg-[hsl(150_55%_92%)] px-2 py-0.5 font-semibold text-[hsl(150_60%_24%)]" data-testid="badge-verified">
                      <CheckCircle2 className="h-3.5 w-3.5" /> Lolos verifikasi redaksi
                    </span>
                  )}
                </div>
                <div className="flex items-center gap-1.5" aria-label="Pengatur ukuran teks">
                  <span className="text-[11px] text-muted-foreground">Ukuran teks</span>
                  <button
                    type="button"
                    onClick={() => setFontIdx((i) => Math.max(0, i - 1))}
                    disabled={fontIdx === 0}
                    className="border border-foreground/30 bg-card px-2 py-1 font-sans text-xs font-bold hover:border-primary disabled:opacity-40"
                    data-testid="button-font-down"
                    aria-label="Perkecil ukuran teks"
                  >
                    A-
                  </button>
                  <button
                    type="button"
                    onClick={() => setFontIdx((i) => Math.min(FONT_STEPS.length - 1, i + 1))}
                    disabled={fontIdx === FONT_STEPS.length - 1}
                    className="border border-foreground/30 bg-card px-2 py-1 font-sans text-xs font-bold hover:border-primary disabled:opacity-40"
                    data-testid="button-font-up"
                    aria-label="Perbesar ukuran teks"
                  >
                    A+
                  </button>
                </div>
              </div>

              {a.coverImageUrl && (
                <figure className="mt-6">
                  <img src={a.coverImageUrl} alt={a.title} className="aspect-[16/9] w-full object-cover" data-testid="img-cover" />
                  <figcaption className="mt-1.5 flex flex-wrap justify-between gap-2 font-mono text-[11px] text-muted-foreground">
                    <span>Foto: {a.coverImageCredit ?? "Tidak dicantumkan"}</span>
                    <span>Lisensi: {a.coverImageLicense ?? "Tidak dicantumkan"}</span>
                  </figcaption>
                </figure>
              )}

              <div className="mt-8"><Box label="Masalah Pembaca" testId="box-reader-problem"><Lines text={a.readerProblem} /></Box></div>

              <div
                className="article-body mt-8 font-display leading-[1.78] transition-[font-size] duration-150"
                style={{ fontSize: `${FONT_STEPS[fontIdx]}rem` }}
                data-testid="text-article-body"
                dangerouslySetInnerHTML={{ __html: body }}
              />

              <div className="mt-10 space-y-4">
                <Box label="Fakta Terverifikasi" tone="fact" testId="box-verified-facts"><Lines text={a.verifiedFacts} /></Box>
                <Box label="Sumber & Verifikasi" tone="fact" testId="box-source">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="font-semibold">{a.sourceName ?? "Sumber belum dicantumkan"}</span>
                    <TierBadge tier={a.sourceTier} />
                    <span className="border border-foreground/30 px-1.5 py-0.5 font-mono text-[10px] uppercase">Status: {a.verificationStatus}</span>
                  </div>
                  {a.sourceUrl && <a href={a.sourceUrl} target="_blank" rel="noopener noreferrer" className="mt-2 inline-flex items-center gap-1 break-all text-sm text-primary underline" data-testid="link-source">{a.sourceUrl} <ExternalLink className="h-3 w-3 shrink-0" /></a>}
                  <p className="mt-2 text-xs text-muted-foreground">Kredit visual: {a.coverImageCredit ?? "Belum dicantumkan"} &middot; Lisensi: {a.coverImageLicense ?? "Belum dicantumkan"}</p>
                </Box>
                <Box label="Dampak Praktis" tone="action" testId="box-impact"><Lines text={a.practicalImpact} /></Box>
                <Box label="Langkah Berikutnya" tone="action" testId="box-next-steps"><Lines text={a.nextSteps} /></Box>
                {a.pkbPubNote && <Box label="Catatan PKB-PUB" testId="box-pkb-note"><p>{a.pkbPubNote}</p><p className="mt-2 text-xs text-muted-foreground">Membaca artikel ini tidak otomatis terhitung sebagai pemenuhan PKB/PUB terverifikasi.</p></Box>}
              </div>

              <div className="mt-10 flex items-start gap-3 border border-foreground/20 bg-card p-4 text-xs text-muted-foreground" data-testid="box-correction">
                <FileWarning className="mt-0.5 h-4 w-4 shrink-0 text-primary" />
                <div className="leading-relaxed">
                  <strong className="text-foreground">Mekanisme Koreksi &amp; Hak Jawab:</strong> Menemukan kekeliruan fakta, angka, rujukan regulasi, atau nama lembaga? Laporkan disertai dokumen rujukan melalui halaman <Link href="/halaman/kebijakan-koreksi" className="font-semibold text-primary underline">Kebijakan Koreksi</Link> atau <Link href="/halaman/kontak" className="font-semibold text-primary underline">Kontak Redaksi</Link>. Perbaikan selalu ditampilkan secara transparan, bukan disunting diam-diam.
                </div>
              </div>
            </article>

            <aside className="space-y-8">
              {(a.relatedProduct || a.ctaUrl) && (
                <div data-testid="box-gustafta" className="border-2 border-dashed border-muted-foreground/40 bg-muted/60 p-5">
                  <p className="kicker text-muted-foreground">Tautan Terkait Gustafta</p>
                  <p className="mt-1 text-[11px] text-muted-foreground">Rujukan non-editorial. Terpisah dari isi berita dan tidak memengaruhi keputusan redaksi.</p>
                  {a.relatedProduct && (
                    <div className="mt-4">
                      <p className="font-semibold">{a.relatedProduct.name}</p>
                      <p className="mt-1 text-sm text-muted-foreground">{a.relatedProduct.shortDescription}</p>
                      <a href={a.relatedProduct.targetUrl} target="_blank" rel="noopener noreferrer sponsored" className="mt-3 inline-flex items-center gap-1 text-sm font-semibold text-primary hover:underline" data-testid="link-related-product">Lihat produk <ArrowUpRight className="h-3.5 w-3.5" /></a>
                    </div>
                  )}
                  {a.ctaUrl && (
                    <a href={a.ctaUrl} target="_blank" rel="noopener noreferrer sponsored" className="mt-4 block border border-foreground/40 px-3 py-2 text-center text-sm font-medium hover:bg-foreground hover:text-background" data-testid="link-cta">{a.ctaText ?? "Pelajari lebih lanjut"}</a>
                  )}
                  <p className="mt-3 text-[10.5px] leading-snug text-muted-foreground">Tidak ada jaminan kelulusan sertifikasi. Sertifikat kursus, bila ada, adalah sertifikat penyelesaian kursus, bukan bukti pemenuhan PKB/PUB resmi.</p>
                </div>
              )}
              <div>
                <p className="kicker mb-3 border-b-2 border-foreground pb-2">Berita Terkait</p>
                {data.relatedArticles.length === 0 ? <p className="text-sm text-muted-foreground">Belum ada berita terkait.</p> : data.relatedArticles.map((r) => <RowCard key={r.id} a={r} compact />)}
              </div>
            </aside>
          </div>
        )}
      </div>
    </PublicLayout>
  );
}
