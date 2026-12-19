import { Link } from "wouter";
import { AlertOctagon, Clock, Plus } from "lucide-react";
import { useGetAdminDashboard, getGetAdminDashboardQueryKey } from "@workspace/api-client-react";
import { AdminLayout, Panel } from "@/components/admin/admin-layout";
import { ErrorState, SampleBadge, StatusBadge } from "@/components/site/common";
import { Skeleton } from "@/components/ui/skeleton";
import { BATCH_LABEL, formatWib, STATUS_LABEL } from "@/lib/format";

export default function AdminDashboardPage() {
  const { data, isLoading, isError, refetch } = useGetAdminDashboard({ query: { queryKey: getGetAdminDashboardQueryKey() } });
  return (
    <AdminLayout title="Dashboard Redaksi" actions={<Link href="/admin/artikel/baru" className="inline-flex items-center gap-1.5 bg-primary px-3 py-1.5 text-sm font-semibold text-primary-foreground" data-testid="link-new-article"><Plus className="h-4 w-4" /> Artikel Baru</Link>}>
      {isLoading ? <div className="grid gap-4 md:grid-cols-4">{[0, 1, 2, 3].map((i) => <Skeleton key={i} className="h-28 rounded-none" />)}</div> : isError || !data ? <ErrorState onRetry={() => refetch()} /> : (
        <div className="space-y-6">
          <div className="grid grid-cols-2 gap-3 lg:grid-cols-5">
            {[
              ["Total artikel", data.totalArticles, ""],
              ["Menunggu persetujuan", data.pendingApprovalCount, "text-[hsl(35_80%_35%)]"],
              ["Hold", data.holdCount, "text-destructive"],
              ["Data contoh", data.sampleCount, "text-accent"],
            ].map(([l, v, c]) => (
              <div key={l as string} className="border bg-card p-4">
                <p className="font-mono text-[10px] uppercase tracking-wider text-muted-foreground">{l}</p>
                <p className={`mt-1 font-display text-4xl font-extrabold tabular-nums ${c}`}>{v}</p>
              </div>
            ))}
            <div className="col-span-2 bg-sidebar p-4 text-sidebar-foreground lg:col-span-1" data-testid="box-next-batch">
              <p className="flex items-center gap-1 font-mono text-[10px] uppercase tracking-wider text-sidebar-foreground/60"><Clock className="h-3 w-3" /> Batch berikutnya</p>
              <p className="mt-1 font-display text-2xl font-bold">{data.nextBatchLabel}</p>
              <p className="font-mono text-sm text-sidebar-primary">{data.nextBatchTimeWib}</p>
            </div>
          </div>

          <div className="flex flex-wrap gap-2">
            {data.statusCounts.map((s) => (
              <Link key={s.status} href={`/admin/artikel?status=${s.status}`} className="flex items-center gap-2 border bg-card px-2.5 py-1.5 hover:border-primary" data-testid={`link-status-${s.status}`}>
                <StatusBadge status={s.status} /><span className="font-mono text-sm font-bold tabular-nums">{s.count}</span>
              </Link>
            ))}
          </div>

          <Panel title="Status 4 batch harian">
            <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
              {data.batchStats.map((b) => (
                <div key={b.slot} className="border-t-4 border-primary bg-background p-3">
                  <div className="flex justify-between"><span className="font-semibold">{b.label}</span><span className="font-mono text-xs">{b.timeWib}</span></div>
                  <p className="mt-1 font-display text-3xl font-extrabold tabular-nums">{b.tayangCount}<span className="text-base text-muted-foreground">/{b.targetCount} tayang</span></p>
                  <div className="mt-2 h-1.5 bg-muted"><div className="h-full bg-primary" style={{ width: `${Math.min(100, (b.tayangCount / Math.max(1, b.targetCount)) * 100)}%` }} /></div>
                  <p className="mt-2 font-mono text-[11px] text-muted-foreground">{b.totalCount} total &middot; {b.pendingApprovalCount} menunggu &middot; <span className="text-destructive">{b.holdCount} hold</span></p>
                </div>
              ))}
            </div>
          </Panel>

          <div className="grid gap-6 xl:grid-cols-2">
            <Panel title={`Antrean menunggu persetujuan (${data.pendingArticles.length})`} right={<Link href="/admin/artikel?status=menunggu_persetujuan" className="text-xs text-primary hover:underline">Kelola</Link>}>
              {data.pendingArticles.length === 0 ? <p className="text-sm text-muted-foreground">Antrean kosong. Semua artikel sudah diputuskan.</p> : (
                <ul className="divide-y">{data.pendingArticles.map((a) => (
                  <li key={a.id}><Link href={`/admin/artikel/${a.id}`} className="flex items-start justify-between gap-3 py-2.5 hover:text-primary" data-testid={`link-pending-${a.id}`}>
                    <div><p className="text-sm font-semibold leading-snug">{a.title}</p><p className="mt-0.5 font-mono text-[10.5px] text-muted-foreground">{BATCH_LABEL[a.batchSlot] ?? a.batchSlot} &middot; {a.regionSlug}</p></div>
                    <SampleBadge show={a.isSample} />
                  </Link></li>
                ))}</ul>
              )}
            </Panel>
            <Panel title={`Daftar Hold (${data.holdArticles.length})`}>
              {data.holdArticles.length === 0 ? <p className="text-sm text-muted-foreground">Tidak ada artikel yang ditahan.</p> : (
                <ul className="space-y-3">{data.holdArticles.map((a) => (
                  <li key={a.id} className="border-l-4 border-destructive bg-[hsl(4_70%_97%)] p-3">
                    <Link href={`/admin/artikel/${a.id}`} className="flex items-start justify-between gap-2 text-sm font-semibold hover:underline" data-testid={`link-hold-${a.id}`}><span>{a.title}</span><SampleBadge show={a.isSample} /></Link>
                    <ul className="mt-1.5 space-y-0.5 text-xs text-destructive">{a.holdReasons.map((r, i) => <li key={i} className="flex gap-1.5"><AlertOctagon className="mt-0.5 h-3 w-3 shrink-0" />{r}</li>)}</ul>
                  </li>
                ))}</ul>
              )}
            </Panel>
          </div>

          <Panel title="Riwayat keputusan terbaru">
            {data.recentDecisions.length === 0 ? <p className="text-sm text-muted-foreground">Belum ada keputusan redaksi.</p> : (
              <div className="overflow-x-auto"><table className="w-full text-sm">
                <thead><tr className="border-b text-left font-mono text-[10px] uppercase text-muted-foreground"><th className="py-1.5 pr-3">Waktu</th><th className="pr-3">Artikel</th><th className="pr-3">Perubahan</th><th className="pr-3">Oleh</th><th>Catatan</th></tr></thead>
                <tbody>{data.recentDecisions.map((d) => (
                  <tr key={d.id} className="border-b align-top">
                    <td className="whitespace-nowrap py-2 pr-3 font-mono text-[11px]">{formatWib(d.decidedAt)}</td>
                    <td className="pr-3"><Link href={`/admin/artikel/${d.articleId}`} className="hover:text-primary">{d.articleTitle ?? `#${d.articleId}`}</Link></td>
                    <td className="whitespace-nowrap pr-3 text-xs">{STATUS_LABEL[d.previousStatus] ?? d.previousStatus} &rarr; <StatusBadge status={d.newStatus} /></td>
                    <td className="pr-3 text-xs">{d.decidedBy} ({d.decidedRole})</td>
                    <td className="text-xs text-muted-foreground">{d.notes || "-"}</td>
                  </tr>
                ))}</tbody>
              </table></div>
            )}
          </Panel>
        </div>
      )}
    </AdminLayout>
  );
}
