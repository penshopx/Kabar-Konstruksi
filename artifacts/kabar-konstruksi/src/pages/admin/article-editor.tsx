import { useEffect, useRef, useState, type ReactNode } from "react";
import { Link, useLocation, useParams } from "wouter";
import { useQueryClient } from "@tanstack/react-query";
import { AlertOctagon, ArrowLeft, CheckCircle2, ExternalLink, Save, XCircle } from "lucide-react";
import {
  useGetAdminArticle, getGetAdminArticleQueryKey, useCreateAdminArticle, useUpdateAdminArticle,
  useSubmitEditorialDecision, useListAdminProducts, getListAdminProductsQueryKey, useListAdminSources,
  getListAdminSourcesQueryKey, useGetPublicHome, useGetAdminConfig, getGetAdminConfigQueryKey, getGetAdminDashboardQueryKey,
} from "@workspace/api-client-react";
import type { AdminArticle, ArticleInput, EditorialDecisionInputDecision, ArticleInputBatchSlot, ArticleInputPkbPubTrack } from "@workspace/api-client-react";
import { AdminLayout, Btn, Field, inputCls, Panel } from "@/components/admin/admin-layout";
import { CopyButton, ErrorState, SampleBadge, StatusBadge } from "@/components/site/common";
import { Skeleton } from "@/components/ui/skeleton";
import { useToast } from "@/hooks/use-toast";
import { BATCHES, errData, formatWib, STATUS_LABEL, TRACK_LABEL, type ApiErrData } from "@/lib/format";
import { cn } from "@/lib/utils";

type F = {
  title: string; slug: string; summary: string; content: string; categorySlug: string; regionSlug: string;
  batchSlot: ArticleInputBatchSlot; scheduledAt: string; authorName: string; coverImageUrl: string; coverImageCredit: string;
  coverImageLicense: string; readerProblem: string; verifiedFacts: string; sourceName: string; sourceUrl: string; sourceId: string;
  verificationStatus: string; practicalImpact: string; nextSteps: string; relatedProductId: string; ctaText: string; ctaUrl: string;
  sourceDate: string; holdRisk: string; wordCount: string;
  socialCaptionFb: string; socialCaptionIg: string; socialHashtags: string; socialSuggestedTime: string;
  pkbPubTrack: ArticleInputPkbPubTrack; pkbPubNote: string; holdReasons: string; isFeatured: boolean; isSample: boolean;
};

const EMPTY: F = {
  title: "", slug: "", summary: "", content: "", categorySlug: "", regionSlug: "", batchSlot: "pagi", scheduledAt: "", authorName: "Redaksi KabarKonstruksi",
  coverImageUrl: "", coverImageCredit: "", coverImageLicense: "", readerProblem: "", verifiedFacts: "", sourceName: "", sourceUrl: "", sourceId: "",
  verificationStatus: "belum_diverifikasi", practicalImpact: "", nextSteps: "", relatedProductId: "", ctaText: "", ctaUrl: "",
  socialCaptionFb: "", socialCaptionIg: "", socialHashtags: "", socialSuggestedTime: "", pkbPubTrack: "none", pkbPubNote: "", holdReasons: "", isFeatured: false, isSample: false,
  sourceDate: "", holdRisk: "", wordCount: "",
};

function toLocalInput(iso?: string | null) {
  if (!iso) return "";
  const d = new Date(iso);
  if (isNaN(d.getTime())) return "";
  const wib = new Date(d.getTime() + 7 * 3600 * 1000);
  return wib.toISOString().slice(0, 16);
}
function fromLocalInput(v: string) {
  return v ? new Date(`${v}:00+07:00`).toISOString() : undefined;
}

