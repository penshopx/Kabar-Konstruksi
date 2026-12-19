import { useEffect, useState } from "react";
import { useParams } from "wouter";
import { useGetPublicHome, useListPublicArticles, getListPublicArticlesQueryKey } from "@workspace/api-client-react";
import { PublicLayout } from "@/components/site/public-layout";
import { RowCard } from "@/components/site/article-card";
import { EmptyState, ErrorState, ListSkeleton } from "@/components/site/common";
import { applySeo } from "@/lib/seo";

const LIMIT = 12;

export default function ListingPage({ kind }: { kind: "kategori" | "wilayah" }) {
  const { slug = "" } = useParams<{ slug: string }>();
  const [page, setPage] = useState(1);
  useEffect(() => setPage(1), [slug]);
  const home = useGetPublicHome();
  const params = { ...(kind === "kategori" ? { category: slug } : { region: slug }), page, limit: LIMIT };
  const { data, isLoading, isError, refetch } = useListPublicArticles(params, { query: { queryKey: getListPublicArticlesQueryKey(params) } });

  const cat = home.data?.categories.find((c) => c.slug === slug);
  const reg = home.data?.regions.find((r) => r.slug === slug);
  const title = kind === "kategori" ? cat?.name ?? slug : reg?.name ?? slug;
  const desc = kind === "kategori" ? cat?.description : reg?.provinceNote;

  useEffect(() => {
    applySeo({ title: `${title} — KabarKonstruksi`, description: desc || `Berita ${kind} ${title} di KabarKonstruksi.` });
  }, [title, desc, kind]);

  const totalPages = data ? Math.max(1, Math.ceil(data.total / data.limit)) : 1;

  return (
    <PublicLayout>
      <div className="mx-auto max-w-5xl px-4 py-10">
        <p className="kicker text-accent">{kind === "kategori" ? "Kategori" : "Wilayah Prioritas"}</p>
        <h1 className="mt-1 font-display text-4xl font-extrabold md:text-5xl" data-testid="text-listing-title">{title}</h1>
        {desc && <p className="mt-2 max-w-2xl text-muted-foreground">{desc}</p>}
        <div className="rule-double mt-6 pt-6">
          {isLoading ? <ListSkeleton rows={5} /> : isError || !data ? <ErrorState onRetry={() => refetch()} /> : data.items.length === 0 ? (
            <EmptyState title="Belum ada artikel tayang">Redaksi belum menayangkan artikel di {kind === "kategori" ? "kategori" : "wilayah"} ini. Artikel baru terbit pada batch Pagi, Siang, Sore, dan Malam WIB.</EmptyState>
          ) : (
            <>
              <p className="mb-4 font-mono text-xs text-muted-foreground">{data.total} artikel</p>
              {data.items.map((a) => <RowCard key={a.id} a={a} />)}
              {totalPages > 1 && (
                <div className="mt-6 flex items-center justify-between">
                  <button disabled={page <= 1} onClick={() => setPage((p) => p - 1)} className="border px-4 py-2 text-sm disabled:opacity-40" data-testid="button-prev-page">Sebelumnya</button>
                  <span className="font-mono text-xs">Halaman {page} dari {totalPages}</span>
                  <button disabled={page >= totalPages} onClick={() => setPage((p) => p + 1)} className="border px-4 py-2 text-sm disabled:opacity-40" data-testid="button-next-page">Berikutnya</button>
                </div>
              )}
            </>
          )}
        </div>
      </div>
    </PublicLayout>
  );
}
