export interface CategoryDef {
  slug: string;
  name: string;
  description: string;
}

export interface RegionDef {
  slug: string;
  name: string;
  provinceNote: string;
}

export interface BatchDef {
  slot: "pagi" | "siang" | "sore" | "malam";
  label: string;
  timeWib: string;
  hourWib: number;
  minuteWib: number;
  targetCount: number;
}

export const CATEGORIES: CategoryDef[] = [
  {
    slug: "nasional",
    name: "Nasional",
    description: "Kebijakan, proyek strategis, dan isu lintas daerah sektor konstruksi Indonesia.",
  },
  {
    slug: "daerah",
    name: "Daerah",
    description: "Perkembangan proyek, infrastruktur, dan dinamika kontraktor di wilayah prioritas.",
  },
  {
    slug: "sbu-sertifikasi",
    name: "SBU & Sertifikasi",
    description: "Panduan kesiapan Sertifikat Badan Usaha (SBU), klasifikasi, subklasifikasi, dan pemenuhan standar BUJK.",
  },
  {
    slug: "skk-kompetensi",
    name: "SKK & Kompetensi",
    description: "Sertifikat Kompetensi Kerja (SKK) Konstruksi, jenjang kualifikasi, uji kompetensi, dan karir tenaga ahli.",
  },
  {
    slug: "tender-proyek",
    name: "Tender & Proyek",
    description: "Pengadaan jasa konstruksi, evaluasi dokumen penawaran, dan manajemen risiko kontrak.",
  },
  {
    slug: "regulasi",
    name: "Regulasi",
    description: "Peraturan pemerintah, permen PUPR, ketentuan LPJK, dan kepatuhan hukum usaha konstruksi.",
  },
  {
    slug: "bisnis-kontraktor",
    name: "Bisnis Kontraktor",
    description: "Tata kelola BUJK, arus kas proyek, sistem manajemen anti penyuapan (SMAP), dan strategi usaha.",
  },
  {
    slug: "k3-mutu",
    name: "K3 & Mutu",
    description: "Sistem Manajemen Keselamatan Konstruksi (SMKK), pengawasan mutu lapangan, dan mitigasi risiko kerja.",
  },
  {
    slug: "pkb-pub-kontekstual",
    name: "PKB-PUB Kontekstual",
    description: "Pembelajaran kontekstual berbasis isu wilayah untuk jalur PKB ASDAMKINDO (SKK) dan PUB ASPEKINDO (BUJK).",
  },
];

export const REGIONS: RegionDef[] = [
  { slug: "jadobetabek", name: "Jadobetabek", provinceNote: "DKI Jakarta, Bogor, Depok, Tangerang, Bekasi" },
  { slug: "bandung", name: "Bandung", provinceNote: "Bandung Raya & Jawa Barat" },
  { slug: "surabaya", name: "Surabaya", provinceNote: "Gerbangkertosusila & Jawa Timur" },
  { slug: "medan", name: "Medan", provinceNote: "Sumatera Utara" },
  { slug: "pekanbaru", name: "Pekanbaru", provinceNote: "Riau & Koridor Sumatera Tengah" },
  { slug: "makassar", name: "Makassar", provinceNote: "Sulawesi Selatan & Indonesia Timur" },
  { slug: "semarang-solo-yogyakarta", name: "Semarang-Solo-Yogyakarta", provinceNote: "Jawa Tengah & DIY" },
  { slug: "palembang", name: "Palembang", provinceNote: "Sumatera Selatan" },
  { slug: "banjarmasin", name: "Banjarmasin", provinceNote: "Kalimantan Selatan" },
  { slug: "manado", name: "Manado", provinceNote: "Sulawesi Utara" },
];

export const BATCHES: BatchDef[] = [
  { slot: "pagi", label: "Batch Pagi", timeWib: "08.00 WIB", hourWib: 8, minuteWib: 0, targetCount: 5 },
  { slot: "siang", label: "Batch Siang", timeWib: "12.00 WIB", hourWib: 12, minuteWib: 0, targetCount: 5 },
  { slot: "sore", label: "Batch Sore", timeWib: "16.00 WIB", hourWib: 16, minuteWib: 0, targetCount: 5 },
  { slot: "malam", label: "Batch Malam", timeWib: "19.30 WIB", hourWib: 19, minuteWib: 30, targetCount: 5 },
];

