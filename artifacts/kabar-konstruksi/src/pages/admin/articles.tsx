import { useEffect, useMemo, useState } from "react";
import { Link, useSearch } from "wouter";
import { useQueryClient } from "@tanstack/react-query";
import { AlertTriangle, CheckCircle2, Columns2, Download, ExternalLink, Eye, EyeOff, Plus, Sprout, Table2, Trash2, Upload } from "lucide-react";
import {
  useListAdminArticles, getListAdminArticlesQueryKey, useSubmitBatchDecision, useImportAdminArticles,
  useExportAdminArticles, getExportAdminArticlesQueryKey, useSeedSampleArticles, useManageSampleArticles,
  useDeleteAdminArticle, useGetPublicHome, getGetAdminDashboardQueryKey, useSubmitEditorialDecision,
} from "@workspace/api-client-react";
import type {
  BatchDecisionResult,
  ArticleImportResult,
  BatchDecisionInputDecision,
  SampleManageInputAction,
  EditorialDecisionInputDecision,
} from "@workspace/api-client-react";
import { AdminLayout, Btn, Field, inputCls, Panel } from "@/components/admin/admin-layout";
import { CopyButton, EmptyState, ErrorState, SampleBadge, StatusBadge } from "@/components/site/common";
import { Skeleton } from "@/components/ui/skeleton";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle } from "@/components/ui/alert-dialog";
import { useToast } from "@/hooks/use-toast";
import { BATCHES, BATCH_LABEL, errData, formatWib, STATUS_LABEL } from "@/lib/format";

const JSON_EXAMPLE = `[
  {
    "title": "Panduan Kesiapan Dokumen Penawaran Paket Jalan Koridor Riau",
    "summary": "Ringkasan singkat 1-2 kalimat mengenai poin kepatuhan dokumen penawaran.",
    "content": "<p>Isi artikel lengkap minimal 40 karakter menjelaskan masalah pembaca, fakta terverifikasi, dan langkah praktis.</p>",
    "categorySlug": "tender-proyek",
    "regionSlug": "pekanbaru",
    "batchSlot": "pagi",
    "readerProblem": "Kontraktor perlu memastikan sinkronisasi dokumen SBU, SKK, dan RKK sebelum unggah penawaran.",
    "verifiedFacts": "Pengadaan pekerjaan konstruksi terpusat melalui SPSE v5 INAPROC.",
    "sourceName": "SPSE INAPROC (v5 Terpusat)",
    "sourceUrl": "https://spse.inaproc.id",
    "coverImageCredit": "Dokumentasi Redaksi KabarKonstruksi",
    "coverImageLicense": "Lisensi Internal",
    "practicalImpact": "Mengurangi risiko gugur administrasi pada tahap evaluasi awal.",
    "nextSteps": "Periksa kesesuaian subklasifikasi SBU dan masa aktif SKK personel.",
    "pkbPubTrack": "pub"
  }
]`;
const CSV_EXAMPLE = `title,summary,content,categorySlug,regionSlug,batchSlot,sourceName,sourceUrl,coverImageCredit,coverImageLicense,pkbPubTrack
"Panduan Kesiapan Tender Pekanbaru","Ringkasan kesiapan dokumen penawaran","<p>Isi artikel lengkap minimal 40 karakter untuk panduan kesiapan dokumen tender di Pekanbaru.</p>","tender-proyek","pekanbaru","pagi","SPSE INAPROC","https://spse.inaproc.id","Dokumentasi Redaksi","Lisensi Internal","pub"`;

