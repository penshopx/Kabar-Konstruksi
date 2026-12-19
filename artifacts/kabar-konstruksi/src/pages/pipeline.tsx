import { useEffect, useMemo, useState } from "react";
import { ExternalLink, ShieldCheck } from "lucide-react";
import { useGetPublicPipeline, getGetPublicPipelineQueryKey } from "@workspace/api-client-react";
import { PublicLayout } from "@/components/site/public-layout";
import { ErrorState, ListSkeleton, SectionHead, TierBadge } from "@/components/site/common";
import { applySeo } from "@/lib/seo";

const QUALITY_GATES = [
  { code: "G1 — Relevansi", rule: "Topik konstruksi, wilayah terpetakan, dan bukan duplikat 7 hari terakhir. Sumber di luar allowlist hanya petunjuk awal." },
  { code: "G2 — Sumber", rule: "Minimal 1 sumber primer/resmi (Tingkat A / Tier 1) untuk fakta utama; 2 sumber untuk klaim berdampak besar." },
  { code: "G3 — Verifikasi", rule: "Tidak ada klaim meragukan yang tersisa di paragraf pembuka. Nama, angka, dan tanggal dicocokkan ke sumber." },
  { code: "G4 — Editor", rule: "Judul tidak melebihi isi; tuduhan/sengketa tanpa upaya konfirmasi ditahan; maksimal 2 putaran revisi sebelum dialihkan ke manusia." },
  { code: "G5 — Manusia", rule: "Keputusan akhir di tangan Redaksi pada jendela batch (08.00 / 12.00 / 16.00 / 19.30 WIB). Topik sensitif/Hold tidak pernah tayang otomatis." },
];

const BATCH_SLOTS = [
  { slot: "Slot 1", isi: "Nasional — regulasi, tender besar, kebijakan", sumber: "Tingkat A nasional" },
  { slot: "Slot 2", isi: "Wilayah prioritas — pendalaman hari itu", sumber: "Tingkat A daerah + Antara" },
  { slot: "Slot 3", isi: "Wilayah prioritas lain — peristiwa berjalan", sumber: "Tingkat A daerah + Tingkat B" },
  { slot: "Slot 4", isi: "Lokal dari rotasi — kabupaten/kota kelompok mingguan", sumber: "SPSE INAPROC terpusat + portal pemda" },
  { slot: "Slot 5", isi: "Profesi & industri — SKK/SBU, K3, teknologi, profil", sumber: "LPJK, BNSP, Kemnaker, Tingkat C" },
];

const WEEKLY_ROTATION = [
  { hari: "Senin", prioritas: "Jadobetabek + Bandung", rotasi: "Sumatera di luar wilayah prioritas" },
  { hari: "Selasa", prioritas: "Surabaya + Semarang-Solo-Yogyakarta", rotasi: "Jawa di luar wilayah prioritas" },
  { hari: "Rabu", prioritas: "Medan + Pekanbaru", rotasi: "Kalimantan di luar wilayah prioritas" },
  { hari: "Kamis", prioritas: "Palembang + Banjarmasin", rotasi: "Sulawesi di luar wilayah prioritas" },
  { hari: "Jumat", prioritas: "Makassar + Manado", rotasi: "Bali, Nusa Tenggara, Maluku, Papua" },
  { hari: "Sabtu", prioritas: "Proyek strategis nasional lintas wilayah", rotasi: "Kabupaten/kota yang belum terliput minggu ini" },
  { hari: "Minggu", prioritas: "Rangkuman mingguan seluruh wilayah prioritas", rotasi: "Persiapan daftar rotasi minggu berikutnya" },
];

const DEPRECATED_DOMAINS = [
  { lama: "lpse.pu.go.id", status: "Tidak ada catatan DNS (tidak aktif)", pengganti: "spse.inaproc.id — SPSE v5 terpusat untuk seluruh LPSE" },
  { lama: "sirup.lkpp.go.id", status: "Tidak ada catatan DNS (tidak aktif)", pengganti: "sirup.inaproc.id — SiRUP di bawah portal INAPROC" },
  { lama: "e-katalog.lkpp.go.id", status: "Tidak ada catatan aktif terkonfirmasi", pengganti: "katalog.inaproc.id — e-Katalog di bawah portal INAPROC" },
  { lama: "depokkota.go.id", status: "Tidak terdaftar (NXDOMAIN)", pengganti: "depok.go.id — portal resmi Kota Depok" },
  { lama: "pp.co.id", status: "Tidak terdaftar (NXDOMAIN)", pengganti: "ptpp.co.id — situs resmi PT PP (Persero)" },
];