export const STATUS_LABELS: Record<string, string> = {
  draft: "Draft",
  menunggu_persetujuan: "Menunggu Persetujuan",
  tayang: "Tayang",
  pending: "Pending",
  revisi: "Revisi",
  tolak: "Tolak",
  hold: "Hold",
};

export const SUPPORTER_LINE = "Didukung oleh ASPEKINDO & ASDAMKINDO";
export const ASPEKINDO_FULL = "ASPEKINDO = Akselerasi Seluruh Pemborongan Konstituen Indonesia";
export const ASDAMKINDO_FULL = "ASDAMKINDO = Aspirasi Sumber Daya Manusia Kontraktor Indonesia";

export const PKB_PUB_GUARDRAILS: string[] = [
  "Tinjauan manusia wajib dilakukan oleh editor/verifikator sebelum materi pembelajaran dibagikan kepada peserta.",
  "Menonton rekaman atau membaca artikel tidak otomatis terhitung sebagai pemenuhan PKB/PUB terverifikasi.",
  "Sertifikat kursus bila disebut adalah sertifikat penyelesaian kursus, bukan bukti pemenuhan resmi.",
  "Jalur PKB ASDAMKINDO (SKK jenjang 7-9) dan jalur PUB ASPEKINDO (BUJK) dipisahkan secara tegas dan tidak dicampur.",
];

export const PIPELINE_STAGES = [
  {
    step: 1,
    name: "Riset",
    role: "Memetakan masalah nyata kontraktor dan tenaga ahli per wilayah prioritas, memilih topik yang berdampak praktis dan relevan dengan regulasi.",
    qualityGate: "Topik harus relevan bagi pelaku konstruksi, memiliki jangkar regulasi atau kebutuhan praktis, dan bukan advertorial terselubung.",
  },
  {
    step: 2,
    name: "Kolektor",
    role: "Mengumpulkan dokumen sumber primer (Tier 1: kementerian, LPJK, LKPP, peraturan resmi) serta sinyal lapangan (Tier 2). Media sosial hanya sinyal awal, bukan bukti tunggal.",
    qualityGate: "Minimal satu sumber primer atau sumber terverifikasi tercatat lengkap dengan tautan, tingkat kepercayaan, dan catatan verifikasi.",
  },
  {
    step: 3,
    name: "Penulis",
    role: "Menyusun naskah mengikuti struktur wajib: Masalah pembaca -> Fakta terverifikasi -> Sumber -> Dampak praktis -> Langkah berikutnya -> Tautan terkait Gustafta bila relevan.",
    qualityGate: "Tidak ada berita kering, tidak ada klaim tanpa sumber, tidak mengarang angka/kutipan/harga, serta melampirkan kredit & lisensi gambar.",
  },
  {
    step: 4,
    name: "Editor",
    role: "Memeriksa akurasi fakta, kelengkapan validasi prasyarat tayang, meninjau artikel berstatus Hold secara manual, dan menetapkan keputusan per batch (Tayang/Pending/Revisi/Tolak).",
    qualityGate: "Persetujuan batch tidak boleh melewati aturan Hold. Artikel hanya tayang ke publik bila status Tayang, lolos validasi, dan jadwal terbit WIB telah lewat.",
  },
];