export default function AdminArticlesPage() {
  const qs = new URLSearchParams(useSearch());
  const qc = useQueryClient();
  const { toast } = useToast();
  const [viewMode, setViewMode] = useState<"queue" | "table">("queue");
  const [status, setStatus] = useState(qs.get("status") ?? "");
  const [batch, setBatch] = useState("");
  const [region, setRegion] = useState("");
  const [search, setSearch] = useState("");
  const [onlyHold, setOnlyHold] = useState(qs.get("status") === "hold");
  const [includeSamples, setIncludeSamples] = useState(true);
  const [selected, setSelected] = useState<number[]>([]);
  const [activeId, setActiveId] = useState<number | null>(null);
  const [quickNotes, setQuickNotes] = useState("");
  const [humanReviewed, setHumanReviewed] = useState(false);
  const [quickErr, setQuickErr] = useState<{ error?: string; missingFields?: string[]; holdReasons?: string[] } | null>(null);
  const [decision, setDecision] = useState<BatchDecisionInputDecision>("tayang");
  const [batchNotes, setBatchNotes] = useState("");
  const [batchResult, setBatchResult] = useState<BatchDecisionResult | null>(null);
  const [importOpen, setImportOpen] = useState(false);
  const [format, setFormat] = useState<"json" | "csv">("json");
  const [payload, setPayload] = useState("");
  const [importResult, setImportResult] = useState<ArticleImportResult | null>(null);
  const [delId, setDelId] = useState<number | null>(null);
  const [sampleConfirm, setSampleConfirm] = useState<SampleManageInputAction | null>(null);

  const effectiveStatus = onlyHold ? "hold" : status;
  const params = {
    ...(effectiveStatus ? { status: effectiveStatus } : {}),
    ...(batch ? { batch } : {}),
    ...(region ? { region } : {}),
    ...(search ? { search } : {}),
    includeSamples,
  };
  const list = useListAdminArticles(params, { query: { queryKey: getListAdminArticlesQueryKey(params) } });
  const allForCounts = useListAdminArticles({ includeSamples }, { query: { queryKey: getListAdminArticlesQueryKey({ includeSamples }) } });
  const home = useGetPublicHome();
  const batchDecision = useSubmitBatchDecision();
  const singleDecision = useSubmitEditorialDecision();
  const importer = useImportAdminArticles();
  const exporter = useExportAdminArticles({ query: { enabled: false, queryKey: getExportAdminArticlesQueryKey() } });
  const seed = useSeedSampleArticles();
  const manage = useManageSampleArticles();
  const del = useDeleteAdminArticle();

  const items = useMemo(() => list.data ?? [], [list.data]);
  const activeArticle = useMemo(
    () => items.find((a) => a.id === activeId) ?? items[0] ?? null,
    [items, activeId],
  );

  useEffect(() => {
    setHumanReviewed(false);
    setQuickErr(null);
    setQuickNotes("");
  }, [activeArticle?.id]);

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

  const runQuickDecision = (target: EditorialDecisionInputDecision) => {
    if (!activeArticle) return;
    setQuickErr(null);
    singleDecision.mutate(
      {
        id: activeArticle.id,
        data: {
          decision: target,
          notes: quickNotes || undefined,
          humanReviewed: activeArticle.status === "hold" ? humanReviewed : undefined,
        },
      },
      {
        onSuccess: () => {
          toast({ title: `Keputusan tersimpan: ${STATUS_LABEL[target] ?? target}`, description: activeArticle.title });
          setQuickNotes("");
          setHumanReviewed(false);
          refresh();
        },
        onError: (e) => {
          const d = errData(e);
          setQuickErr(d);
          toast({ title: "Keputusan ditolak", description: d.error, variant: "destructive" });
        },
      },
    );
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

  const allCounts = allForCounts.data ?? [];

  return (
    <AdminLayout
      title="Antrean Persetujuan & Artikel"
      actions={<>
        <div className="flex border border-foreground/30">
          <button
            type="button"
            onClick={() => setViewMode("queue")}
            className={`inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-semibold ${viewMode === "queue" ? "bg-foreground text-background" : "bg-card hover:bg-muted"}`}
            data-testid="button-view-queue"
          >
            <Columns2 className="h-3.5 w-3.5" /> Antrean
          </button>
          <button
            type="button"
            onClick={() => setViewMode("table")}
            className={`inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-semibold ${viewMode === "table" ? "bg-foreground text-background" : "bg-card hover:bg-muted"}`}
            data-testid="button-view-table"
          >
            <Table2 className="h-3.5 w-3.5" /> Tabel
          </button>
        </div>
        <Btn variant="outline" onClick={() => { setImportOpen(true); setImportResult(null); }} data-testid="button-open-import"><Upload className="h-4 w-4" /> Impor</Btn>
        <Btn variant="outline" onClick={doExport} disabled={exporter.isFetching} data-testid="button-export"><Download className="h-4 w-4" /> {exporter.isFetching ? "Mengekspor..." : "Ekspor JSON"}</Btn>
        <Link href="/admin/artikel/baru" className="inline-flex items-center gap-1.5 bg-primary px-3 py-1.5 text-sm font-semibold text-primary-foreground" data-testid="link-new-article"><Plus className="h-4 w-4" /> Artikel Baru</Link>
      </>}
    >
      <div className="space-y-5">
        {/* 4 Batch Tabs (aligned with approval queue prototype) */}
        <div className="grid grid-cols-2 gap-2 lg:grid-cols-5" data-testid="tabs-batch-queue">
          <button
            type="button"
            onClick={() => setBatch("")}
            className={`border p-3 text-left transition ${batch === "" ? "border-foreground bg-foreground text-background" : "border-foreground/25 bg-card hover:border-primary"}`}
          >
            <div className="flex items-center justify-between font-mono text-[11px] uppercase">
              <span>Semua Batch</span>
              <span>{allCounts.length}</span>
            </div>
            <p className="mt-1 font-display text-lg font-bold">4 Batch Harian</p>
            <p className={`text-[11px] ${batch === "" ? "text-background/75" : "text-muted-foreground"}`}>
              {allCounts.filter((a) => a.status === "menunggu_persetujuan").length} menunggu &middot; {allCounts.filter((a) => a.status === "hold").length} hold
            </p>
          </button>
          {BATCHES.map((b) => {
            const inB = allCounts.filter((a) => a.batchSlot === b.slot);
            const wait = inB.filter((a) => a.status === "menunggu_persetujuan").length;
            const pub = inB.filter((a) => a.status === "tayang").length;
            const hold = inB.filter((a) => a.status === "hold").length;
            const active = batch === b.slot;
            return (
              <button
                key={b.slot}
                type="button"
                onClick={() => setBatch(b.slot)}
                data-testid={`tab-batch-${b.slot}`}
                className={`border p-3 text-left transition ${active ? "border-foreground bg-foreground text-background" : "border-foreground/25 bg-card hover:border-primary"}`}
              >
                <div className="flex items-center justify-between font-mono text-[11px] uppercase">
                  <span>{b.label}</span>
                  <span>{pub}/5 tayang</span>
                </div>
                <p className="mt-1 font-display text-lg font-bold">{b.time} WIB</p>
                <p className={`text-[11px] ${active ? "text-background/75" : "text-muted-foreground"}`}>
                  {wait} menunggu &middot; {hold} hold
                </p>
              </button>
            );
          })}
        </div>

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
          <input className={inputCls + " lg:col-span-2"} placeholder="Cari judul, ringkasan, slug..." value={search} onChange={(e) => setSearch(e.target.value)} data-testid="input-admin-search" />
          <select className={inputCls} value={effectiveStatus} onChange={(e) => { setOnlyHold(e.target.value === "hold"); setStatus(e.target.value); }} data-testid="select-status">
            <option value="">Semua status</option>
            {Object.entries(STATUS_LABEL).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
          </select>
          <select className={inputCls} value={region} onChange={(e) => setRegion(e.target.value)} data-testid="select-region">
            <option value="">Semua wilayah</option>
            {home.data?.regions.map((r) => <option key={r.slug} value={r.slug}>{r.name}</option>)}
          </select>
          <button
            type="button"
            onClick={() => setOnlyHold((v) => !v)}
            data-testid="button-only-hold"
            className={`inline-flex items-center justify-center gap-1.5 border px-3 py-1.5 text-xs font-semibold ${onlyHold ? "border-destructive bg-destructive text-destructive-foreground" : "border-foreground/30 bg-card hover:border-destructive"}`}
          >
            <AlertTriangle className="h-3.5 w-3.5" /> Hanya Hold
          </button>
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

        {list.isLoading ? <div className="space-y-2">{[0, 1, 2, 3, 4].map((i) => <Skeleton key={i} className="h-16 rounded-none" />)}</div> : list.isError ? <ErrorState onRetry={() => list.refetch()} /> : items.length === 0 ? (
          <EmptyState title="Belum ada artikel yang cocok">Longgarkan filter, pindah tab batch, buat artikel baru, atau impor JSON/CSV.</EmptyState>
        ) : viewMode === "queue" ? (
          <div className="grid gap-5 lg:grid-cols-[1.1fr_0.9fr] items-start" data-testid="split-approval-queue">
            {/* Left column: queue cards */}
            <div className="space-y-2.5">
              <div className="flex items-center justify-between border-b pb-2 text-xs text-muted-foreground">
                <label className="flex items-center gap-2 font-medium text-foreground">
                  <input type="checkbox" checked={allSel} onChange={() => setSelected(allSel ? [] : items.map((a) => a.id))} data-testid="checkbox-select-all" />
                  Pilih semua ({items.length}) untuk keputusan massal
                </label>
                <span className="font-mono text-[11px]">Klik kartu untuk panel bukti</span>
              </div>
              {items.map((a) => {
                const isSelected = activeArticle?.id === a.id;
                return (
                  <div
                    key={a.id}
                    onClick={() => setActiveId(a.id)}
                    data-testid={`queue-card-${a.id}`}
                    className={`cursor-pointer border p-4 transition ${isSelected ? "border-2 border-primary bg-card shadow-sm" : "border-foreground/20 bg-card hover:border-foreground/50"} ${a.status === "hold" ? "border-l-4 border-l-destructive" : ""}`}
                  >
                    <div className="flex flex-wrap items-center gap-1.5">
                      <input
                        type="checkbox"
                        checked={selected.includes(a.id)}
                        onClick={(e) => e.stopPropagation()}
                        onChange={() => toggle(a.id)}
                        data-testid={`checkbox-article-${a.id}`}
                      />
                      <StatusBadge status={a.status} />
                      <SampleBadge show={a.isSample} />
                      <span className="border px-1.5 py-0.5 font-mono text-[10px] uppercase">{BATCH_LABEL[a.batchSlot] ?? a.batchSlot}</span>
                      <span className="font-mono text-[10px] uppercase text-muted-foreground">{a.regionSlug}</span>
                    </div>
                    <h3 className="mt-2 font-display text-lg font-bold leading-snug">{a.title}</h3>
                    <p className="mt-1 line-clamp-2 text-xs text-muted-foreground">{a.summary}</p>
                    <div className="mt-2 flex flex-wrap items-center justify-between gap-2 font-mono text-[11px] text-muted-foreground">
                      <span>Sumber: {a.sourceName ?? "Belum diisi"}</span>
                      <span>{formatWib(a.scheduledAt)}</span>
                    </div>
                    {a.status === "hold" && a.holdReasons.length > 0 && (
                      <p className="mt-2 border-l-2 border-destructive pl-2 text-xs font-medium text-destructive">Hold: {a.holdReasons.join("; ")}</p>
                    )}
                  </div>
                );
              })}
            </div>

            {/* Right sticky panel: Evidence & Quick Decision */}
            {activeArticle && (
              <aside className="sticky top-4 space-y-4 border-2 border-foreground bg-card p-5" data-testid="panel-quick-evidence">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex flex-wrap items-center gap-1.5">
                    <StatusBadge status={activeArticle.status} />
                    <SampleBadge show={activeArticle.isSample} />
                    <span className="font-mono text-[11px] text-muted-foreground">#{activeArticle.id}</span>
                  </div>
                  <Link href={`/admin/artikel/${activeArticle.id}`} className="inline-flex items-center gap-1 border border-foreground/30 px-2.5 py-1 text-xs font-semibold hover:border-primary hover:text-primary" data-testid="link-open-full-editor">
                    Buka Editor &amp; Medsos <ExternalLink className="h-3 w-3" />
                  </Link>
                </div>

                <div>
                  <p className="font-mono text-[11px] uppercase text-muted-foreground">{activeArticle.categorySlug} &middot; {activeArticle.regionSlug} &middot; {BATCH_LABEL[activeArticle.batchSlot] ?? activeArticle.batchSlot}</p>
                  <h2 className="mt-1 font-display text-2xl font-bold leading-tight">{activeArticle.title}</h2>
                  <p className="mt-2 text-sm text-muted-foreground">{activeArticle.summary}</p>
                </div>

                {activeArticle.status === "hold" && (
                  <div className="border-l-4 border-destructive bg-[hsl(4_70%_96%)] p-3 text-xs text-destructive">
                    <p className="font-bold uppercase">Artikel Ditahan (Hold) — Wajib Dibaca Manusia</p>
                    <ul className="mt-1 list-disc pl-4 space-y-0.5">
                      {(activeArticle.holdReasons.length ? activeArticle.holdReasons : ["Ditahan oleh aturan redaksi."]).map((r, i) => <li key={i}>{r}</li>)}
                    </ul>
                  </div>
                )}

                <div className="border bg-muted/30 p-3 text-xs space-y-1.5">
                  <p className="kicker text-primary">Panel Bukti &amp; Syarat Tayang</p>
                  <p><strong>Sumber:</strong> {activeArticle.sourceName ?? <span className="text-destructive">Belum diisi (wajib)</span>}</p>
                  {activeArticle.sourceUrl && <p className="break-all"><strong>Tautan:</strong> <a href={activeArticle.sourceUrl} target="_blank" rel="noopener noreferrer" className="text-primary underline">{activeArticle.sourceUrl}</a></p>}
                  <p><strong>Kredit gambar:</strong> {activeArticle.coverImageCredit ?? <span className="text-destructive">Belum diisi (wajib)</span>}</p>
                  <p><strong>Lisensi gambar:</strong> {activeArticle.coverImageLicense ?? <span className="text-destructive">Belum diisi (wajib)</span>}</p>
                  <p><strong>Fakta terverifikasi:</strong> {activeArticle.verifiedFacts || "Belum diisi"}</p>
                  <div className="flex flex-wrap gap-2 pt-1 font-mono text-[10px]">
                    <span className={`inline-flex items-center gap-1 px-1.5 py-0.5 ${activeArticle.sourceName ? "bg-[hsl(150_55%_92%)] text-[hsl(150_60%_24%)]" : "bg-destructive/15 text-destructive"}`}>
                      <CheckCircle2 className="h-3 w-3" /> Sumber
                    </span>
                    <span className={`inline-flex items-center gap-1 px-1.5 py-0.5 ${activeArticle.coverImageCredit && activeArticle.coverImageLicense ? "bg-[hsl(150_55%_92%)] text-[hsl(150_60%_24%)]" : "bg-destructive/15 text-destructive"}`}>
                      <CheckCircle2 className="h-3 w-3" /> Kredit &amp; Lisensi
                    </span>
                    <span className={`inline-flex items-center gap-1 px-1.5 py-0.5 ${activeArticle.content.length >= 40 ? "bg-[hsl(150_55%_92%)] text-[hsl(150_60%_24%)]" : "bg-destructive/15 text-destructive"}`}>
                      <CheckCircle2 className="h-3 w-3" /> Isi &ge; 40 karakter
                    </span>
                  </div>
                </div>

                {activeArticle.status === "hold" && (
                  <label className="flex items-start gap-2 border border-destructive/40 bg-card p-2.5 text-xs">
                    <input
                      type="checkbox"
                      checked={humanReviewed}
                      onChange={(e) => setHumanReviewed(e.target.checked)}
                      className="mt-0.5"
                      data-testid="checkbox-quick-human-reviewed"
                    />
                    <span>Saya telah membaca naskah dan memverifikasi sumber/lisensi secara langsung sebagai manusia.</span>
                  </label>
                )}

                <Field label="Catatan keputusan redaksi">
                  <textarea
                    className={inputCls + " h-16 text-xs"}
                    placeholder="Tulis alasan keputusan (tersimpan di riwayat audit database)..."
                    value={quickNotes}
                    onChange={(e) => setQuickNotes(e.target.value)}
                    data-testid="input-quick-decision-notes"
                  />
                </Field>

                {quickErr && (
                  <div className="border-l-4 border-destructive bg-[hsl(4_70%_96%)] p-2.5 text-xs text-destructive" data-testid="box-quick-error">
                    <p className="font-semibold">{quickErr.error}</p>
                    {quickErr.missingFields && quickErr.missingFields.length > 0 && (
                      <p className="mt-1">Field kurang: {quickErr.missingFields.join(", ")}</p>
                    )}
                  </div>
                )}

                <div className="grid grid-cols-2 gap-2">
                  <Btn
                    variant="primary"
                    disabled={singleDecision.isPending || (activeArticle.status === "hold" && !humanReviewed)}
                    onClick={() => runQuickDecision("tayang")}
                    data-testid="button-quick-tayang"
                  >
                    Tayang
                  </Btn>
                  <Btn variant="outline" disabled={singleDecision.isPending} onClick={() => runQuickDecision("pending")} data-testid="button-quick-pending">
                    Pending
                  </Btn>
                  <Btn variant="outline" disabled={singleDecision.isPending} onClick={() => runQuickDecision("revisi")} data-testid="button-quick-revisi">
                    Revisi
                  </Btn>
                  <Btn variant="danger" disabled={singleDecision.isPending} onClick={() => runQuickDecision("tolak")} data-testid="button-quick-tolak">
                    Tolak
                  </Btn>
                </div>
              </aside>
            )}
          </div>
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