function fromArticle(a: AdminArticle): F {
  return {
    title: a.title, slug: a.slug, summary: a.summary, content: a.content, categorySlug: a.categorySlug, regionSlug: a.regionSlug,
    batchSlot: (a.batchSlot as ArticleInputBatchSlot) ?? "pagi", scheduledAt: toLocalInput(a.scheduledAt), authorName: a.authorName,
    coverImageUrl: a.coverImageUrl ?? "", coverImageCredit: a.coverImageCredit ?? "", coverImageLicense: a.coverImageLicense ?? "",
    readerProblem: a.readerProblem ?? "", verifiedFacts: a.verifiedFacts ?? "", sourceName: a.sourceName ?? "", sourceUrl: a.sourceUrl ?? "",
    sourceDate: a.sourceDate ?? "", holdRisk: a.holdRisk ?? "", wordCount: a.wordCount == null ? "" : String(a.wordCount),
    sourceId: a.sourceId != null ? String(a.sourceId) : "", verificationStatus: a.verificationStatus, practicalImpact: a.practicalImpact ?? "",
    nextSteps: a.nextSteps ?? "", relatedProductId: a.relatedProductId != null ? String(a.relatedProductId) : "", ctaText: a.ctaText ?? "", ctaUrl: a.ctaUrl ?? "",
    socialCaptionFb: a.socialCaptionFb ?? "", socialCaptionIg: a.socialCaptionIg ?? "", socialHashtags: a.socialHashtags ?? "", socialSuggestedTime: a.socialSuggestedTime ?? "",
    pkbPubTrack: (a.pkbPubTrack as ArticleInputPkbPubTrack) ?? "none", pkbPubNote: a.pkbPubNote ?? "", holdReasons: a.holdReasons.join("\n"), isFeatured: a.isFeatured, isSample: a.isSample,
  };
}

function toPayload(f: F): ArticleInput {
  const n = (s: string) => (s.trim() ? s.trim() : null);
  return {
    title: f.title.trim(), slug: f.slug.trim() || undefined, summary: f.summary, content: f.content, categorySlug: f.categorySlug, regionSlug: f.regionSlug,
    batchSlot: f.batchSlot, scheduledAt: fromLocalInput(f.scheduledAt), authorName: f.authorName, coverImageUrl: n(f.coverImageUrl), coverImageCredit: n(f.coverImageCredit),
    coverImageLicense: n(f.coverImageLicense), readerProblem: f.readerProblem, verifiedFacts: f.verifiedFacts, sourceName: n(f.sourceName), sourceUrl: n(f.sourceUrl),
    sourceId: f.sourceId ? Number(f.sourceId) : null, verificationStatus: f.verificationStatus, practicalImpact: f.practicalImpact, nextSteps: f.nextSteps,
    sourceDate: n(f.sourceDate), holdRisk: n(f.holdRisk), wordCount: f.wordCount.trim() ? Number(f.wordCount) : null,
    relatedProductId: f.relatedProductId ? Number(f.relatedProductId) : null, ctaText: n(f.ctaText), ctaUrl: n(f.ctaUrl), socialCaptionFb: n(f.socialCaptionFb),
    socialCaptionIg: n(f.socialCaptionIg), socialHashtags: n(f.socialHashtags), socialSuggestedTime: n(f.socialSuggestedTime), pkbPubTrack: f.pkbPubTrack,
    pkbPubNote: n(f.pkbPubNote), holdReasons: f.holdReasons.split("\n").map((s) => s.trim()).filter(Boolean), isFeatured: f.isFeatured, isSample: f.isSample,
  };
}

function ErrBox({ e }: { e: ApiErrData }) {
  return (
    <div className="border-2 border-destructive bg-[hsl(4_70%_97%)] p-3 text-sm" data-testid="box-validation-error">
      <p className="flex items-center gap-2 font-semibold text-destructive"><XCircle className="h-4 w-4" /> {e.error ?? "Validasi gagal"}</p>
      {e.missingFields && e.missingFields.length > 0 && <div className="mt-2"><p className="font-mono text-[10px] uppercase">Kolom wajib belum lengkap</p><ul className="list-disc pl-5">{e.missingFields.map((m) => <li key={m}>{m}</li>)}</ul></div>}
      {e.holdReasons && e.holdReasons.length > 0 && <div className="mt-2"><p className="font-mono text-[10px] uppercase">Alasan Hold</p><ul className="list-disc pl-5">{e.holdReasons.map((m) => <li key={m}>{m}</li>)}</ul></div>}
    </div>
  );
}