export const HOLD_RULES = [
  {
    code: "klaim_tanpa_sumber",
    title: "Klaim Tanpa Sumber",
    description: "Artikel belum mencantumkan nama sumber utama atau catatan fakta terverifikasi.",
    resolution: "Lengkapi sumber primer/Tier 1, tautan rujukan, dan verifikasi ulang oleh Editor sebelum membuka Hold.",
  },
  {
    code: "topik_sensitif",
    title: "Topik Sensitif / Risiko Hukum",
    description: "Artikel menyentuh dugaan pelanggaran hukum, sengketa kontrak, kecelakaan fatal, atau isu reputasi sensitif.",
    resolution: "Wajib dibaca penuh oleh Editor manusia, pastikan asas keberimbangan dan dokumen resmi, lalu centang konfirmasi tinjauan manusia.",
  },
  {
    code: "dugaan_duplikat",
    title: "Dugaan Duplikat",
    description: "Judul atau slug sangat mirip dengan artikel yang sudah ada dalam basis data redaksi.",
    resolution: "Bandingkan dengan arsip artikel yang sudah ada; gabungkan sudut pandang atau ubah fokus sebelum diterbitkan.",
  },
  {
    code: "foto_tanpa_lisensi",
    title: "Foto Tanpa Lisensi / Kredit",
    description: "Kredit fotografer/ilustrator atau keterangan lisensi gambar sampul belum diisi.",
    resolution: "Isi kredit dan lisensi gambar yang sah (atau gunakan ilustrasi internal berlisensi) sebelum menayangkan.",
  },
  {
    code: "plafon_biaya",
    title: "Plafon Biaya / Klaim Angka Komersial",
    description: "Naskah menyebut estimasi biaya, tarif, atau angka komersial yang berisiko menyesatkan atau melewati batas kebijakan redaksi.",
    resolution: "Verifikasi sumber resmi angka atau hapus klaim harga yang tidak terverifikasi; jangan pernah mengarang harga atau janji kelulusan.",
  },
];

export function getCategoryName(slug: string): string {
  return CATEGORIES.find((c) => c.slug === slug)?.name ?? slug;
}

export function getRegionName(slug: string): string {
  return REGIONS.find((r) => r.slug === slug)?.name ?? slug;
}

export function getBatchLabel(slot: string): string {
  const b = BATCHES.find((item) => item.slot === slot);
  return b ? `${b.label} (${b.timeWib})` : slot;
}

export function getSiteUrl(reqHost?: string): string {
  const configured = process.env["SITE_URL"]?.trim();
  if (configured) {
    return configured.replace(/\/+$/, "");
  }
  const canonicalHost = process.env["CANONICAL_HOST"]?.trim();
  if (canonicalHost) {
    return `https://${canonicalHost.replace(/^https?:\/\//, "").replace(/\/+$/, "")}`;
  }
  if (reqHost) {
    const protocol = reqHost.includes("localhost") ? "http" : "https";
    return `${protocol}://${reqHost}`;
  }
  return "https://kabarkonstruksi.gustafta.my.id";
}

export function getCanonicalHost(): string {
  const canonicalHost = process.env["CANONICAL_HOST"]?.trim();
  if (canonicalHost) {
    return canonicalHost.replace(/^https?:\/\//, "").replace(/\/+$/, "");
  }
  const siteUrl = process.env["SITE_URL"]?.trim();
  if (siteUrl) {
    try {
      return new URL(siteUrl).host;
    } catch {
      return siteUrl;
    }
  }
  return "belum-ditetapkan (set SITE_URL atau CANONICAL_HOST)";
}

export function getAlternateHosts(): string[] {
  const raw = process.env["ALTERNATE_HOSTS"]?.trim();
  if (!raw) {
    return ["kabarkonstruksi.gustafta.my.id", "kabarkonstruksi.aspekindo.id"];
  }
  return raw
    .split(",")
    .map((s) => s.trim())
    .filter(Boolean);
}

export function getWibNow(): Date {
  return new Date();
}

export function formatWibDateLabel(date: Date = new Date()): string {
  return new Intl.DateTimeFormat("id-ID", {
    timeZone: "Asia/Jakarta",
    weekday: "long",
    day: "numeric",
    month: "long",
    year: "numeric",
  }).format(date);
}

export function getNextBatchInfo(now: Date = new Date()): { label: string; timeWib: string } {
  const formatter = new Intl.DateTimeFormat("en-GB", {
    timeZone: "Asia/Jakarta",
    hour: "2-digit",
    minute: "2-digit",
    hour12: false,
  });
  const parts = formatter.format(now).split(":");
  const currentMinutes = Number(parts[0]) * 60 + Number(parts[1]);

  for (const batch of BATCHES) {
    const batchMinutes = batch.hourWib * 60 + batch.minuteWib;
    if (batchMinutes > currentMinutes) {
      return { label: batch.label, timeWib: batch.timeWib };
    }
  }
  return { label: `${BATCHES[0].label} (Besok)`, timeWib: BATCHES[0].timeWib };
}
