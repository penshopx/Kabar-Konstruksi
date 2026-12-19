import { useEffect, useState } from "react";
import { useSearch } from "wouter";
import { Search } from "lucide-react";
import { useGetPublicHome, useListPublicArticles, getListPublicArticlesQueryKey } from "@workspace/api-client-react";
import { PublicLayout } from "@/components/site/public-layout";
import { RowCard } from "@/components/site/article-card";
import { EmptyState, ErrorState, ListSkeleton } from "@/components/site/common";
import { BATCHES } from "@/lib/format";
import { applySeo } from "@/lib/seo";

const sel = "w-full border border-input bg-card px-3 py-2 text-sm outline-none focus:border-primary";

export default function SearchPage() {
  const qs = new URLSearchParams(useSearch());
  const [text, setText] = useState(qs.get("q") ?? "");
  const [search, setSearch] = useState(qs.get("q") ?? "");
  const [category, setCategory] = useState("");
  const [region, setRegion] = useState("");
  const [batch, setBatch] = useState("");
  const [page, setPage] = useState(1);
  const home = useGetPublicHome();

  useEffect(() => {
    const t = setTimeout(() => { setSearch(text.trim()); setPage(1); }, 350);
    return () => clearTimeout(t);
  }, [text]);
  useEffect(() => applySeo({ title: "Cari Berita — KabarKonstruksi", description: "Cari artikel KabarKonstruksi berdasarkan kata kunci, kategori, wilayah, dan batch." }), []);

  const params = {
    ...(search ? { search } : {}),
    ...(category ? { category } : {}),
    ...(region ? { region } : {}),
    ...(batch ? { batch } : {}),
    page,
    limit: 15,
  };
  const { data, isLoading, isError, refetch } = useListPublicArticles(params, { query: { queryKey: getListPublicArticlesQueryKey(params) } });
  const totalPages = data ? Math.max(1, Math.ceil(data.total / data.limit)) : 1;

  return (
    <PublicLayout>
      <div className="mx-auto max-w-5xl px-4 py-10">
        <p className="kicker text-accent">Arsip</p>
        <h1 className="font-display text-4xl font-extrabold">Cari Berita</h1>
        <div className="mt-6 flex items-center border-b-2 border-foreground">
          <Search className="h-5 w-5" />
          <input autoFocus value={text} onChange={(e) => setText(e.target.value)} placeholder="Ketik kata kunci: tender, SKK, BUJK, jalan tol..." className="flex-1 bg-transparent px-3 py-3 font-display text-xl outline-none" data-testid="input-search" />
        </div>
        <div className="mt-4 grid gap-3 sm:grid-cols-3">
          <select className={sel} value={category} onChange={(e) => { setCategory(e.target.value); setPage(1); }} data-testid="select-category">
            <option value="">Semua kategori</option>
            {home.data?.categories.map((c) => <option key={c.slug} value={c.slug}>{c.name}</option>)}
          </select>
          <select className={sel} value={region} onChange={(e) => { setRegion(e.target.value); setPage(1); }} data-testid="select-region">
            <option value="">Semua wilayah</option>
            {home.data?.regions.map((r) => <option key={r.slug} value={r.slug}>{r.name}</option>)}
          </select>
          <select className={sel} value={batch} onChange={(e) => { setBatch(e.target.value); setPage(1); }} data-testid="select-batch">
            <option value="">Semua batch</option>
            {BATCHES.map((b) => <option key={b.slot} value={b.slot}>{b.label} {b.time} WIB</option>)}
          </select>
        </div>
        <div className="mt-8">
          {isLoading ? <ListSkeleton rows={5} /> : isError || !data ? <ErrorState onRetry={() => refetch()} /> : data.items.length === 0 ? (
            <EmptyState title="Tidak ada hasil">Coba kata kunci lain atau longgarkan filter kategori, wilayah, dan batch.</EmptyState>
          ) : (
            <>
              <p className="mb-4 font-mono text-xs text-muted-foreground" data-testid="text-result-count">{data.total} hasil</p>
              {data.items.map((a) => <RowCard key={a.id} a={a} />)}
              {totalPages > 1 && (
                <div className="mt-6 flex items-center justify-between">
                  <button disabled={page <= 1} onClick={() => setPage((p) => p - 1)} className="border px-4 py-2 text-sm disabled:opacity-40">Sebelumnya</button>
                  <span className="font-mono text-xs">Halaman {page} dari {totalPages}</span>
                  <button disabled={page >= totalPages} onClick={() => setPage((p) => p + 1)} className="border px-4 py-2 text-sm disabled:opacity-40">Berikutnya</button>
                </div>
              )}
            </>
          )}
        </div>
      </div>
    </PublicLayout>
  );
}
