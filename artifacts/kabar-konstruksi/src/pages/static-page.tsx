import { useEffect, useMemo } from "react";
import { Link, useParams } from "wouter";
import { useGetPublicPage, getGetPublicPageQueryKey } from "@workspace/api-client-react";
import { PublicLayout, SupportBlock } from "@/components/site/public-layout";
import { EmptyState, ErrorState, ListSkeleton } from "@/components/site/common";
import { errStatus, formatWib, sanitizeHtml } from "@/lib/format";
import { applySeo } from "@/lib/seo";

export default function StaticPage() {
  const { slug = "" } = useParams<{ slug: string }>();
  const { data, isLoading, isError, error, refetch } = useGetPublicPage(slug, { query: { enabled: !!slug, queryKey: getGetPublicPageQueryKey(slug) } });
  const html = useMemo(() => (data ? sanitizeHtml(data.content) : ""), [data]);
  useEffect(() => { if (data) applySeo({ title: `${data.title} — KabarKonstruksi`, description: data.subtitle || data.title }); }, [data]);

  return (
    <PublicLayout>
      <div className="mx-auto max-w-3xl px-4 py-12">
        {isLoading ? <ListSkeleton rows={3} /> : isError || !data ? (
          errStatus(error) === 404 ? <EmptyState title="Halaman tidak ditemukan"><Link href="/" className="text-primary underline">Kembali ke beranda</Link></EmptyState> : <ErrorState onRetry={() => refetch()} />
        ) : (
          <article className="rise">
            <p className="kicker text-accent">Halaman Redaksi</p>
            <h1 className="font-display text-4xl font-extrabold md:text-5xl" data-testid="text-page-title">{data.title}</h1>
            {data.subtitle && <p className="mt-3 font-display text-xl text-muted-foreground">{data.subtitle}</p>}
            <p className="mt-4 border-b pb-4 font-mono text-[11px] text-muted-foreground">Diperbarui {formatWib(data.updatedAt)}</p>
            <div className="article-body mt-8 font-display text-[1.12rem] leading-[1.75]" dangerouslySetInnerHTML={{ __html: html }} />
            {slug === "tentang" && <div className="mt-10"><SupportBlock tone="light" /></div>}
          </article>
        )}
      </div>
    </PublicLayout>
  );
}
