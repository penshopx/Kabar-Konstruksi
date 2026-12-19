import { useEffect } from "react";
import { Link } from "wouter";
import { ArrowRight, Clock } from "lucide-react";
import { useGetPublicHome, getGetPublicHomeQueryKey } from "@workspace/api-client-react";
import { PublicLayout } from "@/components/site/public-layout";
import { LeadCard, RowCard, TileCard } from "@/components/site/article-card";
import { EmptyState, ErrorState, SectionHead } from "@/components/site/common";
import { Skeleton } from "@/components/ui/skeleton";
import { applySeo } from "@/lib/seo";
import { cn } from "@/lib/utils";

export default function HomePage() {
  const { data, isLoading, isError, refetch } = useGetPublicHome({ query: { queryKey: getGetPublicHomeQueryKey() } });
  const publishedTotal = data?.batches.reduce((sum, batch) => sum + batch.publishedCount, 0) ?? 0;
  const dailyTarget = data?.batches.reduce((sum, batch) => sum + batch.targetCount, 0) ?? 0;

  useEffect(() => {
    applySeo({
      title: "KabarKonstruksi — Harian Bisnis Konstruksi & Profesi Teknik Indonesia",
      description: "Berita harian independen untuk kontraktor, insinyur proyek, dan pelaku bisnis konstruksi Indonesia. Terbit dalam 4 batch: Pagi, Siang, Sore, Malam WIB.",
      canonical: data?.siteConfig.siteUrl ? `${data.siteConfig.siteUrl.replace(/\/$/, "")}/` : undefined,
    });
  }, [data?.siteConfig.siteUrl]);

  return (
    <PublicLayout>
      <div className="mx-auto max-w-7xl px-4 py-8">
        {isLoading ? (
          <div className="grid gap-8 lg:grid-cols-[1.6fr_1fr]">
            <div className="space-y-3"><Skeleton className="aspect-[16/9] w-full rounded-none" /><Skeleton className="h-10 w-4/5 rounded-none" /><Skeleton className="h-4 w-full rounded-none" /></div>
            <div className="space-y-4">{[0, 1, 2, 3].map((i) => <Skeleton key={i} className="h-20 rounded-none" />)}</div>
          </div>
        ) : isError || !data ? (
          <ErrorState onRetry={() => refetch()} />
        ) : (
          <>
            {/* Batch strip */}
            <section className="mb-8 grid grid-cols-2 border border-foreground md:grid-cols-4 rise" data-testid="section-batches">
              {data.batches.map((b, i) => {
                const pct = b.targetCount ? Math.min(100, (b.publishedCount / b.targetCount) * 100) : 0;
                return (
                  <a key={b.slot} href={`#batch-${b.slot}`} data-testid={`batch-${b.slot}`} className={cn("group relative p-3 md:p-4", i > 0 && "md:border-l", i % 2 === 1 && "border-l", i >= 2 && "border-t md:border-t-0", "border-foreground")}>
                    <div className="flex items-baseline justify-between">
                      <span className="kicker text-muted-foreground">{b.label}</span>
                      <span className="flex items-center gap-1 font-mono text-xs"><Clock className="h-3 w-3" />{b.timeWib}</span>
                    </div>
                    <p className="mt-1 font-display text-3xl font-extrabold tabular-nums">
                      {b.publishedCount}<span className="text-lg text-muted-foreground">/{b.targetCount}</span>
                    </p>
                    <div className="mt-2 h-1 bg-muted"><div className="h-full bg-accent transition-all" style={{ width: `${pct}%` }} /></div>
                    <p className="mt-1.5 text-xs text-muted-foreground" data-testid={`text-batch-status-${b.slot}`}>{b.statusLabel}</p>
                  </a>
                );
              })}
            </section>
            <p className="-mt-6 mb-8 font-mono text-[11px] text-muted-foreground" data-testid="text-daily-published-target">
              Total terbit saat ini: <strong className="text-foreground">{publishedTotal} dari {dailyTarget}</strong> artikel target harian. Angka pada tiap batch menunjukkan jumlah artikel tayang dibanding target batch tersebut, langsung dari sistem.
            </p>

            {/* Headline + latest */}
            <section className="grid gap-10 lg:grid-cols-[1.6fr_1fr]">
              <div className="rise">
                {data.headline ? <LeadCard a={data.headline} /> : (
                  <EmptyState title="Berita utama belum tersedia">Redaksi belum menayangkan artikel untuk edisi ini. Silakan kembali pada batch berikutnya.</EmptyState>
                )}
              </div>
              <aside className="rise" style={{ animationDelay: "80ms" }}>
                <SectionHead kicker="Terkini" title="Berita Terbaru" right={<Link href="/cari" className="font-mono text-xs hover:text-primary" data-testid="link-all-latest">Semua</Link>} />
                {data.latest.length === 0 ? <EmptyState title="Belum ada berita terbaru" /> : (
                  <div>{data.latest.slice(0, 6).map((a) => <RowCard key={a.id} a={a} compact />)}</div>
                )}
              </aside>
            </section>

            {/* Featured */}
            <section className="mt-14">
              <SectionHead kicker="Dipilih Redaksi" title="Pilihan Redaksi" />
              {data.featured.length === 0 ? <EmptyState title="Belum ada pilihan redaksi" /> : (
                <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-4">{data.featured.map((a) => <TileCard key={a.id} a={a} />)}</div>
              )}
            </section>

            {/* PKB-PUB band */}
            <section className="blueprint mt-14 grid gap-6 p-6 text-white md:grid-cols-[1fr_auto] md:items-center md:p-10">
              <div>
                <p className="kicker text-accent">PKB-PUB Kontekstual</p>
                <h2 className="mt-2 font-display text-3xl font-bold md:text-4xl">Berita yang relevan untuk pengembangan keprofesian Anda.</h2>
                <p className="mt-2 max-w-2xl text-white/70">Dua jalur terpisah: PKB ASDAMKINDO (SKK Jenjang 7-9) dan PUB ASPEKINDO (BUJK). Materi bacaan konteks, bukan bukti pemenuhan resmi.</p>
              </div>
              <Link href="/pkb-pub" data-testid="link-pkb-pub-band" className="inline-flex items-center gap-2 bg-accent px-5 py-3 font-semibold text-accent-foreground">Buka PKB-PUB <ArrowRight className="h-4 w-4" /></Link>
            </section>

            {/* Batches detail */}
            <section className="mt-14">
              <SectionHead kicker="Edisi Hari Ini" title="Empat Batch Harian" />
              <div className="grid gap-8 md:grid-cols-2">
                {data.batches.map((b) => (
                  <div key={b.slot} id={`batch-${b.slot}`} className="scroll-mt-6">
                    <div className="mb-3 flex items-center justify-between bg-foreground px-3 py-2 text-background">
                      <span className="font-display text-lg font-bold">{b.label} &middot; {b.timeWib}</span>
                      <span className="font-mono text-[11px] uppercase">{b.publishedCount}/{b.targetCount} tayang &middot; {b.scheduledCount} terjadwal</span>
                    </div>
                    {b.articles.length === 0 ? (
                      <p className="border border-dashed p-4 text-sm text-muted-foreground">{b.statusLabel}. Belum ada artikel tayang di batch ini.</p>
                    ) : b.articles.map((a) => <RowCard key={a.id} a={a} compact />)}
                  </div>
                ))}
              </div>
            </section>

            {/* Categories & regions */}
            <section className="mt-14 grid gap-10 md:grid-cols-2">
              <div>
                <SectionHead kicker="Rubrik" title="Kategori" />
                <div className="divide-y border-y">
                  {data.categories.map((c) => (
                    <Link key={c.slug} href={`/kategori/${c.slug}`} className="group flex items-center justify-between py-3" data-testid={`link-cat-list-${c.slug}`}>
                      <div><p className="font-semibold group-hover:text-primary">{c.name}</p><p className="text-xs text-muted-foreground">{c.description}</p></div>
                      <span className="font-mono text-sm tabular-nums">{c.articleCount}</span>
                    </Link>
                  ))}
                </div>
              </div>
              <div>
                <SectionHead kicker="Prioritas" title="Wilayah" />
                <div className="grid grid-cols-2 gap-2">
                  {data.regions.map((r) => (
                    <Link key={r.slug} href={`/wilayah/${r.slug}`} className="group border p-3 hover:border-primary hover:bg-card" data-testid={`link-region-list-${r.slug}`}>
                      <p className="font-display text-lg font-bold group-hover:text-primary">{r.name}</p>
                      <p className="text-xs text-muted-foreground">{r.provinceNote}</p>
                      <p className="mt-1 font-mono text-[11px]">{r.articleCount} artikel</p>
                    </Link>
                  ))}
                </div>
                <Link href="/pipeline" className="mt-5 inline-flex items-center gap-1 text-sm font-semibold text-primary hover:underline" data-testid="link-redaksi">Cara kerja redaksi kami <ArrowRight className="h-3.5 w-3.5" /></Link>
              </div>
            </section>
          </>
        )}
      </div>
    </PublicLayout>
  );
}
