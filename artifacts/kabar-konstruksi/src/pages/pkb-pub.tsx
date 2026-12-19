import { useEffect, useState } from "react";
import { ArrowUpRight, ShieldAlert } from "lucide-react";
import { useGetPublicPkbPub, getGetPublicPkbPubQueryKey } from "@workspace/api-client-react";
import type { PublicArticleSummary } from "@workspace/api-client-react";
import { PublicLayout } from "@/components/site/public-layout";
import { RowCard } from "@/components/site/article-card";
import { ErrorState, ListSkeleton } from "@/components/site/common";
import { applySeo } from "@/lib/seo";
import { cn } from "@/lib/utils";

function Track({ code, title, sub, items, tone }: { code: string; title: string; sub: string; items: PublicArticleSummary[]; tone: "blue" | "orange" }) {
  return (
    <section data-testid={`track-${code}`} className={cn("border-t-[6px] bg-card p-5", tone === "blue" ? "border-primary" : "border-accent")}>
      <p className="kicker text-muted-foreground">Jalur {code.toUpperCase()}</p>
      <h2 className="font-display text-2xl font-bold">{title}</h2>
      <p className="mb-5 text-sm text-muted-foreground">{sub}</p>
      {items.length === 0 ? <p className="border border-dashed p-4 text-sm text-muted-foreground">Belum ada artikel tayang di jalur ini untuk filter wilayah yang dipilih.</p> : items.map((a) => <RowCard key={a.id} a={a} compact />)}
    </section>
  );
}

export default function PkbPubPage() {
  const [region, setRegion] = useState("");
  const params = region ? { region } : undefined;
  const { data, isLoading, isError, refetch } = useGetPublicPkbPub(params, { query: { queryKey: getGetPublicPkbPubQueryKey(params) } });
  useEffect(() => applySeo({ title: "PKB-PUB Kontekstual — KabarKonstruksi", description: "Berita kontekstual untuk jalur PKB ASDAMKINDO (SKK Jenjang 7-9) dan PUB ASPEKINDO (BUJK)." }), []);

  return (
    <PublicLayout>
      <div className="blueprint text-white">
        <div className="mx-auto max-w-7xl px-4 py-12">
          <p className="kicker text-accent">PKB-PUB Kontekstual</p>
          <h1 className="mt-2 max-w-3xl font-display text-4xl font-extrabold leading-tight md:text-5xl">Bacaan konteks untuk dua jalur yang berbeda. Tidak dicampur.</h1>
        </div>
      </div>
      <div className="mx-auto max-w-7xl px-4 py-8">
        <div className="border-2 border-destructive bg-[hsl(4_70%_97%)] p-5" data-testid="box-guardrails">
          <p className="flex items-center gap-2 font-semibold text-destructive"><ShieldAlert className="h-5 w-5" /> Batasan Penting</p>
          {isLoading ? <p className="mt-2 text-sm">Memuat ketentuan...</p> : (
            <ul className="mt-3 space-y-2 text-sm">
              {(data?.guardrails ?? []).map((g, i) => <li key={i} className="flex gap-2"><span className="font-mono text-xs text-destructive">{String(i + 1).padStart(2, "0")}</span>{g}</li>)}
            </ul>
          )}
        </div>

        <div className="mt-6 flex flex-wrap items-center gap-2" data-testid="filter-region">
          <span className="kicker mr-2 text-muted-foreground">Wilayah</span>
          <button onClick={() => setRegion("")} className={cn("border px-3 py-1 text-sm", !region && "border-foreground bg-foreground text-background")} data-testid="button-region-all">Semua</button>
          {data?.regions.map((r) => (
            <button key={r.slug} onClick={() => setRegion(r.slug)} className={cn("border px-3 py-1 text-sm", region === r.slug && "border-foreground bg-foreground text-background")} data-testid={`button-region-${r.slug}`}>{r.name}</button>
          ))}
        </div>

        <div className="mt-8">
          {isLoading ? <ListSkeleton /> : isError || !data ? <ErrorState onRetry={() => refetch()} /> : (
            <>
              <div className="grid gap-8 lg:grid-cols-2">
                <Track code="pkb" title="PKB ASDAMKINDO (SKK Jenjang 7-9)" sub="Pengembangan Keprofesian Berkelanjutan untuk tenaga kerja konstruksi bersertifikat SKK jenjang 7 sampai 9." items={data.pkbArticles} tone="blue" />
                <Track code="pub" title="PUB ASPEKINDO (BUJK)" sub="Pengembangan Usaha Berkelanjutan untuk Badan Usaha Jasa Konstruksi." items={data.pubArticles} tone="orange" />
              </div>
              <section className="mt-12 border-2 border-dashed border-muted-foreground/40 bg-muted/50 p-6" data-testid="section-gustafta-products">
                <p className="kicker text-muted-foreground">Tautan Terkait Gustafta &middot; Non-editorial</p>
                <p className="mt-1 text-sm text-muted-foreground">Produk pembelajaran pihak ketiga. Tidak ada jaminan kelulusan; sertifikat kursus adalah sertifikat penyelesaian kursus, bukan bukti pemenuhan resmi.</p>
                {data.products.length === 0 ? <p className="mt-4 text-sm">Belum ada produk aktif.</p> : (
                  <div className="mt-5 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
                    {data.products.map((p) => (
                      <a key={p.id} href={p.targetUrl} target="_blank" rel="noopener noreferrer sponsored" className="group border bg-card p-4 hover:border-primary" data-testid={`link-product-${p.id}`}>
                        <p className="font-mono text-[10px] uppercase text-muted-foreground">{p.categoryTag}</p>
                        <p className="mt-1 font-semibold group-hover:text-primary">{p.name}</p>
                        <p className="mt-1 text-sm text-muted-foreground">{p.shortDescription}</p>
                        <span className="mt-2 inline-flex items-center gap-1 text-xs font-semibold text-primary">Buka <ArrowUpRight className="h-3 w-3" /></span>
                      </a>
                    ))}
                  </div>
                )}
              </section>
            </>
          )}
        </div>
      </div>
    </PublicLayout>
  );
}