export default function PipelinePage() {
  const { data, isLoading, isError, refetch } = useGetPublicPipeline({ query: { queryKey: getGetPublicPipelineQueryKey() } });
  const [tierFilter, setTierFilter] = useState<string>("");
  const [sourceQuery, setSourceQuery] = useState("");

  useEffect(() => applySeo({ title: "Pipeline, Gerbang Kualitas & Daftar Sumber — KabarKonstruksi", description: "Alur kerja redaksi: Riset, Kolektor, Penulis, Editor, 5 gerbang kualitas (G1-G5), aturan Hold, rotasi wilayah mingguan, dan daftar sumber allowlist." }), []);

  const filteredSources = useMemo(() => {
    const list = data?.sources ?? [];
    const q = sourceQuery.trim().toLowerCase();
    return list.filter((s) => {
      if (tierFilter && s.tier !== tierFilter) return false;
      if (q && !`${s.name} ${s.url ?? ""} ${s.sourceType} ${s.regionScope} ${s.verificationNotes}`.toLowerCase().includes(q)) return false;
      return true;
    });
  }, [data?.sources, tierFilter, sourceQuery]);

  return (
    <PublicLayout>
      <div className="mx-auto max-w-6xl px-4 py-10">
        <p className="kicker text-accent">Transparansi Redaksi &amp; Blueprint</p>
        <h1 className="font-display text-4xl font-extrabold md:text-5xl">Pipeline, Gerbang Kualitas &amp; Daftar Sumber</h1>
        <p className="mt-2 max-w-3xl text-muted-foreground">Setiap artikel melewati empat tahap inti (Riset, Kolektor, Penulis, Editor) dan lima gerbang kualitas (G1–G5) sebelum tayang. Artikel yang tidak memenuhi syarat ditahan (Hold) sampai ditinjau langsung oleh manusia.</p>

        {isLoading ? <div className="mt-8"><ListSkeleton /></div> : isError || !data ? <div className="mt-8"><ErrorState onRetry={() => refetch()} /></div> : (
          <>
            <ol className="mt-10 grid gap-0 md:grid-cols-4" data-testid="list-stages">
              {data.stages.map((s) => (
                <li key={s.step} className="relative border border-foreground bg-card p-5 md:-ml-px">
                  <span className="font-display text-5xl font-extrabold text-primary/20">{String(s.step).padStart(2, "0")}</span>
                  <p className="font-display text-xl font-bold">{s.name}</p>
                  <p className="mt-1 text-sm">{s.role}</p>
                  <p className="mt-3 border-t pt-2 text-xs text-muted-foreground"><span className="kicker text-accent">Gerbang</span><br />{s.qualityGate}</p>
                </li>
              ))}
            </ol>

            <section className="mt-14">
              <SectionHead kicker="Kontrol Mutu" title="Lima Gerbang Kualitas (G1–G5)" />
              <div className="grid gap-3 md:grid-cols-5" data-testid="list-quality-gates">
                {QUALITY_GATES.map((g) => (
                  <div key={g.code} className="border border-foreground/30 bg-card p-4">
                    <p className="flex items-center gap-1.5 font-mono text-xs font-bold text-primary"><ShieldCheck className="h-3.5 w-3.5 shrink-0" />{g.code}</p>
                    <p className="mt-2 text-xs leading-relaxed text-foreground/85">{g.rule}</p>
                  </div>
                ))}
              </div>
            </section>

            <section className="mt-14">
              <SectionHead kicker="Aturan" title="Aturan Hold (Wajib Tinjauan Manusia)" />
              <div className="grid gap-4 md:grid-cols-2">
                {data.holdRules.map((h) => (
                  <div key={h.code} className="border-l-4 border-destructive bg-card p-4" data-testid={`rule-${h.code}`}>
                    <p className="font-mono text-[10px] text-destructive">{h.code}</p>
                    <p className="font-semibold">{h.title}</p>
                    <p className="mt-1 text-sm text-muted-foreground">{h.description}</p>
                    <p className="mt-2 text-sm"><strong>Penyelesaian:</strong> {h.resolution}</p>
                  </div>
                ))}
              </div>
            </section>

            <section className="mt-14 grid gap-8 lg:grid-cols-2">
              <div>
                <SectionHead kicker="Target 5 Artikel / Batch" title="Komposisi Slot per Batch" />
                <div className="overflow-x-auto border bg-card">
                  <table className="w-full text-sm">
                    <thead><tr className="border-b-2 border-foreground bg-muted/40 text-left font-mono text-[11px] uppercase"><th className="p-2.5">Slot</th><th className="p-2.5">Isi Target</th><th className="p-2.5">Sumber Utama</th></tr></thead>
                    <tbody>
                      {BATCH_SLOTS.map((b) => (
                        <tr key={b.slot} className="border-b last:border-0">
                          <td className="whitespace-nowrap p-2.5 font-mono text-xs font-bold text-primary">{b.slot}</td>
                          <td className="p-2.5">{b.isi}</td>
                          <td className="p-2.5 text-xs text-muted-foreground">{b.sumber}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
                <p className="mt-2 text-xs text-muted-foreground">Slot yang tidak terisi bahan terverifikasi dibiarkan kosong daripada diisi karangan — kualitas gerbang tidak pernah dilonggarkan demi volume.</p>
              </div>

              <div>
                <SectionHead kicker="Cakupan Nasional & Daerah" title="Jadwal Rotasi Wilayah Mingguan" />
                <div className="overflow-x-auto border bg-card" data-testid="table-weekly-rotation">
                  <table className="w-full text-sm">
                    <thead><tr className="border-b-2 border-foreground bg-muted/40 text-left font-mono text-[11px] uppercase"><th className="p-2.5">Hari</th><th className="p-2.5">Pendalaman Prioritas (Slot 2)</th><th className="p-2.5">Rotasi Non-Prioritas (Slot 4)</th></tr></thead>
                    <tbody>
                      {WEEKLY_ROTATION.map((w) => (
                        <tr key={w.hari} className={`border-b last:border-0 ${w.prioritas.includes("Pekanbaru") ? "bg-[hsl(28_92%_52%/0.08)]" : ""}`}>
                          <td className="whitespace-nowrap p-2.5 font-mono text-xs font-bold">{w.hari}</td>
                          <td className="p-2.5 font-medium">{w.prioritas}</td>
                          <td className="p-2.5 text-xs text-muted-foreground">{w.rotasi}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            </section>

            <section className="mt-14">
              <SectionHead kicker="Rujukan Allowlist" title={`Daftar Sumber Resmi & Terverifikasi (${data.sources.length})`} />
              <div className="mb-4 flex flex-wrap items-center gap-2">
                <input
                  value={sourceQuery}
                  onChange={(e) => setSourceQuery(e.target.value)}
                  placeholder="Cari nama sumber, domain, atau wilayah (mis. Pekanbaru, INAPROC)..."
                  className="min-w-[16rem] flex-1 border border-foreground/30 bg-card px-3 py-2 text-sm outline-none focus:border-primary"
                  data-testid="input-search-sources"
                />
                <div className="flex gap-1">
                  {[
                    ["", "Semua Tier"],
                    ["tier_1", "Tier 1 (Tingkat A Resmi)"],
                    ["tier_2", "Tier 2 (Tingkat B/C)"],
                  ].map(([val, label]) => (
                    <button
                      key={val}
                      type="button"
                      onClick={() => setTierFilter(val)}
                      className={`border px-3 py-2 text-xs font-semibold ${tierFilter === val ? "border-primary bg-primary text-primary-foreground" : "border-foreground/30 bg-card hover:border-primary"}`}
                    >
                      {label}
                    </button>
                  ))}
                </div>
              </div>
              <div className="overflow-x-auto border bg-card">
                <table className="w-full text-sm">
                  <thead><tr className="border-b-2 border-foreground bg-muted/40 text-left font-mono text-[11px] uppercase"><th className="p-2.5">Sumber</th><th className="p-2.5">Tier</th><th className="p-2.5">Jenis</th><th className="p-2.5">Cakupan</th><th className="p-2.5">Catatan Verifikasi</th></tr></thead>
                  <tbody>
                    {filteredSources.map((s) => (
                      <tr key={s.id} className="border-b align-top last:border-0">
                        <td className="p-2.5 font-semibold">{s.url ? <a href={s.url} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-1 hover:text-primary">{s.name}<ExternalLink className="h-3 w-3 shrink-0" /></a> : s.name}</td>
                        <td className="p-2.5"><TierBadge tier={s.tier} /></td>
                        <td className="p-2.5 text-xs">{s.sourceType}</td>
                        <td className="p-2.5 text-xs">{s.regionScope}</td>
                        <td className="p-2.5 text-xs text-muted-foreground">{s.verificationNotes}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </section>

            <section className="mt-14">
              <SectionHead kicker="Audit Domain" title="Alamat Lama yang Gugur & Pengganti Resmi" />
              <div className="overflow-x-auto border bg-card">
                <table className="w-full text-sm">
                  <thead><tr className="border-b-2 border-foreground bg-muted/40 text-left font-mono text-[11px] uppercase"><th className="p-2.5">Alamat Lama (Jangan Dipakai)</th><th className="p-2.5">Status Cek</th><th className="p-2.5">Pengganti Resmi di Allowlist</th></tr></thead>
                  <tbody>
                    {DEPRECATED_DOMAINS.map((d) => (
                      <tr key={d.lama} className="border-b last:border-0">
                        <td className="p-2.5 font-mono text-xs text-destructive line-through">{d.lama}</td>
                        <td className="p-2.5 text-xs text-muted-foreground">{d.status}</td>
                        <td className="p-2.5 font-mono text-xs font-semibold text-primary">{d.pengganti}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </section>
          </>
        )}
      </div>
    </PublicLayout>
  );
}
