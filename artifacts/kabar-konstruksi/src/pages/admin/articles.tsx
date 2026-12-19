import { useMemo, useState } from "react";
import { Link, useSearch } from "wouter";
import { useQueryClient } from "@tanstack/react-query";
import { Download, Eye, EyeOff, Plus, Sprout, Trash2, Upload } from "lucide-react";
import {
  useListAdminArticles, getListAdminArticlesQueryKey, useSubmitBatchDecision, useImportAdminArticles,
  useExportAdminArticles, getExportAdminArticlesQueryKey, useSeedSampleArticles, useManageSampleArticles,
  useDeleteAdminArticle, useGetPublicHome, getGetAdminDashboardQueryKey,
} from "@workspace/api-client-react";
import type { BatchDecisionResult, ArticleImportResult, BatchDecisionInputDecision, SampleManageInputAction } from "@workspace/api-client-react";
import { AdminLayout, Btn, Field, inputCls, Panel } from "@/components/admin/admin-layout";
import { CopyButton, EmptyState, ErrorState, SampleBadge, StatusBadge } from "@/components/site/common";
import { Skeleton } from "@/components/ui/skeleton";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle } from "@/components/ui/alert-dialog";
import { useToast } from "@/hooks/use-toast";
import { BATCHES, BATCH_LABEL, errData, formatWib, STATUS_LABEL } from "@/lib/format";

const JSON_EXAMPLE = `[
  {
    "title": "Kementerian PU Umumkan Paket Tender Preservasi Jalan Riau",
    "summary": "Ringkasan singkat 1-2 kalimat.",
    "content": "Isi artikel lengkap...",
    "categorySlug": "tender-proyek",
    "regionSlug": "pekanbaru",
    "batchSlot": "pagi",
    "readerProblem": "Kontraktor perlu tahu jadwal tender.",
    "verifiedFacts": "Fakta 1\\nFakta 2",
    "sourceName": "LPSE Kementerian PU",
    "sourceUrl": "https://lpse.pu.go.id",
    "practicalImpact": "Dampak praktis bagi BUJK.",
    "nextSteps": "Periksa dokumen pemilihan.",
    "pkbPubTrack": "pub"
  }
]`;
const CSV_EXAMPLE = `title,summary,content,categorySlug,regionSlug,batchSlot,sourceName,sourceUrl,pkbPubTrack
"Judul artikel","Ringkasan","Isi artikel","tender-proyek","pekanbaru","pagi","LPSE Kementerian PU","https://lpse.pu.go.id","pub"`;