function Section({ n, title, children }: { n: string; title: string; children: ReactNode }) {
  return (
    <Panel title={`${n} · ${title}`}><div className="grid gap-4 md:grid-cols-2">{children}</div></Panel>
  );
}

const DECISIONS: { v: EditorialDecisionInputDecision; l: string; c: string }[] = [
  { v: "tayang", l: "Tayang", c: "bg-[hsl(160_50%_32%)] text-white border-[hsl(160_50%_28%)]" },
  { v: "pending", l: "Pending", c: "bg-secondary border-primary/40" },
  { v: "revisi", l: "Revisi", c: "bg-[hsl(270_30%_92%)] border-[hsl(270_25%_60%)]" },
  { v: "tolak", l: "Tolak", c: "bg-[hsl(4_70%_93%)] border-[hsl(4_60%_60%)]" },
  { v: "hold", l: "Hold", c: "bg-destructive text-white border-destructive" },
  { v: "menunggu_persetujuan", l: "Kembalikan ke antrean", c: "bg-[hsl(45_95%_88%)] border-[hsl(40_80%_55%)]" },
];

export default function ArticleEditorPage() {
  const params = useParams<{ id?: string }>();
  const isNew = !params.id || params.id === "baru";
  const id = isNew ? 0 : Number(params.id);
  const [, navigate] = useLocation();
  const qc = useQueryClient();
  const { toast } = useToast();

  const detail = useGetAdminArticle(id, { query: { enabled: !isNew && !!id, queryKey: getGetAdminArticleQueryKey(id) } });
  const products = useListAdminProducts({ query: { queryKey: getListAdminProductsQueryKey() } });
  const sources = useListAdminSources({ query: { queryKey: getListAdminSourcesQueryKey() } });
  const home = useGetPublicHome();
  const config = useGetAdminConfig({ query: { queryKey: getGetAdminConfigQueryKey() } });
  const create = useCreateAdminArticle();
  const update = useUpdateAdminArticle();
  const decide = useSubmitEditorialDecision();

  const [f, setF] = useState<F>(EMPTY);
  const [saveErr, setSaveErr] = useState<ApiErrData | null>(null);
  const [decisionSelection, setDecisionSelection] = useState<{
    articleId: number;
    value: EditorialDecisionInputDecision;
  } | null>(null);
  const decision = decisionSelection?.articleId === id ? decisionSelection.value : null;
  const chooseDecision = (value: EditorialDecisionInputDecision | null) => {
    setDecisionSelection(value ? { articleId: id, value } : null);
  };
  const [notes, setNotes] = useState("");
  const [decHold, setDecHold] = useState("");
  const [humanReviewed, setHumanReviewed] = useState(false);
  const [decErr, setDecErr] = useState<ApiErrData | null>(null);
  const initFor = useRef<number | null>(null);

  useEffect(() => {
    setDecisionSelection(null);
    setNotes("");
    setHumanReviewed(false);
    setDecErr(null);
    initFor.current = null;
  }, [id]);

  useEffect(() => {
    if (!isNew && detail.data && initFor.current !== id) {
      initFor.current = id;
      setF(fromArticle(detail.data.article));
    }
  }, [detail.data, id, isNew]);

  const set = <K extends keyof F>(k: K, v: F[K]) => setF((p) => ({ ...p, [k]: v }));
  const art = detail.data?.article;
  const readiness = detail.data?.publishReadiness;
  const isHold = art?.status === "hold";

  const invalidate = () => {
    qc.invalidateQueries({ queryKey: getGetAdminArticleQueryKey(id) });
    qc.invalidateQueries({ queryKey: ["/api/admin/articles"] });
    qc.invalidateQueries({ queryKey: getGetAdminDashboardQueryKey() });
  };

  const save = (asStatus?: "draft" | "menunggu_persetujuan") => {
    setSaveErr(null);
    const payload = toPayload(f);
    if (isNew) {
      create.mutate({ data: { ...payload, status: asStatus ?? "draft" } }, {
        onSuccess: (a) => { toast({ title: "Artikel dibuat" }); qc.invalidateQueries({ queryKey: ["/api/admin/articles"] }); navigate(`/admin/artikel/${a.id}`); },
        onError: (e) => setSaveErr(errData(e)),
      });
    } else {
      update.mutate({ id, data: payload }, {
        onSuccess: (a) => { toast({ title: "Perubahan disimpan" }); setF(fromArticle(a)); invalidate(); },
        onError: (e) => setSaveErr(errData(e)),
      });
    }
  };

  const submitDecision = () => {
    if (!decision) {
      setDecErr({ error: "Pilih keputusan redaksi terlebih dahulu." });
      return;
    }

    setDecErr(null);
    const selectedDecision = decision;
    decide.mutate({
      id,
      data: {
        decision: selectedDecision,
        notes: notes || undefined,
        holdReasons: selectedDecision === "hold" ? decHold.split("\n").map((s) => s.trim()).filter(Boolean) : undefined,
        humanReviewed: selectedDecision === "tayang" ? humanReviewed : undefined,
      },
    }, {
      onSuccess: () => { toast({ title: `Keputusan tersimpan: ${STATUS_LABEL[selectedDecision] ?? selectedDecision}` }); chooseDecision(null); setNotes(""); setDecHold(""); setHumanReviewed(false); initFor.current = null; invalidate(); },
      onError: (e) => setDecErr(errData(e)),
    });
  };

  const siteUrl = (config.data?.siteUrl ?? window.location.origin).replace(/\/$/, "");
  const articleLink = art ? `${siteUrl}/artikel/${art.slug}` : "";
  const ta = (k: keyof F, rows = 3, testId?: string) => (
    <textarea rows={rows} className={inputCls} value={f[k] as string} onChange={(e) => set(k, e.target.value as never)} data-testid={testId ?? `input-${String(k)}`} />
  );
  const tx = (k: keyof F, placeholder?: string) => (
    <input className={inputCls} value={f[k] as string} placeholder={placeholder} onChange={(e) => set(k, e.target.value as never)} data-testid={`input-${String(k)}`} />
  );
  const tayangBlocked = decision === "tayang" && isHold && !humanReviewed;
  const publishBlockers = [
    ...(readiness?.missingFields ?? []),
    ...(art?.holdReasons.length ? [`Alasan Hold belum diselesaikan: ${art.holdReasons.join("; ")}`] : []),
  ];
  const tayangNeedsHumanReview = Boolean(art && readiness && (art.status === "hold" || !readiness.ready));
  const tayangSelectionBlocked = publishBlockers.length > 0;
  const tayangSubmitBlocked =
    decision === "tayang" &&
    (tayangSelectionBlocked || (tayangNeedsHumanReview && !humanReviewed));

  if (!isNew && detail.isLoading) return <AdminLayout title="Memuat artikel..."><div className="space-y-3"><Skeleton className="h-10 rounded-none" /><Skeleton className="h-96 rounded-none" /></div></AdminLayout>;
  if (!isNew && (detail.isError || !detail.data)) return <AdminLayout title="Artikel"><ErrorState message="Artikel tidak ditemukan atau gagal dimuat." onRetry={() => detail.refetch()} /></AdminLayout>;

  return (
    <AdminLayout
      title={isNew ? "Artikel Baru" : "Editor Artikel"}
      actions={<>
        <Link href="/admin/artikel" className="inline-flex items-center gap-1 border px-3 py-1.5 text-sm" data-testid="link-back"><ArrowLeft className="h-4 w-4" /> Daftar</Link>
        {isNew ? <>
          <Btn variant="outline" onClick={() => save("draft")} disabled={create.isPending} data-testid="button-save-draft">Simpan Draft</Btn>
          <Btn onClick={() => save("menunggu_persetujuan")} disabled={create.isPending} data-testid="button-save-submit"><Save className="h-4 w-4" /> Ajukan Persetujuan</Btn>
        </> : <Btn onClick={() => save()} disabled={update.isPending} data-testid="button-save"><Save className="h-4 w-4" /> {update.isPending ? "Menyimpan..." : "Simpan"}</Btn>}
      </>}
    >
      {art && (
        <div className="mb-5 flex flex-wrap items-center gap-2">
          <StatusBadge status={art.status} /><SampleBadge show={art.isSample} />
          <span className="font-mono text-[11px] text-muted-foreground">#{art.id} &middot; diperbarui {formatWib(art.updatedAt)}</span>
          {art.status === "tayang" && <a href={`/artikel/${art.slug}`} target="_blank" className="inline-flex items-center gap-1 text-xs text-primary underline">Lihat di portal <ExternalLink className="h-3 w-3" /></a>}
        </div>
      )}
      {isHold && art && (
        <div className="mb-5 border-2 border-destructive bg-[hsl(4_70%_97%)] p-4" data-testid="box-hold-reasons">
          <p className="flex items-center gap-2 font-display text-lg font-bold text-destructive"><AlertOctagon className="h-5 w-5" /> Artikel ini ditahan (Hold)</p>
          <ul className="mt-2 list-disc pl-5 text-sm">{art.holdReasons.length ? art.holdReasons.map((r, i) => <li key={i}>{r}</li>) : <li>Alasan belum dicatat.</li>}</ul>
          <p className="mt-2 text-xs text-muted-foreground">Tayang hanya bisa diajukan setelah peninjauan manusia dikonfirmasi pada panel Keputusan Redaksi.</p>
        </div>
      )}
      {saveErr && <div className="mb-5"><ErrBox e={saveErr} /></div>}

      <div className="grid gap-6 xl:grid-cols-[minmax(0,1fr)_380px]">
        <div className="space-y-5">
          <Section n="01" title="Inti berita">
            <Field label="Judul" className="md:col-span-2"><input className={inputCls + " font-display text-lg font-semibold"} value={f.title} onChange={(e) => set("title", e.target.value)} data-testid="input-title" /></Field>
            <Field label="Slug" hint="Kosongkan untuk dibuat otomatis dari judul.">{tx("slug")}</Field>
            <Field label="Penulis / Redaksi">{tx("authorName")}</Field>
            <Field label="Ringkasan" className="md:col-span-2">{ta("summary", 2)}</Field>
            <Field label="Isi artikel" hint="Teks biasa (paragraf dipisah baris kosong) atau HTML dasar. Disanitasi saat tampil." className="md:col-span-2">{ta("content", 14)}</Field>
          </Section>
          <Section n="02" title="Klasifikasi & jadwal">
            <Field label="Kategori"><select className={inputCls} value={f.categorySlug} onChange={(e) => set("categorySlug", e.target.value)} data-testid="select-category"><option value="">Pilih kategori</option>{home.data?.categories.map((c) => <option key={c.slug} value={c.slug}>{c.name}</option>)}</select></Field>
            <Field label="Wilayah"><select className={inputCls} value={f.regionSlug} onChange={(e) => set("regionSlug", e.target.value)} data-testid="select-region"><option value="">Pilih wilayah</option>{home.data?.regions.map((r) => <option key={r.slug} value={r.slug}>{r.name}</option>)}</select></Field>
            <Field label="Batch"><select className={inputCls} value={f.batchSlot} onChange={(e) => set("batchSlot", e.target.value as ArticleInputBatchSlot)} data-testid="select-batch">{BATCHES.map((b) => <option key={b.slot} value={b.slot}>{b.label} {b.time} WIB</option>)}</select></Field>
            <Field label="Jadwal tayang (WIB)"><input type="datetime-local" className={inputCls} value={f.scheduledAt} onChange={(e) => set("scheduledAt", e.target.value)} data-testid="input-scheduledAt" /></Field>
            <label className="flex items-center gap-2 text-sm"><input type="checkbox" checked={f.isFeatured} onChange={(e) => set("isFeatured", e.target.checked)} data-testid="checkbox-featured" /> Pilihan redaksi</label>
            <label className="flex items-center gap-2 text-sm"><input type="checkbox" checked={f.isSample} onChange={(e) => set("isSample", e.target.checked)} data-testid="checkbox-sample" /> Tandai sebagai CONTOH/PROTOTIPE</label>
          </Section>
          <Section n="03" title="Gambar sampul">
            <Field label="URL gambar" className="md:col-span-2">{tx("coverImageUrl", "https://...")}</Field>
            <Field label="Kredit foto">{tx("coverImageCredit")}</Field>
            <Field label="Lisensi">{tx("coverImageLicense", "mis. CC BY 4.0 / Hak cipta redaksi")}</Field>
          </Section>
          <Section n="04" title="Kotak terstruktur">
            <Field label="Masalah Pembaca" className="md:col-span-2">{ta("readerProblem")}</Field>
            <Field label="Fakta Terverifikasi" hint="Satu fakta per baris." className="md:col-span-2">{ta("verifiedFacts", 4)}</Field>
            <Field label="Jumlah kata">{<input type="number" min="0" step="1" className={inputCls} value={f.wordCount} onChange={(e) => set("wordCount", e.target.value)} data-testid="input-wordCount" />}</Field>
            <Field label="Dampak Praktis">{ta("practicalImpact")}</Field>
            <Field label="Langkah Berikutnya">{ta("nextSteps")}</Field>
          </Section>
          <Section n="05" title="Sumber & verifikasi">
            <Field label="Sumber terdaftar"><select className={inputCls} value={f.sourceId} onChange={(e) => { const s = sources.data?.find((x) => String(x.id) === e.target.value); setF((p) => ({ ...p, sourceId: e.target.value, sourceName: s?.name ?? p.sourceName, sourceUrl: s?.url ?? p.sourceUrl })); }} data-testid="select-source"><option value="">Tidak terhubung</option>{sources.data?.map((s) => <option key={s.id} value={s.id}>[{s.tier === "tier_1" ? "T1" : "T2"}] {s.name}</option>)}</select></Field>
            <Field label="Status verifikasi"><select className={inputCls} value={f.verificationStatus} onChange={(e) => set("verificationStatus", e.target.value)} data-testid="select-verification">
              {[["belum_diverifikasi", "Belum diverifikasi"], ["terverifikasi", "Terverifikasi"], ["sebagian", "Terverifikasi sebagian"], ["perlu_konfirmasi", "Perlu konfirmasi"]].map(([v, l]) => <option key={v} value={v}>{l}</option>)}
              {!["belum_diverifikasi", "terverifikasi", "sebagian", "perlu_konfirmasi"].includes(f.verificationStatus) && <option value={f.verificationStatus}>{f.verificationStatus}</option>}
            </select></Field>
            <Field label="Nama sumber">{tx("sourceName")}</Field>
            <Field label="URL sumber">{tx("sourceUrl", "https://...")}</Field>
            <Field label="Tanggal sumber" className="md:col-span-2">{tx("sourceDate")}</Field>
          </Section>
          <Section n="06" title="PKB-PUB">
            <Field label="Jalur"><select className={inputCls} value={f.pkbPubTrack} onChange={(e) => set("pkbPubTrack", e.target.value as ArticleInputPkbPubTrack)} data-testid="select-track">{Object.entries(TRACK_LABEL).map(([k, v]) => <option key={k} value={k}>{v}</option>)}</select></Field>
            <Field label="Catatan PKB-PUB">{tx("pkbPubNote")}</Field>
          </Section>
          <Section n="07" title="Tautan terkait Gustafta (non-editorial)">
            <Field label="Produk terkait"><select className={inputCls} value={f.relatedProductId} onChange={(e) => set("relatedProductId", e.target.value)} data-testid="select-product"><option value="">Tidak ada</option>{products.data?.map((p) => <option key={p.id} value={p.id}>{p.name}{p.isActive ? "" : " (nonaktif)"}</option>)}</select></Field>
            <Field label="Teks CTA" hint="Tanpa klaim jaminan lulus atau urgensi palsu.">{tx("ctaText")}</Field>
            <Field label="URL CTA" className="md:col-span-2">{tx("ctaUrl")}</Field>
          </Section>
          <Section n="08" title="Data Paket Medsos">
            <Field label="Caption Facebook" className="md:col-span-2">{ta("socialCaptionFb", 3)}</Field>
            <Field label="Caption Instagram" className="md:col-span-2">{ta("socialCaptionIg", 3)}</Field>
            <Field label="Hashtag">{tx("socialHashtags", "#konstruksi #pekanbaru")}</Field>
            <Field label="Waktu posting disarankan">{tx("socialSuggestedTime", "mis. 08.30 WIB")}</Field>
          </Section>
          <Section n="09" title="Alasan Hold tersimpan">
            <Field label="Satu alasan per baris" className="md:col-span-2">{ta("holdReasons", 3)}</Field>
          </Section>
          <Section n="10" title="Catatan risiko redaksi">
            <Field label="Risiko dan catatan verifikasi" className="md:col-span-2">{ta("holdRisk", 3)}</Field>
          </Section>
        </div>

        <div className="space-y-5 xl:sticky xl:top-4 xl:self-start">
          {!isNew && art && readiness && (
            <>
              <Panel title="Kelayakan tayang">
                <div data-testid="box-readiness" className={cn("flex items-center gap-2 font-semibold", readiness.ready ? "text-[hsl(160_55%_28%)]" : "text-destructive")}>
                  {readiness.ready ? <CheckCircle2 className="h-5 w-5" /> : <XCircle className="h-5 w-5" />}
                  {readiness.ready ? "Siap tayang" : "Belum siap tayang"}
                </div>
                {readiness.missingFields.length > 0 && <ul className="mt-2 list-disc pl-5 text-sm">{readiness.missingFields.map((m) => <li key={m}>{m}</li>)}</ul>}
                {readiness.holdBlocking && <p className="mt-2 text-sm text-destructive">Status Hold memblokir penayangan sampai peninjauan manusia dikonfirmasi.</p>}
              </Panel>

              <Panel title="Keputusan Redaksi">
                <div className="grid grid-cols-2 gap-1.5">
                  {DECISIONS.map((d) => (
                    <button
                      key={d.v}
                      onClick={() => { chooseDecision(d.v); setDecErr(null); }}
                      disabled={d.v === "tayang" && tayangSelectionBlocked}
                      data-testid={`button-decision-${d.v}`}
                      className={cn(
                        "border px-2 py-2 text-sm font-semibold transition-all disabled:cursor-not-allowed disabled:opacity-40",
                        d.v === "menunggu_persetujuan" && "col-span-2",
                        decision === d.v ? cn(d.c, "ring-2 ring-foreground ring-offset-1") : "bg-card hover:border-foreground",
                      )}
                    >
                      {d.l}
                    </button>
                  ))}
                </div>
                {publishBlockers.length > 0 && (
                  <div className="mt-3 border-l-4 border-destructive bg-[hsl(4_70%_97%)] p-3 text-xs text-destructive" data-testid="box-tayang-blockers">
                    <p className="font-semibold">Tayang terkunci sampai syarat berikut dipenuhi:</p>
                    <ul className="mt-1 list-disc pl-4">{publishBlockers.map((reason) => <li key={reason}>{reason}</li>)}</ul>
                  </div>
                )}
                <Field label="Catatan" className="mt-3"><textarea rows={3} className={inputCls} value={notes} onChange={(e) => setNotes(e.target.value)} data-testid="input-decision-notes" /></Field>
                {decision === "hold" && <Field label="Alasan Hold (satu per baris)" className="mt-3"><textarea rows={3} className={inputCls} value={decHold} onChange={(e) => setDecHold(e.target.value)} data-testid="input-decision-hold" /></Field>}
                {decision === "tayang" && tayangNeedsHumanReview && (
                  <label className="mt-3 flex items-start gap-2 border-2 border-destructive bg-[hsl(4_70%_97%)] p-3 text-sm" data-testid="label-human-reviewed">
                    <input type="checkbox" className="mt-1" checked={humanReviewed} onChange={(e) => setHumanReviewed(e.target.checked)} data-testid="checkbox-human-reviewed" />
                    <span>Saya telah membaca artikel, memverifikasi sumber dan syarat tayang secara langsung sebagai manusia.</span>
                  </label>
                )}
                {decErr && <div className="mt-3"><ErrBox e={decErr} /></div>}
                {decision === "tayang" && tayangNeedsHumanReview && !humanReviewed && publishBlockers.length === 0 && (
                  <p className="mt-3 border-l-4 border-accent bg-[hsl(28_92%_52%/0.08)] p-3 text-xs" data-testid="text-human-review-required">
                    Tayang terkunci sampai Anda mencentang konfirmasi tinjauan manusia.
                  </p>
                )}
                <Btn className="mt-3 w-full py-2.5" onClick={submitDecision} disabled={decide.isPending || !decision || tayangSubmitBlocked || tayangBlocked} data-testid="button-submit-decision">
                  {decide.isPending ? "Menyimpan..." : decision ? `Putuskan: ${DECISIONS.find((d) => d.v === decision)?.l}` : "Pilih keputusan"}
                </Btn>
                <p className="mt-2 text-[11px] text-muted-foreground">Simpan perubahan isi artikel terlebih dahulu sebelum memutuskan.</p>
              </Panel>

              <Panel title="Paket Medsos Manual">
                <p className="mb-3 border-l-4 border-accent bg-[hsl(28_92%_52%/0.08)] p-2 text-xs">Posting dilakukan manual. Akun Facebook/Instagram tidak terhubung otomatis.</p>
                {[
                  ["Caption Facebook", art.socialCaptionFb ?? ""],
                  ["Caption Instagram", art.socialCaptionIg ?? ""],
                  ["Hashtag", art.socialHashtags ?? ""],
                  ["CTA", art.ctaText ? `${art.ctaText}${art.ctaUrl ? ` — ${art.ctaUrl}` : ""}` : ""],
                  ["Tautan artikel", articleLink],
                  ["Waktu posting disarankan", art.socialSuggestedTime ?? ""],
                ].map(([l, v], i) => (
                  <div key={l} className="border-b py-2.5 last:border-0">
                    <div className="flex items-center justify-between"><span className="font-mono text-[10px] uppercase text-muted-foreground">{l}</span><CopyButton text={v} testId={`button-copy-social-${i}`} /></div>
                    <p className="mt-1 whitespace-pre-wrap break-words text-sm">{v || <span className="text-muted-foreground">Belum diisi</span>}</p>
                  </div>
                ))}
              </Panel>

              <Panel title={`Riwayat keputusan (${detail.data?.decisions.length ?? 0})`}>
                {detail.data?.decisions.length ? (
                  <ol className="space-y-3 border-l-2 border-primary/30 pl-3">{detail.data.decisions.map((d) => (
                    <li key={d.id} className="text-sm">
                      <p className="font-mono text-[10.5px] text-muted-foreground">{formatWib(d.decidedAt)} &middot; {d.decidedBy} ({d.decidedRole})</p>
                      <p className="mt-0.5">{STATUS_LABEL[d.previousStatus] ?? d.previousStatus} &rarr; <StatusBadge status={d.newStatus} /></p>
                      {d.notes && <p className="mt-0.5 text-xs text-muted-foreground">{d.notes}</p>}
                    </li>
                  ))}</ol>
                ) : <p className="text-sm text-muted-foreground">Belum ada keputusan.</p>}
              </Panel>
            </>
          )}
          {isNew && <Panel title="Catatan"><p className="text-sm text-muted-foreground">Setelah disimpan, panel Keputusan Redaksi, validasi kelayakan tayang, dan Paket Medsos Manual akan tersedia. Artikel baru tidak pernah langsung tayang.</p></Panel>}
        </div>
      </div>
    </AdminLayout>
  );
}
