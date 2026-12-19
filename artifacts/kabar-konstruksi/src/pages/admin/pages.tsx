import { useEffect, useState } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { ExternalLink, Save } from "lucide-react";
import { useListAdminPages, getListAdminPagesQueryKey, useUpdateAdminPage, useGetAdminConfig, getGetAdminConfigQueryKey } from "@workspace/api-client-react";
import { AdminLayout, Btn, Field, inputCls, Panel } from "@/components/admin/admin-layout";
import { ErrorState } from "@/components/site/common";
import { Skeleton } from "@/components/ui/skeleton";
import { useToast } from "@/hooks/use-toast";
import { errData, formatWib } from "@/lib/format";
import { cn } from "@/lib/utils";

export default function AdminPagesPage() {
  const qc = useQueryClient();
  const { toast } = useToast();
  const pages = useListAdminPages({ query: { queryKey: getListAdminPagesQueryKey() } });
  const config = useGetAdminConfig({ query: { queryKey: getGetAdminConfigQueryKey() } });
  const update = useUpdateAdminPage();
  const [slug, setSlug] = useState("");
  const [title, setTitle] = useState("");
  const [subtitle, setSubtitle] = useState("");
  const [content, setContent] = useState("");

  useEffect(() => { if (!slug && pages.data?.length) setSlug(pages.data[0].slug); }, [pages.data, slug]);
  useEffect(() => {
    const p = pages.data?.find((x) => x.slug === slug);
    if (p) { setTitle(p.title); setSubtitle(p.subtitle); setContent(p.content); }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [slug]);
  const current = pages.data?.find((x) => x.slug === slug);

  const save = () => update.mutate({ slug, data: { title, subtitle, content } }, {
    onSuccess: () => { toast({ title: "Halaman disimpan" }); qc.invalidateQueries({ queryKey: getListAdminPagesQueryKey() }); },
    onError: (e) => toast({ title: "Gagal menyimpan", description: errData(e).error, variant: "destructive" }),
  });

  const c = config.data;
  return (
    <AdminLayout title="Halaman Statis & Konfigurasi">
      <div className="grid gap-6 xl:grid-cols-[220px_minmax(0,1fr)_320px]">
        <div className="space-y-1">
          {pages.isLoading ? [0, 1, 2, 3, 4].map((i) => <Skeleton key={i} className="h-10 rounded-none" />) : pages.isError ? <ErrorState onRetry={() => pages.refetch()} /> : pages.data?.map((p) => (
            <button key={p.slug} onClick={() => setSlug(p.slug)} data-testid={`button-page-${p.slug}`} className={cn("block w-full border px-3 py-2 text-left text-sm", slug === p.slug ? "border-primary bg-primary text-primary-foreground" : "bg-card hover:border-primary")}>
              <span className="font-semibold">{p.title}</span><span className="block font-mono text-[10px] opacity-70">/halaman/{p.slug}</span>
            </button>
          ))}
        </div>
        <div>
          {current ? (
            <Panel title={`Edit /halaman/${slug}`} right={<a href={`/halaman/${slug}`} target="_blank" className="inline-flex items-center gap-1 text-xs text-primary">Lihat <ExternalLink className="h-3 w-3" /></a>}>
              <div className="space-y-3">
                <Field label="Judul"><input className={inputCls} value={title} onChange={(e) => setTitle(e.target.value)} data-testid="input-page-title" /></Field>
                <Field label="Subjudul"><input className={inputCls} value={subtitle} onChange={(e) => setSubtitle(e.target.value)} data-testid="input-page-subtitle" /></Field>
                <Field label="Konten" hint="Teks biasa atau HTML dasar."><textarea rows={18} className={inputCls + " font-mono text-xs"} value={content} onChange={(e) => setContent(e.target.value)} data-testid="input-page-content" /></Field>
                {slug === "tentang" && <p className="border-l-4 border-accent bg-muted/50 p-2 text-xs">Blok "Didukung oleh ASPEKINDO &amp; ASDAMKINDO" beserta kepanjangan dan pernyataan independensi selalu ditampilkan otomatis di halaman Tentang.</p>}
                <div className="flex items-center justify-between"><span className="font-mono text-[11px] text-muted-foreground">Diperbarui {formatWib(current.updatedAt)}</span><Btn onClick={save} disabled={update.isPending || !title.trim() || !content.trim()} data-testid="button-save-page"><Save className="h-4 w-4" /> Simpan</Btn></div>
              </div>
            </Panel>
          ) : !pages.isLoading && <p className="text-sm text-muted-foreground">Pilih halaman untuk diedit.</p>}
        </div>
        <Panel title="Konfigurasi situs">
          {config.isLoading ? <Skeleton className="h-40 rounded-none" /> : config.isError || !c ? <ErrorState onRetry={() => config.refetch()} /> : (
            <dl className="space-y-3 text-sm" data-testid="box-config">
              <div><dt className="font-mono text-[10px] uppercase text-muted-foreground">SITE_URL</dt><dd className="break-all font-mono">{c.siteUrl || "-"}</dd></div>
              <div><dt className="font-mono text-[10px] uppercase text-muted-foreground">Canonical host</dt><dd className="break-all font-mono">{c.canonicalHost || "-"}</dd></div>
              <div><dt className="font-mono text-[10px] uppercase text-muted-foreground">Host alternatif</dt><dd className="font-mono text-xs">{c.alternateHosts.length ? c.alternateHosts.join(", ") : "-"}</dd></div>
              <div><dt className="font-mono text-[10px] uppercase text-muted-foreground">Data contoh</dt><dd>{c.sampleArticlesEnabled ? "Ditampilkan" : "Disembunyikan"} &middot; {c.sampleArticlesCount} artikel</dd></div>
              <div><dt className="font-mono text-[10px] uppercase text-muted-foreground">Autentikasi</dt><dd className={c.authConfigured ? "text-[hsl(160_55%_28%)]" : "text-destructive"}>{c.authConfigured ? "Terkonfigurasi" : "Belum terkonfigurasi"}</dd></div>
              <div className="border-t pt-3"><dt className="font-mono text-[10px] uppercase text-muted-foreground">Baris dukungan</dt><dd className="font-semibold">{c.supporterLine}</dd><dd className="text-xs">{c.aspekindoFull}</dd><dd className="text-xs">{c.asdamkindoFull}</dd></div>
              <div className="border-t pt-3 font-mono text-xs">
                <dt className="text-[10px] uppercase text-muted-foreground">SEO</dt>
                <dd><a href="/api/sitemap.xml" target="_blank" className="text-primary">/api/sitemap.xml</a></dd>
                <dd><a href="/api/robots.txt" target="_blank" className="text-primary">/api/robots.txt</a></dd>
                <dd><a href="/api/rss.xml" target="_blank" className="text-primary">/api/rss.xml</a></dd>
              </div>
            </dl>
          )}
        </Panel>
      </div>
    </AdminLayout>
  );
}