export default function AdminArticlesPage() {
  const qs = new URLSearchParams(useSearch());
  const qc = useQueryClient();
  const { toast } = useToast();
  const [status, setStatus] = useState(qs.get("status") ?? "");
  const [batch, setBatch] = useState("");
  const [region, setRegion] = useState("");
  const [search, setSearch] = useState("");
  const [includeSamples, setIncludeSamples] = useState(true);
  const [selected, setSelected] = useState<number[]>([]);
  const [decision, setDecision] = useState<BatchDecisionInputDecision>("tayang");
  const [batchNotes, setBatchNotes] = useState("");
  const [batchResult, setBatchResult] = useState<BatchDecisionResult | null>(null);
  const [importOpen, setImportOpen] = useState(false);
  const [format, setFormat] = useState<"json" | "csv">("json");
  const [payload, setPayload] = useState("");
  const [importResult, setImportResult] = useState<ArticleImportResult | null>(null);
  const [delId, setDelId] = useState<number | null>(null);
  const [sampleConfirm, setSampleConfirm] = useState<SampleManageInputAction | null>(null);

  const params = { ...(status ? { status } : {}), ...(batch ? { batch } : {}), ...(region ? { region } : {}), ...(search ? { search } : {}), includeSamples };
  const list = useListAdminArticles(params, { query: { queryKey: getListAdminArticlesQueryKey(params) } });
  const home = useGetPublicHome();
  const batchDecision = useSubmitBatchDecision();
  const importer = useImportAdminArticles();
  const exporter = useExportAdminArticles({ query: { enabled: false, queryKey: getExportAdminArticlesQueryKey() } });
  const seed = useSeedSampleArticles();
  const manage = useManageSampleArticles();
  const del = useDeleteAdminArticle();

  const items = useMemo(() => list.data ?? [], [list.data]);
  const refresh = () => {
    qc.invalidateQueries({ queryKey: ["/api/admin/articles"] });
    qc.invalidateQueries({ queryKey: getListAdminArticlesQueryKey() });
    qc.invalidateQueries({ queryKey: getGetAdminDashboardQueryKey() });
  };
  const toggle = (id: number) => setSelected((s) => (s.includes(id) ? s.filter((x) => x !== id) : [...s, id]));
  const allSel = items.length > 0 && items.every((a) => selected.includes(a.id));

  const runBatch = () => {
    batchDecision.mutate({ data: { articleIds: selected, decision, notes: batchNotes || undefined } }, {
      onSuccess: (r) => { setBatchResult(r); setSelected([]); refresh(); toast({ title: `${r.updatedIds.length} artikel diperbarui`, description: r.skipped.length ? `${r.skipped.length} dilewati` : undefined }); },
      onError: (e) => toast({ title: "Keputusan massal gagal", description: errData(e).error, variant: "destructive" }),
    });
  };

  const doExport = async () => {
    const r = await exporter.refetch();
    if (!r.data) { toast({ title: "Ekspor gagal", variant: "destructive" }); return; }
    const blob = new Blob([JSON.stringify(r.data, null, 2)], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `kabarkonstruksi-artikel-${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const doImport = () => {
    importer.mutate({ data: { format, payload } }, {
      onSuccess: (r) => { setImportResult(r); refresh(); },
      onError: (e) => setImportResult({ importedCount: 0, pendingCount: 0, holdCount: 0, errors: [errData(e).error ?? "Impor gagal."] }),
    });
  };

  const doSample = (action: SampleManageInputAction) => {
    manage.mutate({ data: { action } }, {
      onSuccess: (r) => { toast({ title: r.message, description: `${r.affectedCount} artikel terpengaruh` }); refresh(); },
      onError: (e) => toast({ title: "Gagal", description: errData(e).error, variant: "destructive" }),
    });
  };

  return (
    <AdminLayout
      title="Manajemen Artikel"
      actions={<>
        <Btn variant="outline" onClick={() => { setImportOpen(true); setImportResult(null); }} data-testid="button-open-import"><Upload className="h-4 w-4" /> Impor</Btn>
        <Btn variant="outline" onClick={doExport} disabled={exporter.isFetching} data-testid="button-export"><Download className="h-4 w-4" /> {exporter.isFetching ? "Mengekspor..." : "Ekspor JSON"}</Btn>
        <Link href="/admin/artikel/baru" className="inline-flex items-center gap-1.5 bg-primary px-3 py-1.5 text-sm font-semibold text-primary-foreground" data-testid="link-new-article"><Plus className="h-4 w-4" /> Artikel Baru</Link>
      </>}
    >
      <div className="space-y-5">
        <Panel title="Kontrol data contoh">
          <div className="flex flex-wrap items-center gap-2">
            <Btn variant="accent" disabled={seed.isPending} onClick={() => seed.mutate(undefined, { onSuccess: (r) => { toast({ title: r.message, description: `${r.affectedCount} artikel` }); refresh(); }, onError: (e) => toast({ title: "Gagal", description: errData(e).error, variant: "destructive" }) })} data-testid="button-seed-samples"><Sprout className="h-4 w-4" /> Isi 20 artikel contoh</Btn>
            <Btn variant="outline" disabled={manage.isPending} onClick={() => doSample("hide")} data-testid="button-hide-samples"><EyeOff className="h-4 w-4" /> Sembunyikan contoh</Btn>
            <Btn variant="outline" disabled={manage.isPending} onClick={() => doSample("show")} data-testid="button-show-samples"><Eye className="h-4 w-4" /> Tampilkan contoh</Btn>
            <Btn variant="danger" disabled={manage.isPending} onClick={() => setSampleConfirm("delete")} data-testid="button-delete-samples"><Trash2 className="h-4 w-4" /> Hapus semua contoh</Btn>
            <p className="w-full text-xs text-muted-foreground">Pengisian bersifat idempoten (tidak menggandakan). Hapus semua data contoh sebelum peluncuran publik.</p>
          </div>
        </Panel>

        <div className="grid gap-2 sm:grid-cols-2 lg:grid-cols-6">
          <input className={inputCls + " lg:col-span-2"} placeholder="Cari judul..." value={search} onChange={(e) => setSearch(e.target.value)} data-testid="input-admin-search" />
          <select className={inputCls} value={status} onChange={(e) => setStatus(e.target.value)} data-testid="select-status">
            <option value="">Semua status</option>
            {Object.entries(STATUS_LABEL).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
          </select>
          <select className={inputCls} value={batch} onChange={(e) => setBatch(e.target.value)} data-testid="select-batch">
            <option value="">Semua batch</option>
            {BATCHES.map((b) => <option key={b.slot} value={b.slot}>{b.label} {b.time}</option>)}
          </select>
          <select className={inputCls} value={region} onChange={(e) => setRegion(e.target.value)} data-testid="select-region">
            <option value="">Semua wilayah</option>
            {home.data?.regions.map((r) => <option key={r.slug} value={r.slug}>{r.name}</option>)}
          </select>
          <label className="flex items-center gap-2 text-sm"><input type="checkbox" checked={includeSamples} onChange={(e) => setIncludeSamples(e.target.checked)} data-testid="checkbox-include-samples" /> Sertakan contoh</label>
        </div>

        {selected.length > 0 && (
          <div className="sticky top-12 z-10 flex flex-wrap items-center gap-2 border-2 border-primary bg-secondary p-3 md:top-0 rise" data-testid="bar-batch-decision">
            <span className="font-mono text-xs font-bold">{selected.length} dipilih</span>
            <select className={inputCls + " w-auto"} value={decision} onChange={(e) => setDecision(e.target.value as BatchDecisionInputDecision)} data-testid="select-batch-decision">
              <option value="tayang">Tayang</option><option value="pending">Pending</option><option value="revisi">Revisi</option><option value="tolak">Tolak</option>
            </select>
            <input className={inputCls + " min-w-[12rem] flex-1"} placeholder="Catatan keputusan (opsional)" value={batchNotes} onChange={(e) => setBatchNotes(e.target.value)} data-testid="input-batch-notes" />
            <Btn onClick={runBatch} disabled={batchDecision.isPending} data-testid="button-apply-batch">{batchDecision.isPending ? "Memproses..." : "Terapkan"}</Btn>
            <Btn variant="ghost" onClick={() => setSelected([])}>Batal</Btn>
            <p className="w-full text-[11px] text-muted-foreground">Artikel berstatus Hold tidak pernah dilewati oleh keputusan massal; harus ditinjau satu per satu.</p>
          </div>
        )}

        {batchResult && (
          <div className="border bg-card p-4 text-sm" data-testid="box-batch-result">
            <div className="flex justify-between"><p className="font-semibold">Hasil keputusan massal</p><button onClick={() => setBatchResult(null)} className="text-xs text-muted-foreground">Tutup</button></div>
            <p className="mt-1">Diperbarui: <strong>{batchResult.updatedIds.length}</strong> {batchResult.updatedIds.length > 0 && <span className="font-mono text-xs text-muted-foreground">(ID {batchResult.updatedIds.join(", ")})</span>}</p>
            {batchResult.skipped.length > 0 && (
              <ul className="mt-2 space-y-1 border-l-4 border-destructive pl-3">{batchResult.skipped.map((s) => <li key={s.id}><strong>#{s.id} {s.title}</strong> — <span className="text-destructive">{s.reason}</span></li>)}</ul>
            )}
          </div>
        )}

        {list.isLoading ? <div className="space-y-2">{[0, 1, 2, 3, 4].map((i) => <Skeleton key={i} className="h-12 rounded-none" />)}</div> : list.isError ? <ErrorState onRetry={() => list.refetch()} /> : items.length === 0 ? (
          <EmptyState title="Belum ada artikel">Buat artikel baru, impor JSON/CSV, atau isi 20 artikel contoh untuk mencoba alur redaksi.</EmptyState>
        ) : (
          <div className="overflow-x-auto border bg-card">
            <table className="w-full text-sm">
              <thead className="bg-muted/50"><tr className="text-left font-mono text-[10px] uppercase tracking-wider text-muted-foreground">
                <th className="w-8 p-2.5"><input type="checkbox" checked={allSel} onChange={() => setSelected(allSel ? [] : items.map((a) => a.id))} data-testid="checkbox-select-all" /></th>
                <th className="p-2.5">Judul</th><th className="p-2.5">Status</th><th className="p-2.5">Batch</th><th className="p-2.5">Wilayah</th><th className="p-2.5">Jadwal</th><th className="p-2.5" />
              </tr></thead>
              <tbody>
                {items.map((a) => (
                  <tr key={a.id} className={`border-t align-top hover:bg-muted/30 ${a.status === "hold" ? "bg-[hsl(4_70%_98%)]" : ""}`} data-testid={`row-article-${a.id}`}>
                    <td className="p-2.5"><input type="checkbox" checked={selected.includes(a.id)} onChange={() => toggle(a.id)} data-testid={`checkbox-article-${a.id}`} /></td>
                    <td className="max-w-md p-2.5">
                      <Link href={`/admin/artikel/${a.id}`} className="font-semibold leading-snug hover:text-primary">{a.title}</Link>
                      <div className="mt-1 flex flex-wrap gap-1"><SampleBadge show={a.isSample} />{a.isFeatured && <span className="border px-1 font-mono text-[10px]">PILIHAN</span>}</div>
                      {a.status === "hold" && a.holdReasons.length > 0 && <p className="mt-1 text-xs text-destructive">Hold: {a.holdReasons.join("; ")}</p>}
                    </td>
                    <td className="p-2.5"><StatusBadge status={a.status} /></td>
                    <td className="whitespace-nowrap p-2.5 font-mono text-xs">{BATCH_LABEL[a.batchSlot] ?? a.batchSlot}</td>
                    <td className="p-2.5 text-xs">{a.regionSlug}</td>
                    <td className="whitespace-nowrap p-2.5 font-mono text-[11px]">{formatWib(a.scheduledAt)}</td>
                    <td className="p-2.5"><div className="flex gap-1">
                      <Link href={`/admin/artikel/${a.id}`} className="border px-2 py-1 text-xs hover:border-primary" data-testid={`link-edit-${a.id}`}>Buka</Link>
                      <button onClick={() => setDelId(a.id)} className="border px-2 py-1 text-xs text-destructive hover:border-destructive" data-testid={`button-delete-${a.id}`} aria-label="Hapus"><Trash2 className="h-3.5 w-3.5" /></button>
                    </div></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      <Dialog open={importOpen} onOpenChange={setImportOpen}>
        <DialogContent className="max-h-[90dvh] max-w-3xl overflow-y-auto rounded-none">
          <DialogHeader><DialogTitle className="font-display text-2xl">Impor artikel JSON / CSV</DialogTitle></DialogHeader>
          <p className="border-l-4 border-accent bg-[hsl(28_92%_52%/0.08)] p-3 text-sm">Artikel hasil impor selalu masuk ke <strong>Menunggu Persetujuan</strong> atau <strong>Hold</strong>. Impor tidak pernah menayangkan artikel secara otomatis.</p>
          <div className="flex gap-2">
            {(["json", "csv"] as const).map((f) => <Btn key={f} variant={format === f ? "primary" : "outline"} onClick={() => setFormat(f)} data-testid={`button-format-${f}`}>{f.toUpperCase()}</Btn>)}
          </div>
          <div className="border bg-muted/40 p-3">
            <div className="mb-2 flex items-center justify-between"><span className="font-mono text-[10px] uppercase">Contoh {format.toUpperCase()}</span><CopyButton text={format === "json" ? JSON_EXAMPLE : CSV_EXAMPLE} testId="button-copy-example" /></div>
            <pre className="max-h-48 overflow-auto font-mono text-[11px]">{format === "json" ? JSON_EXAMPLE : CSV_EXAMPLE}</pre>
          </div>
          <Field label={`Tempel data ${format.toUpperCase()}`}><textarea className={inputCls + " h-48 font-mono text-xs"} value={payload} onChange={(e) => setPayload(e.target.value)} data-testid="input-import-payload" /></Field>
          {importResult && (
            <div className="border p-3 text-sm" data-testid="box-import-result">
              <p>Diimpor: <strong>{importResult.importedCount}</strong> &middot; Menunggu persetujuan: <strong>{importResult.pendingCount}</strong> &middot; Hold: <strong className="text-destructive">{importResult.holdCount}</strong></p>
              {importResult.errors.length > 0 && <ul className="mt-2 list-disc pl-5 text-destructive">{importResult.errors.map((e, i) => <li key={i}>{e}</li>)}</ul>}
            </div>
          )}
          <div className="flex justify-end gap-2"><Btn variant="outline" onClick={() => setImportOpen(false)}>Tutup</Btn><Btn onClick={doImport} disabled={!payload.trim() || importer.isPending} data-testid="button-submit-import">{importer.isPending ? "Mengimpor..." : "Impor"}</Btn></div>
        </DialogContent>
      </Dialog>

      <AlertDialog open={delId !== null} onOpenChange={(o) => !o && setDelId(null)}>
        <AlertDialogContent className="rounded-none">
          <AlertDialogHeader><AlertDialogTitle>Hapus artikel ini?</AlertDialogTitle><AlertDialogDescription>Artikel dan riwayatnya akan dihapus permanen.</AlertDialogDescription></AlertDialogHeader>
          <AlertDialogFooter><AlertDialogCancel className="rounded-none">Batal</AlertDialogCancel><AlertDialogAction className="rounded-none bg-destructive" data-testid="button-confirm-delete" onClick={() => delId !== null && del.mutate({ id: delId }, { onSuccess: () => { toast({ title: "Artikel dihapus" }); refresh(); setDelId(null); }, onError: (e) => toast({ title: "Gagal menghapus", description: errData(e).error, variant: "destructive" }) })}>Hapus</AlertDialogAction></AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      <AlertDialog open={sampleConfirm !== null} onOpenChange={(o) => !o && setSampleConfirm(null)}>
        <AlertDialogContent className="rounded-none">
          <AlertDialogHeader><AlertDialogTitle>Hapus semua artikel contoh?</AlertDialogTitle><AlertDialogDescription>Semua artikel bertanda CONTOH/PROTOTIPE akan dihapus permanen. Lakukan ini sebelum peluncuran publik.</AlertDialogDescription></AlertDialogHeader>
          <AlertDialogFooter><AlertDialogCancel className="rounded-none">Batal</AlertDialogCancel><AlertDialogAction className="rounded-none bg-destructive" data-testid="button-confirm-delete-samples" onClick={() => { doSample("delete"); setSampleConfirm(null); }}>Hapus semua</AlertDialogAction></AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </AdminLayout>
  );
}
