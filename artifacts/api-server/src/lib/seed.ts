import { eq, inArray } from "drizzle-orm";
import {
  db,
  articlesTable,
  relatedProductsTable,
  editorialSourcesTable,
  sitePagesTable,
  portalSettingsTable,
} from "@workspace/db";
import {
  SUPPORTER_LINE,
  ASPEKINDO_FULL,
  ASDAMKINDO_FULL,
} from "./constants";

const DEFAULT_PAGES = [
  {
    slug: "tentang",
    title: "Tentang KabarKonstruksi",
    subtitle: "Media online harian independen bidang bisnis dan profesi konstruksi Indonesia",
    content: `KabarKonstruksi adalah media online harian yang berfokus pada bisnis konstruksi, kepatuhan badan usaha jasa konstruksi (BUJK), pengembangan kompetensi tenaga kerja konstruksi (SKK), pengadaan/tender, regulasi, serta keselamatan dan mutu konstruksi di Indonesia.

Editorial KabarKonstruksi berdiri mandiri dan terpisah dari Gustafta. Setiap artikel disusun dengan prinsip jurnalisme netral, fakta terverifikasi, penyebutan sumber yang jelas, dampak praktis bagi pembaca, serta langkah konkret yang dapat ditindaklanjuti. Orientasi pengenalan produk Gustafta dijalankan lewat pilihan topik yang relevan dan tautan terkait yang terpisah secara visual — bukan advertorial terselubung, tanpa janji kelulusan sertifikasi, dan tanpa mengarang harga atau klaim hasil.

Transparansi Redaksi & Pengawasan Manusia:
Proses riset, pengumpulan rujukan, dan penyusunan draf dapat dibantu alur kerja terstruktur dan sistem AI pada fase pengembangan berikutnya, tetapi seluruh pemeriksaan fakta terhadap sumber primer (Tier 1/Tingkat A), penyuntingan, peninjauan artikel Hold/sensitif, serta keputusan tayang tetap berada di bawah kendali dan tanggung jawab manusia (Redaksi KabarKonstruksi).

${SUPPORTER_LINE}
- ${ASPEKINDO_FULL}
- ${ASDAMKINDO_FULL}

Catatan editorial: Dukungan organisasi di atas bukan byline artikel dan tidak mengubah independensi maupun tanggung jawab editorial KabarKonstruksi.

Ritme Publikasi & Rencana Alamat Portal:
Redaksi menargetkan 4 batch harian (Pagi 08.00 WIB, Siang 12.00 WIB, Sore 16.00 WIB, dan Malam 19.30 WIB) dengan target 5 artikel per batch atau 20 artikel per hari, mencakup 10 wilayah prioritas konstruksi Indonesia termasuk Pekanbaru. Rencana alamat portal mencakup kabarkonstruksi.gustafta.my.id dan kabarkonstruksi.aspekindo.id; pengaturan DNS serta alamat utama (canonical) belum diputuskan dan dapat dikonfigurasi melalui variabel lingkungan tanpa mengubah kode. Pengelolaan media sosial Facebook dan Instagram dilakukan secara manual oleh redaksi (tidak terhubung otomatis).`,
  },
  {
    slug: "redaksi-etika",
    title: "Redaksi & Kode Etik",
    subtitle: "Standar verifikasi, independensi, dan gerbang kualitas redaksi KabarKonstruksi",
    content: `1. Independensi Editorial
KabarKonstruksi memisahkan secara tegas antara ruang redaksi dan etalase produk/tautan terkait Gustafta. Tidak ada artikel berbayar yang disamarkan sebagai berita, tidak ada janji kelulusan sertifikasi atau uji kompetensi, dan tidak ada angka harga, testimoni, atau klaim hasil yang dikarang.

2. Alur Kerja 4 Tahap (Pipeline)
Setiap naskah melalui empat tahap: Riset -> Kolektor -> Penulis -> Editor. Sumber resmi/primer (Tier 1 seperti peraturan pemerintah, Kementerian PUPR, LPJK, LKPP, Kemnaker) selalu didahulukan. Media sosial hanya diperlakukan sebagai sinyal awal dan tidak pernah menjadi bukti tunggal.

3. Aturan Hold Wajib Tinjauan Manusia
Artikel otomatis ditahan (Hold) jika mengandung klaim tanpa sumber, topik sensitif/hukum, dugaan duplikat, gambar tanpa kredit/lisensi, atau klaim biaya/komersial yang belum terverifikasi. Artikel berstatus Hold wajib dibaca langsung oleh Editor manusia dan tidak dapat lolos melalui persetujuan massal (batch).

4. Transparansi Prototipe
Selama fase pratinjau/uji coba, seluruh artikel edukasi contoh diberi label jelas "CONTOH/PROTOTIPE" agar pembaca dapat membedakannya dari liputan berita aktual.`,
  },
  {
    slug: "kontak",
    title: "Kontak Redaksi",
    subtitle: "Saluran korespondensi pembaca, hak jawab, dan masukan topik wilayah",
    content: `Redaksi KabarKonstruksi menerima masukan isu konstruksi daerah, klarifikasi dokumen regulasi, permintaan hak jawab, serta usulan topik PKB-PUB Kontekstual dari pelaku usaha dan tenaga ahli konstruksi di seluruh Indonesia.

Saluran Resmi (sesuaikan sebelum peluncuran publik):
- Surel Redaksi: redaksi@kabarkonstruksi.example.id (placeholder — ubah melalui Admin Halaman)
- Koreksi & Hak Jawab: koreksi@kabarkonstruksi.example.id (placeholder — ubah melalui Admin Halaman)
- Cakupan Wilayah Prioritas: Jadobetabek, Bandung, Surabaya, Medan, Pekanbaru, Makassar, Semarang-Solo-Yogyakarta, Palembang, Banjarmasin, dan Manado.

Catatan: Akun media sosial Facebook dan Instagram dikelola secara manual oleh redaksi dan tidak terhubung secara otomatis ke sistem portal ini.`,
  },
  {
    slug: "kebijakan-koreksi",
    title: "Kebijakan Koreksi & Hak Jawab",
    subtitle: "Komitmen perbaikan fakta secara transparan dan terdokumentasi",
    content: `KabarKonstruksi berkomitmen pada akurasi fakta dan rujukan regulasi. Apabila ditemukan kekeliruan data, penyebutan pasal peraturan, kredit gambar, atau konteks wilayah:

1. Pembaca atau pihak terkait dapat mengirimkan permintaan koreksi disertai bukti dokumen primer ke alamat koreksi redaksi.
2. Editor akan memverifikasi klaim terhadap sumber Tier 1 terkait.
3. Artikel yang dikoreksi akan diperbarui beserta catatan waktu pembaruan dan riwayat keputusan redaksi yang tersimpan di sistem.
4. Hak jawab dimuat secara proporsional dengan tetap menjunjung asas keberimbangan.`,
  },
  {
    slug: "privasi",
    title: "Kebijakan Privasi",
    subtitle: "Pengelolaan data pengunjung dan keamanan sistem KabarKonstruksi",
    content: `KabarKonstruksi tidak mewajibkan pembaca membuat akun untuk membaca berita, kategori, wilayah, maupun halaman PKB-PUB Kontekstual.

1. Data Sesi Redaksi: Cookie sesi HTTP-only hanya digunakan untuk autentikasi staf Redaksi/Admin yang berwenang.
2. Tautan Eksternal: Portal ini memuat tautan rujukan ke situs sumber regulasi resmi dan tautan terkait produk Gustafta yang dapat dikonfigurasi admin. KabarKonstruksi tidak mengakses atau berbagi basis data dengan aplikasi eksternal mana pun.
3. Keamanan Konten: Seluruh input redaksi disanitasi di sisi server dan divalidasi sebelum disimpan.`,
  },
];

const DEFAULT_PRODUCTS = [
  {
    slug: "cek-kesiapan-sbu",
    name: "Cek Kesiapan SBU",
    shortDescription:
      "Layanan pemetaan awal kelengkapan dokumen, klasifikasi, subklasifikasi, dan gap pemenuhan persyaratan SBU bagi BUJK sebelum pengajuan resmi.",
    targetUrl: "https://gustafta.example.id/produk/cek-kesiapan-sbu",
    categoryTag: "sbu",
    isActive: true,
    sortOrder: 1,
  },
  {
    slug: "lms-pub-aspekindo",
    name: "LMS Pembelajaran PUB (ASPEKINDO)",
    shortDescription:
      "Ruang pembelajaran terstruktur Pengembangan Usaha Berkelanjutan (PUB) untuk BUJK. Sertifikat kursus merupakan sertifikat penyelesaian kursus, bukan bukti pemenuhan resmi.",
    targetUrl: "https://gustafta.example.id/produk/lms-pub",
    categoryTag: "pub",
    isActive: true,
    sortOrder: 2,
  },
  {
    slug: "lms-smap-bujk",
    name: "LMS Pembelajaran SMAP untuk BUJK",
    shortDescription:
      "Materi pembelajaran dan perangkat kerja implementasi Sistem Manajemen Anti Penyuapan (SMAP) ISO 37001 bagi badan usaha jasa konstruksi.",
    targetUrl: "https://gustafta.example.id/produk/lms-smap",
    categoryTag: "sbu",
    isActive: true,
    sortOrder: 3,
  },
  {
    slug: "persiapan-uji-kompetensi-skk",
    name: "Persiapan Uji Kompetensi SKK",
    shortDescription:
      "Pendampingan penyusunan portofolio, pemahaman unit kompetensi, dan latihan studi kasus bagi calon peserta uji SKK Konstruksi (tanpa janji kelulusan).",
    targetUrl: "https://gustafta.example.id/produk/persiapan-uji-skk",
    categoryTag: "skk",
    isActive: true,
    sortOrder: 4,
  },
  {
    slug: "lms-pkb-asdamkindo",
    name: "LMS Pembelajaran PKB (ASDAMKINDO)",
    shortDescription:
      "Materi Pengembangan Keprofesian Berkelanjutan (PKB) kontekstual bagi tenaga ahli SKK jenjang 7-9. Menonton rekaman tidak otomatis terhitung pemenuhan PKB terverifikasi.",
    targetUrl: "https://gustafta.example.id/produk/lms-pkb",
    categoryTag: "pkb",
    isActive: true,
    sortOrder: 5,
  },
  {
    slug: "exum-pkb",
    name: "EXUM-PKB",
    shortDescription:
      "Alat bantu pencatatan, rekapitulasi portofolio kegiatan belajar, dan dokumentasi persiapan pelaporan PKB tenaga ahli konstruksi.",
    targetUrl: "https://gustafta.example.id/produk/exum-pkb",
    categoryTag: "pkb",
    isActive: true,
    sortOrder: 6,
  },
];

const DEFAULT_SOURCES = [
  // === 17 SUMBER TINGKAT A — RESMI NASIONAL (Tier 1) ===
  {
    name: "Kementerian Pekerjaan Umum (PU)",
    url: "https://pu.go.id",
    tier: "tier_1",
    sourceType: "Tingkat A — Resmi Nasional (Tiap batch)",
    regionScope: "Nasional",
    verificationNotes: "Kebijakan, proyek strategis, dan siaran pers infrastruktur nasional.",
    isActive: true,
  },
  {
    name: "Kementerian Pekerjaan Umum / JDIH PUPR",
    url: "https://jdih.pu.go.id",
    tier: "tier_1",
    sourceType: "Tingkat A — Regulasi Resmi (Harian)",
    regionScope: "Nasional",
    verificationNotes: "Teks peraturan bidang PU, UU Jasa Konstruksi, PP, Permen PUPR, dan standar SMKK/SBU/SKK.",
    isActive: true,
  },
  {
    name: "Lembaga Pengembangan Jasa Konstruksi (LPJK)",
    url: "https://lpjk.pu.go.id",
    tier: "tier_1",
    sourceType: "Tingkat A — Regulator Sertifikasi (Harian)",
    regionScope: "Nasional",
    verificationNotes: "Rujukan resmi SBU, SKK, PKB, PUB, lisensi LSBU/LSP, dan data badan usaha.",
    isActive: true,
  },
  {
    name: "Portal Peraturan Indonesia",
    url: "https://peraturan.go.id",
    tier: "tier_1",
    sourceType: "Tingkat A — Regulasi Nasional (Harian)",
    regionScope: "Nasional",
    verificationNotes: "Peraturan baru lintas kementerian yang berdampak pada sektor jasa konstruksi.",
    isActive: true,
  },
  {
    name: "Lembaga Kebijakan Pengadaan Barang/Jasa Pemerintah (LKPP)",
    url: "https://lkpp.go.id",
    tier: "tier_1",
    sourceType: "Tingkat A — Regulator Pengadaan (Harian)",
    regionScope: "Nasional",
    verificationNotes: "Kebijakan pengadaan barang/jasa pemerintah, dokumen pemilihan, dan aturan sanksi.",
    isActive: true,
  },
  {
    name: "INAPROC — Portal Pengadaan Nasional",
    url: "https://inaproc.id",
    tier: "tier_1",
    sourceType: "Tingkat A — Pengadaan Nasional (Tiap batch)",
    regionScope: "Nasional",
    verificationNotes: "Agregat data pengadaan seluruh Indonesia (pengganti portal LPSE lama).",
    isActive: true,
  },
  {
    name: "SPSE INAPROC (v5 Terpusat)",
    url: "https://spse.inaproc.id",
    tier: "tier_1",
    sourceType: "Tingkat A — Tender Terpusat (Tiap batch)",
    regionScope: "Seluruh Indonesia (600+ LPSE)",
    verificationNotes: "Tender berjalan terpusat. Pengganti resmi alamat lama lpse.pu.go.id yang sudah gugur.",
    isActive: true,
  },
  {
    name: "SiRUP INAPROC",
    url: "https://sirup.inaproc.id",
    tier: "tier_1",
    sourceType: "Tingkat A — Rencana Umum Pengadaan (Harian)",
    regionScope: "Nasional & Daerah",
    verificationNotes: "Sinyal tender mendatang dari RUP. Pengganti resmi sirup.lkpp.go.id.",
    isActive: true,
  },
  {
    name: "e-Katalog INAPROC",
    url: "https://katalog.inaproc.id",
    tier: "tier_1",
    sourceType: "Tingkat A — Katalog Konstruksi (Mingguan)",
    regionScope: "Nasional",
    verificationNotes: "Katalog produk dan jasa konstruksi. Pengganti e-katalog.lkpp.go.id.",
    isActive: true,
  },
  {
    name: "SIKaP LKPP",
    url: "https://sikap.lkpp.go.id",
    tier: "tier_1",
    sourceType: "Tingkat A — Profil Penyedia (Mingguan)",
    regionScope: "Nasional",
    verificationNotes: "Kinerja dan profil penyedia jasa konstruksi resmi.",
    isActive: true,
  },
  {
    name: "Portal Perizinan Berusaha OSS-RBA",
    url: "https://oss.go.id",
    tier: "tier_1",
    sourceType: "Tingkat A — Perizinan Berusaha (Harian)",
    regionScope: "Nasional",
    verificationNotes: "Verifikasi NIB, KBLI jasa konstruksi, PB-UMKU, dan persyaratan dasar BUJK.",
    isActive: true,
  },
  {
    name: "Kementerian Investasi / BKPM",
    url: "https://bkpm.go.id",
    tier: "tier_1",
    sourceType: "Tingkat A — Investasi & Proyek (Harian)",
    regionScope: "Nasional",
    verificationNotes: "Investasi dan realisasi proyek infrastruktur/industri.",
    isActive: true,
  },
  {
    name: "BPS — Badan Pusat Statistik",
    url: "https://bps.go.id",
    tier: "tier_1",
    sourceType: "Tingkat A — Statistik Konstruksi (Mingguan)",
    regionScope: "Nasional & Wilayah",
    verificationNotes: "Statistik konstruksi, indeks kemahalan konstruksi, dan data wilayah.",
    isActive: true,
  },
  {
    name: "Kementerian Ketenagakerjaan (Kemnaker) — Bidang K3",
    url: "https://kemnaker.go.id",
    tier: "tier_1",
    sourceType: "Tingkat A — Keselamatan Kerja (Harian)",
    regionScope: "Nasional",
    verificationNotes: "Tenaga kerja, pelatihan, dan regulasi K3 proyek serta peralatan konstruksi.",
    isActive: true,
  },
  {
    name: "BNSP — Badan Nasional Sertifikasi Profesi",
    url: "https://bnsp.go.id",
    tier: "tier_1",
    sourceType: "Tingkat A — Sertifikasi Profesi (Mingguan)",
    regionScope: "Nasional",
    verificationNotes: "Rujukan resmi sertifikasi profesi dan skema LSP.",
    isActive: true,
  },
  {
    name: "Kementerian Keuangan (Kemenkeu)",
    url: "https://kemenkeu.go.id",
    tier: "tier_1",
    sourceType: "Tingkat A — Anggaran Infrastruktur (Harian)",
    regionScope: "Nasional",
    verificationNotes: "Data resmi APBN, TKDD, dan alokasi anggaran infrastruktur.",
    isActive: true,
  },
  {
    name: "Sekretariat Kabinet (Setkab)",
    url: "https://setkab.go.id",
    tier: "tier_1",
    sourceType: "Tingkat A — Kebijakan Pusat (Harian)",
    regionScope: "Nasional",
    verificationNotes: "Keputusan dan kebijakan resmi pemerintah pusat.",
    isActive: true,
  },

  // === SUMBER TINGKAT A — RESMI DAERAH (10 WILAYAH PRIORITAS, Tier 1) ===
  {
    name: "Portal Resmi Jadobetabek (DKI Jakarta, Depok, Bogor, Tangerang, Bekasi)",
    url: "https://jakarta.go.id",
    tier: "tier_1",
    sourceType: "Tingkat A — Pemda Wilayah Prioritas",
    regionScope: "Jadobetabek",
    verificationNotes: "Cakupan: jakarta.go.id, jabarprov.go.id, bantenprov.go.id, depok.go.id (bukan depokkota.go.id), kotabogor.go.id, bogorkab.go.id, tangerangkota.go.id, tangerangselatankota.go.id, bekasikota.go.id.",
    isActive: true,
  },
  {
    name: "Portal Pemprov Jabar & Pemkot Bandung",
    url: "https://bandung.go.id",
    tier: "tier_1",
    sourceType: "Tingkat A — Pemda Wilayah Prioritas",
    regionScope: "Bandung",
    verificationNotes: "jabarprov.go.id, bandung.go.id, bandungkab.go.id, cimahikota.go.id.",
    isActive: true,
  },
  {
    name: "Portal Pemprov Jatim & Pemkot Surabaya",
    url: "https://surabaya.go.id",
    tier: "tier_1",
    sourceType: "Tingkat A — Pemda Wilayah Prioritas",
    regionScope: "Surabaya",
    verificationNotes: "jatimprov.go.id, surabaya.go.id, sidoarjokab.go.id, gresikkab.go.id.",
    isActive: true,
  },
  {
    name: "Portal Pemprov Sumut & Pemkot Medan",
    url: "https://pemkomedan.go.id",
    tier: "tier_1",
    sourceType: "Tingkat A — Pemda Wilayah Prioritas",
    regionScope: "Medan",
    verificationNotes: "sumutprov.go.id, pemkomedan.go.id, deliserdangkab.go.id, binjaikota.go.id.",
    isActive: true,
  },
  {
    name: "Portal Pemprov Riau & Pemkot Pekanbaru",
    url: "https://pekanbaru.go.id",
    tier: "tier_1",
    sourceType: "Tingkat A — Pemda Wilayah Prioritas",
    regionScope: "Pekanbaru & Riau",
    verificationNotes: "Rujukan resmi riau.go.id & pekanbaru.go.id untuk proyek daerah dan pembinaan konstruksi Pekanbaru.",
    isActive: true,
  },
  {
    name: "Portal Pemprov Sulsel & Pemkot Makassar",
    url: "https://makassarkota.go.id",
    tier: "tier_1",
    sourceType: "Tingkat A — Pemda Wilayah Prioritas",
    regionScope: "Makassar",
    verificationNotes: "sulselprov.go.id & makassarkota.go.id.",
    isActive: true,
  },
  {
    name: "Portal Pemprov Jateng, DIY & Semarang-Solo-Yogyakarta",
    url: "https://semarangkota.go.id",
    tier: "tier_1",
    sourceType: "Tingkat A — Pemda Wilayah Prioritas",
    regionScope: "Semarang-Solo-Yogyakarta",
    verificationNotes: "jatengprov.go.id, jogjaprov.go.id, semarangkota.go.id, surakarta.go.id, jogjakota.go.id.",
    isActive: true,
  },
  {
    name: "Portal Pemprov Sumsel & Pemkot Palembang",
    url: "https://palembang.go.id",
    tier: "tier_1",
    sourceType: "Tingkat A — Pemda Wilayah Prioritas",
    regionScope: "Palembang",
    verificationNotes: "sumselprov.go.id & palembang.go.id.",
    isActive: true,
  },
  {
    name: "Portal Pemprov Kalsel & Pemkot Banjarmasin",
    url: "https://banjarmasinkota.go.id",
    tier: "tier_1",
    sourceType: "Tingkat A — Pemda Wilayah Prioritas",
    regionScope: "Banjarmasin",
    verificationNotes: "kalselprov.go.id & banjarmasinkota.go.id.",
    isActive: true,
  },
  {
    name: "Portal Pemprov Sulut & Pemkot Manado",
    url: "https://manadokota.go.id",
    tier: "tier_1",
    sourceType: "Tingkat A — Pemda Wilayah Prioritas",
    regionScope: "Manado",
    verificationNotes: "sulutprov.go.id & manadokota.go.id.",
    isActive: true,
  },

  // === 7 MEDIA TERVERIFIKASI TINGKAT B (Tier 2) ===
  {
    name: "Antara — Kantor Berita Nasional",
    url: "https://antaranews.com",
    tier: "tier_2",
    sourceType: "Tingkat B — Media Terverifikasi (Tiap batch)",
    regionScope: "Nasional & Biro Daerah",
    verificationNotes: "Jaringan biro daerah terluas; wajib atribusi dan pencocokan silang ke Tingkat A untuk klaim berdampak besar.",
    isActive: true,
  },
  {
    name: "Bisnis Indonesia",
    url: "https://bisnis.com",
    tier: "tier_2",
    sourceType: "Tingkat B — Media Terverifikasi (Tiap batch)",
    regionScope: "Nasional",
    verificationNotes: "Bisnis, tender, dan kinerja perusahaan konstruksi. Tulis ulang dengan atribusi.",
    isActive: true,
  },
  {
    name: "Kompas",
    url: "https://kompas.com",
    tier: "tier_2",
    sourceType: "Tingkat B — Media Terverifikasi (Harian)",
    regionScope: "Nasional & Daerah",
    verificationNotes: "Liputan proyek dan kebijakan dengan konteks mendalam. Wajib atribusi.",
    isActive: true,
  },
  {
    name: "Detik",
    url: "https://detik.com",
    tier: "tier_2",
    sourceType: "Tingkat B — Media Terverifikasi (Tiap batch)",
    regionScope: "Nasional & Daerah",
    verificationNotes: "Kecepatan peristiwa daerah dan infrastruktur; verifikasi silang sebelum kutip angka.",
    isActive: true,
  },
  {
    name: "Kontan",
    url: "https://kontan.co.id",
    tier: "tier_2",
    sourceType: "Tingkat B — Media Terverifikasi (Harian)",
    regionScope: "Nasional",
    verificationNotes: "Pasar, emiten konstruksi, dan anggaran proyek.",
    isActive: true,
  },
  {
    name: "CNBC Indonesia",
    url: "https://cnbcindonesia.com",
    tier: "tier_2",
    sourceType: "Tingkat B — Media Terverifikasi (Harian)",
    regionScope: "Nasional",
    verificationNotes: "Ekonomi dan proyek strategis nasional.",
    isActive: true,
  },
  {
    name: "Konstruksi Media",
    url: "https://konstruksimedia.com",
    tier: "tier_2",
    sourceType: "Tingkat B — Media Industri Konstruksi (Harian)",
    regionScope: "Nasional",
    verificationNotes: "Media khusus industri konstruksi dan infrastruktur.",
    isActive: true,
  },

  // === 11 SUMBER ASOSIASI & INDUSTRI TINGKAT C (Tier 2) ===
  {
    name: "GAPENSI — Gabungan Pelaksana Konstruksi Nasional Indonesia",
    url: "https://gapensi.or.id",
    tier: "tier_2",
    sourceType: "Tingkat C — Asosiasi Industri (Mingguan)",
    regionScope: "Nasional",
    verificationNotes: "Suara kontraktor & isu badan usaha. Klaim sepihak ditulis sebagai klaim pihak terkait.",
    isActive: true,
  },
  {
    name: "INKINDO — Ikatan Nasional Konsultan Indonesia",
    url: "https://inkindo.org",
    tier: "tier_2",
    sourceType: "Tingkat C — Asosiasi Konsultan (Mingguan)",
    regionScope: "Nasional",
    verificationNotes: "Profesi konsultan dan sertifikasi.",
    isActive: true,
  },
  {
    name: "Kadin Indonesia",
    url: "https://kadin.id",
    tier: "tier_2",
    sourceType: "Tingkat C — Asosiasi Dunia Usaha (Mingguan)",
    regionScope: "Nasional",
    verificationNotes: "Dunia usaha dan kebijakan ekonomi sektor konstruksi.",
    isActive: true,
  },
  {
    name: "Wijaya Karya (WIKA)",
    url: "https://wika.co.id",
    tier: "tier_2",
    sourceType: "Tingkat C — BUMN Karya (Harian)",
    regionScope: "Nasional",
    verificationNotes: "Pengumuman proyek & korporasi BUMN karya; klaim progres dicocokkan ke Tingkat A/B.",
    isActive: true,
  },
  {
    name: "PT PP (Persero)",
    url: "https://ptpp.co.id",
    tier: "tier_2",
    sourceType: "Tingkat C — BUMN Karya (Harian)",
    regionScope: "Nasional",
    verificationNotes: "Domain resmi ptpp.co.id (bukan pp.co.id). Pengumuman proyek & korporasi.",
    isActive: true,
  },
  {
    name: "Adhi Karya",
    url: "https://adhi.co.id",
    tier: "tier_2",
    sourceType: "Tingkat C — BUMN Karya (Harian)",
    regionScope: "Nasional",
    verificationNotes: "Pengumuman proyek dan korporasi BUMN karya.",
    isActive: true,
  },
  {
    name: "Waskita Karya",
    url: "https://waskita.co.id",
    tier: "tier_2",
    sourceType: "Tingkat C — BUMN Karya (Harian)",
    regionScope: "Nasional",
    verificationNotes: "Pengumuman proyek dan korporasi BUMN karya.",
    isActive: true,
  },
  {
    name: "Hutama Karya",
    url: "https://hutamakarya.com",
    tier: "tier_2",
    sourceType: "Tingkat C — BUMN Karya (Harian)",
    regionScope: "Nasional & Koridor Sumatera",
    verificationNotes: "Jalan tol Trans-Sumatera dan proyek infrastruktur.",
    isActive: true,
  },
  {
    name: "Brantas Abipraya",
    url: "https://brantas-abipraya.co.id",
    tier: "tier_2",
    sourceType: "Tingkat C — BUMN Karya (Mingguan)",
    regionScope: "Nasional",
    verificationNotes: "Pengumuman proyek infrastruktur air & konstruksi.",
    isActive: true,
  },
  {
    name: "Nindya Karya",
    url: "https://nindyakarya.co.id",
    tier: "tier_2",
    sourceType: "Tingkat C — BUMN Karya (Mingguan)",
    regionScope: "Nasional",
    verificationNotes: "Pengumuman proyek BUMN karya.",
    isActive: true,
  },
  {
    name: "Jasa Marga",
    url: "https://jasamarga.com",
    tier: "tier_2",
    sourceType: "Tingkat C — Operator Jalan Tol (Harian)",
    regionScope: "Nasional",
    verificationNotes: "Pembangunan jalan tol, tarif, dan layanan infrastruktur.",
    isActive: true,
  },
  {
    name: "Buletin Teknis & Sosialisasi Asosiasi Konstruksi (ASPEKINDO / ASDAMKINDO)",
    url: null,
    tier: "tier_2",
    sourceType: "Tingkat C — Asosiasi Badan Usaha & Profesi",
    regionScope: "Nasional & 10 Wilayah Prioritas",
    verificationNotes: "Wajib disandingkan dengan dokumen regulasi Tier 1 bila memuat interpretasi teknis atau jadwal pembinaan.",
    isActive: true,
  },
  {
    name: "Forum & Sinyal Lapangan Pelaku Proyek (Media Sosial / Grup Profesi)",
    url: null,
    tier: "tier_2",
    sourceType: "Sinyal Awal Lapangan (Non-Bukti)",
    regionScope: "10 Wilayah Prioritas",
    verificationNotes: "Hanya digunakan sebagai sinyal awal riset topik; DILARANG menjadi bukti tunggal penerbitan berita.",
    isActive: true,
  },
];

interface SampleArticleSeed {
  slug: string;
  title: string;
  summary: string;
  content: string;
  categorySlug: string;
  regionSlug: string;
  batchSlot: "pagi" | "siang" | "sore" | "malam";
  hoursAgo: number;
  readerProblem: string;
  verifiedFacts: string;
  sourceName: string | null;
  sourceUrl: string | null;
  verificationStatus: string;
  practicalImpact: string;
  nextSteps: string;
  productSlug: string | null;
  ctaText: string | null;
  coverImageCredit: string | null;
  coverImageLicense: string | null;
  pkbPubTrack: "none" | "pkb" | "pub";
  pkbPubNote: string | null;
  status: "tayang" | "menunggu_persetujuan" | "hold";
  holdReasons: string[];
  isFeatured: boolean;
  socialCaptionFb: string;
  socialCaptionIg: string;
  socialHashtags: string;
  socialSuggestedTime: string;
}

const SAMPLE_ARTICLES: SampleArticleSeed[] = [
  // ================= BATCH PAGI (5 artikel) =================
  {
    slug: "contoh-panduan-kesiapan-perpanjangan-sbu-sebelum-tenggat-jadobetabek",
    title: "[CONTOH] Panduan Audit Mandiri Kesiapan Perpanjangan SBU Sebelum Masa Berlaku Habis",
    summary: "Langkah sistematis bagi BUJK di Jadobetabek untuk memetakan kelengkapan dokumen penjualan tahunan, tenaga tetap, dan SMAP sebelum mengajukan perpanjangan SBU.",
    content: `<p><strong>Label Prototipe:</strong> Artikel ini adalah naskah edukasi CONTOH/PROTOTIPE untuk menguji alur redaksi KabarKonstruksi dan tidak merujuk pada peristiwa berita hari ini.</p>
<p>Banyak badan usaha jasa konstruksi (BUJK) baru memeriksa kelengkapan administrasi Sertifikat Badan Usaha (SBU) beberapa minggu menjelang masa berlaku berakhir. Keterlambatan pemutakhiran data KBLI di OSS-RBA atau ketidaksesuaian catatan tenaga kerja tetap bersertifikat (PJTBU/PJSKBU) sering membuat proses verifikasi tertunda saat jadwal tender sudah dekat.</p>
<p>Berdasarkan ketentuan perizinan berusaha berbasis risiko sektor konstruksi, pemenuhan standar SBU mencakup kesesuaian klasifikasi dan subklasifikasi, data penjualan tahunan yang terdokumentasi, kemampuan keuangan, serta kesiapan penerapan Sistem Manajemen Anti Penyuapan (SMAP) sesuai kualifikasi usaha.</p>
<p>Dengan melakukan pemeriksaan mandiri minimal tiga sampai enam bulan sebelum tenggat, manajemen BUJK memiliki ruang untuk merapikan arsip kontrak, memastikan status aktif SKK tenaga tetap, dan menuntaskan celah kepatuhan tanpa terburu-buru.</p>`,
    categorySlug: "sbu-sertifikasi",
    regionSlug: "jadobetabek",
    batchSlot: "pagi",
    hoursAgo: 6,
    readerProblem: "BUJK sering menghadapi penundaan verifikasi perpanjangan SBU karena dokumen penjualan tahunan, KBLI OSS, atau SKK penanggung jawab teknis belum sinkron saat tenggat sudah dekat.",
    verifiedFacts: "Persyaratan SBU dalam rezim perizinan berusaha berbasis risiko mengacu pada kesesuaian KBLI, klasifikasi/subklasifikasi, tenaga tetap bersertifikat, penjualan tahunan, dan pemenuhan standar SMAP sesuai ketentuan peraturan jasa konstruksi.",
    sourceName: "Kementerian Pekerjaan Umum / JDIH PUPR & Portal OSS-RBA",
    sourceUrl: "https://jdih.pu.go.id",
    verificationStatus: "terverifikasi",
    practicalImpact: "Menurunkan risiko gagal verifikasi administrasi yang dapat menghambat keikutsertaan BUJK pada paket tender berjalan.",
    nextSteps: "1. Periksa tanggal kedaluwarsa SBU dan status KBLI di OSS-RBA. 2. Cocokkan masa berlaku SKK PJTBU dan PJSKBU. 3. Lakukan pemetaan celah dokumen sebelum mendaftar ke LSBU.",
    productSlug: "cek-kesiapan-sbu",
    ctaText: "Pelajari layanan Cek Kesiapan SBU di Gustafta",
    coverImageCredit: "Ilustrasi Internal Redaksi KabarKonstruksi (Prototipe)",
    coverImageLicense: "Lisensi Internal Prototipe / Bebas Royalti",
    pkbPubTrack: "pub",
    pkbPubNote: "Bahan belajar kontekstual PUB ASPEKINDO untuk tata kelola kepatuhan BUJK wilayah Jadobetabek.",
    status: "tayang",
    holdReasons: [],
    isFeatured: true,
    socialCaptionFb: "[CONTOH/PROTOTIPE] Jangan tunggu SBU mendekati masa habis baru memeriksa arsip. Simak daftar periksa kesiapan perpanjangan SBU bagi BUJK agar sinkron antara OSS-RBA, penjualan tahunan, dan SKK tenaga tetap.",
    socialCaptionIg: "[CONTOH/PROTOTIPE] Checklist Kesiapan Perpanjangan SBU untuk BUJK. Geser poin penting: cek KBLI OSS, status aktif SKK PJTBU/PJSKBU, dan arsip penjualan tahunan sebelum daftar ke LSBU.",
    socialHashtags: "#KabarKonstruksi #SBUKonstruksi #BUJK #KesiapanSBU #KontraktorIndonesia",
    socialSuggestedTime: "08.15 WIB (Batch Pagi)",
  },
  {
    slug: "contoh-membaca-tenggat-skk-jenjang-7-9-pekanbaru",
    title: "[CONTOH] Membaca Tenggat Masa Berlaku SKK Jenjang 7-9 dan Perencanaan PKB di Pekanbaru",
    summary: "Panduan praktis bagi tenaga ahli konstruksi di Pekanbaru untuk memantau masa berlaku SKK serta menata catatan Pengembangan Keprofesian Berkelanjutan (PKB) sejak dini.",
    content: `<p><strong>Label Prototipe:</strong> Artikel ini adalah naskah edukasi CONTOH/PROTOTIPE dan tidak menggambarkan peristiwa berita aktual hari ini.</p>
<p>Tenaga ahli konstruksi jenjang 7, 8, dan 9 yang aktif menangani proyek infrastruktur, jalan, maupun bangunan gedung di Pekanbaru dan Riau kerap disibukkan oleh ritme lapangan hingga lupa mencatat kegiatan Pengembangan Keprofesian Berkelanjutan (PKB) secara berkala.</p>
<p>Padahal, dokumentasi PKB yang tersusun rapi jauh lebih mudah diverifikasi dibanding mengumpulkan bukti kegiatan secara mendadak menjelang perpanjangan SKK. Perlu dipahami pula bahwa mengikuti atau menonton materi rekaman pembelajaran tidak otomatis terhitung sebagai pemenuhan PKB terverifikasi tanpa prosedur pelaporan dan verifikasi resmi yang berlaku.</p>
<p>Tenaga ahli disarankan menyusun kalender tahunan kegiatan teknis, menyimpan bukti penugasan proyek, sertifikat kegiatan, dan melakukan rekapitulasi berkala agar kesiapan perpanjangan SKK tetap terjaga.</p>`,
    categorySlug: "skk-kompetensi",
    regionSlug: "pekanbaru",
    batchSlot: "pagi",
    hoursAgo: 5.5,
    readerProblem: "Tenaga ahli SKK jenjang 7-9 di lapangan sering kesulitan mengumpulkan bukti kegiatan PKB secara mendadak saat masa berlaku SKK mendekati akhir.",
    verifiedFacts: "SKK Konstruksi memiliki masa berlaku dan ketentuan perpanjangan yang memerlukan bukti pemenuhan persyaratan kompetensi serta PKB sesuai regulasi LPJK.",
    sourceName: "Lembaga Pengembangan Jasa Konstruksi (LPJK)",
    sourceUrl: "https://lpjk.pu.go.id",
    verificationStatus: "terverifikasi",
    practicalImpact: "Tenaga ahli di Pekanbaru dan Riau dapat menjaga status aktif SKK untuk penugasan PJTBU/PJSKBU maupun proyek tender daerah.",
    nextSteps: "1. Catat tanggal kedaluwarsa SKK saat ini. 2. Pisahkan folder bukti pengalaman proyek dan kegiatan PKB per tahun. 3. Pelajari unit kompetensi dan alur pelaporan resmi LPJK.",
    productSlug: "lms-pkb-asdamkindo",
    ctaText: "Lihat materi LMS PKB ASDAMKINDO & EXUM-PKB",
    coverImageCredit: "Ilustrasi Internal Redaksi KabarKonstruksi (Prototipe)",
    coverImageLicense: "Lisensi Internal Prototipe / Bebas Royalti",
    pkbPubTrack: "pkb",
    pkbPubNote: "Jalur PKB ASDAMKINDO khusus SKK jenjang 7-9 wilayah Pekanbaru & Riau.",
    status: "tayang",
    holdReasons: [],
    isFeatured: true,
    socialCaptionFb: "[CONTOH/PROTOTIPE] Tenaga ahli SKK jenjang 7-9 di Pekanbaru: merapikan catatan PKB sejak awal jauh lebih aman daripada menumpuk bukti menjelang perpanjangan SKK.",
    socialCaptionIg: "[CONTOH/PROTOTIPE] Tips menata kalender PKB bagi pemegang SKK jenjang 7-9 di Pekanbaru. Ingat: menonton rekaman tidak otomatis terhitung pemenuhan PKB terverifikasi.",
    socialHashtags: "#KabarKonstruksi #SKKKonstruksi #PKB #Pekanbaru #TenagaAhliKonstruksi",
    socialSuggestedTime: "08.30 WIB (Batch Pagi)",
  },
  {
    slug: "contoh-kelengkapan-dokumen-tender-konstruksi-bandung",
    title: "[CONTOH] Daftar Periksa Kelengkapan Dokumen Penawaran Tender Konstruksi agar Tidak Gugur Administrasi",
    summary: "Pola kesalahan administratif yang sering ditemui dalam evaluasi dokumen penawaran proyek dan cara tim estimator di Bandung menyiapkan verifikasi berlapis.",
    content: `<p><strong>Label Prototipe:</strong> Artikel ini merupakan materi edukasi CONTOH/PROTOTIPE untuk menguji struktur portal berita KabarKonstruksi.</p>
<p>Dalam pengadaan jasa konstruksi, gugur pada tahap evaluasi administrasi dan teknis sering terjadi bukan karena perusahaan tidak mampu mengerjakan proyek, melainkan karena ketidakcocokan dokumen antara SBU, daftar peralatan utama, personel manajerial, dan dokumen RKK (Rencana Keselamatan Konstruksi).</p>
<p>Mengacu pada dokumen pemilihan standar pengadaan barang dan jasa pemerintah, setiap persyaratan kualifikasi memiliki format dan bukti pendukung spesifik. Tim tender di Bandung dan Jawa Barat dapat menerapkan pemeriksaan silang dua lapis: lapis pertama oleh staf administrasi tender dan lapis kedua oleh penanggung jawab teknis sebelum unggah dokumen ke sistem pengadaan.</p>`,
    categorySlug: "tender-proyek",
    regionSlug: "bandung",
    batchSlot: "pagi",
    hoursAgo: 5,
    readerProblem: "Penawaran kontraktor sering gugur pada tahap administrasi atau teknis akibat ketidaksinkronan bukti personel, peralatan, dan dokumen RKK.",
    verifiedFacts: "Evaluasi pengadaan pekerjaan konstruksi menilai kesesuaian dokumen kualifikasi, subklasifikasi SBU, personel manajerial bersertifikat SKK, peralatan utama, dan RKK sesuai standar LKPP dan PUPR.",
    sourceName: "Lembaga Kebijakan Pengadaan Barang/Jasa Pemerintah (LKPP)",
    sourceUrl: "https://www.lkpp.go.id",
    verificationStatus: "terverifikasi",
    practicalImpact: "Mengurangi risiko diskualifikasi administratif yang membuang waktu dan biaya persiapan penawaran tim tender.",
    nextSteps: "1. Buat matriks kesesuaian dokumen pemilihan vs arsip perusahaan. 2. Verifikasi masa aktif SKK personel dan bukti kepemilikan/sewa alat. 3. Pastikan dokumen RKK spesifik terhadap lingkup pekerjaan.",
    productSlug: "cek-kesiapan-sbu",
    ctaText: "Cek kesiapan SBU dan kepatuhan BUJK",
    coverImageCredit: "Ilustrasi Internal Redaksi KabarKonstruksi (Prototipe)",
    coverImageLicense: "Lisensi Internal Prototipe / Bebas Royalti",
    pkbPubTrack: "none",
    pkbPubNote: null,
    status: "tayang",
    holdReasons: [],
    isFeatured: false,
    socialCaptionFb: "[CONTOH/PROTOTIPE] Gugur tender di tahap administrasi sering disebabkan detail kecil yang terlewat. Gunakan daftar periksa berlapis sebelum mengunggah dokumen penawaran.",
    socialCaptionIg: "[CONTOH/PROTOTIPE] 4 titik rawan gugur administrasi tender konstruksi: subklasifikasi SBU, SKK personel, bukti alat utama, dan RKK spesifik proyek.",
    socialHashtags: "#KabarKonstruksi #TenderKonstruksi #Pengadaan #Bandung #Kontraktor",
    socialSuggestedTime: "09.00 WIB (Batch Pagi)",
  },
  {
    slug: "contoh-penerapan-smkk-lapangan-proyek-gedung-surabaya",
    title: "[CONTOH] Memahami Komponen Inti SMKK pada Proyek Gedung Bertingkat di Surabaya",
    summary: "Ringkasan lima elemen Sistem Manajemen Keselamatan Konstruksi (SMKK) yang wajib diterjemahkan dari dokumen RKK menjadi praktik harian di lapangan.",
    content: `<p><strong>Label Prototipe:</strong> Artikel ini adalah naskah edukasi CONTOH/PROTOTIPE untuk demonstrasi portal KabarKonstruksi.</p>
<p>Dokumen Rencana Keselamatan Konstruksi (RKK) tidak boleh berhenti di lemari arsip proyek. Pada proyek bangunan gedung di kawasan padat seperti Surabaya, penerapan harian seperti identifikasi bahaya pekerjaan ketinggian, inspeksi perancah, dan briefing keselamatan pagi (toolbox meeting) menentukan tingkat kepatuhan mutu dan keselamatan kerja.</p>
<p>Lima elemen inti SMKK meliputi kepemimpinan dan partisipasi pekerja, perencanaan keselamatan konstruksi, dukungan keselamatan konstruksi, operasi keselamatan konstruksi, serta evaluasi kinerja keselamatan konstruksi. Seluruh catatan inspeksi lapangan perlu didokumentasikan secara rapi sebagai bagian dari laporan berkala proyek.</p>`,
    categorySlug: "k3-mutu",
    regionSlug: "surabaya",
    batchSlot: "pagi",
    hoursAgo: 4.8,
    readerProblem: "Dokumen RKK sering disusun sekadar memenuhi syarat tender tanpa panduan praktis untuk diterjemahkan menjadi inspeksi harian di lapangan.",
    verifiedFacts: "Sistem Manajemen Keselamatan Konstruksi (SMKK) diatur dalam regulasi Kementerian PUPR dengan lima elemen utama dan kewajiban penerapan RKK sepanjang siklus proyek.",
    sourceName: "Kementerian Pekerjaan Umum / JDIH PUPR & Kemnaker",
    sourceUrl: "https://jdih.pu.go.id",
    verificationStatus: "terverifikasi",
    practicalImpact: "Meningkatkan keselamatan pekerja lapangan dan kesiapan BUJK saat audit keselamatan konstruksi oleh pengguna jasa.",
    nextSteps: "1. Petakan IBPRP untuk pekerjaan berisiko tinggi. 2. Jadwalkan toolbox meeting harian dengan daftar hadir terdokumentasi. 3. Audit berkala APD dan kelayakan peralatan angkat-angkut.",
    productSlug: "lms-pub-aspekindo",
    ctaText: "Pelajari tata kelola mutu & PUB BUJK di LMS PUB",
    coverImageCredit: "Ilustrasi Internal Redaksi KabarKonstruksi (Prototipe)",
    coverImageLicense: "Lisensi Internal Prototipe / Bebas Royalti",
    pkbPubTrack: "pub",
    pkbPubNote: "Materi pembelajaran PUB ASPEKINDO untuk peningkatan mutu dan keselamatan BUJK di Surabaya.",
    status: "tayang",
    holdReasons: [],
    isFeatured: false,
    socialCaptionFb: "[CONTOH/PROTOTIPE] RKK bukan sekadar lampiran tender. Pelajari 5 elemen inti SMKK dan cara menerjemahkannya ke rutinitas lapangan proyek gedung.",
    socialCaptionIg: "[CONTOH/PROTOTIPE] 5 Elemen Inti SMKK di Proyek Konstruksi. Pastikan IBPRP dan toolbox meeting berjalan konsisten di lapangan.",
    socialHashtags: "#KabarKonstruksi #SMKK #K3Konstruksi #Surabaya #MutuKonstruksi",
    socialSuggestedTime: "09.30 WIB (Batch Pagi)",
  },
  {
    slug: "contoh-sinkronisasi-kbli-oss-dan-subklasifikasi-sbu-medan",
    title: "[CONTOH] Cara Memeriksa Kesesuaian KBLI OSS-RBA dengan Subklasifikasi SBU Bagi Kontraktor Medan",
    summary: "Panduan membaca pemetaan KBLI 5 digit di NIB terhadap kode subklasifikasi SBU agar pengajuan PB-UMKU tidak ditolak sistem.",
    content: `<p><strong>Label Prototipe:</strong> Artikel ini adalah naskah edukasi CONTOH/PROTOTIPE untuk menguji alur redaksi KabarKonstruksi.</p>
<p>Salah satu kendala teknis yang sering dilaporkan pengurus BUJK di Medan dan Sumatera Utara adalah ketidaksinkronan antara kode KBLI pada Nomor Induk Berusaha (NIB) di sistem OSS-RBA dengan subklasifikasi SBU yang hendak diajukan.</p>
<p>Sebelum mendaftarkan permohonan sertifikasi baru atau perubahan kualifikasi, manajemen BUJK perlu memastikan kode KBLI jasa konstruksi pada akta perusahaan dan NIB sudah sesuai dengan ruang lingkup pekerjaan yang ditargetkan, serta tidak tercampur dengan KBLI yang memiliki batasan khusus.</p>`,
    categorySlug: "regulasi",
    regionSlug: "medan",
    batchSlot: "pagi",
    hoursAgo: 4.5,
    readerProblem: "Pengajuan SBU di OSS-RBA sering tertahan karena kode KBLI di akta dan NIB belum sesuai dengan subklasifikasi SBU yang dipilih.",
    verifiedFacts: "Permohonan SBU terintegrasi melalui sistem perizinan berusaha berbasis risiko OSS-RBA sebagai PB-UMKU yang mensyaratkan kesesuaian kode KBLI.",
    sourceName: "Portal Perizinan Berusaha OSS-RBA",
    sourceUrl: "https://oss.go.id",
    verificationStatus: "terverifikasi",
    practicalImpact: "Mempercepat alur administrasi perizinan BUJK tanpa harus bolak-balik memperbaiki data NIB saat proses sertifikasi.",
    nextSteps: "1. Unduh NIB terbaru dan cocokkan daftar KBLI 5 digit. 2. Bandingkan dengan tabel subklasifikasi SBU. 3. Perbarui data akta/NIB terlebih dahulu bila ditemukan selisih.",
    productSlug: "cek-kesiapan-sbu",
    ctaText: "Gunakan panduan Cek Kesiapan SBU",
    coverImageCredit: "Ilustrasi Internal Redaksi KabarKonstruksi (Prototipe)",
    coverImageLicense: "Lisensi Internal Prototipe / Bebas Royalti",
    pkbPubTrack: "none",
    pkbPubNote: null,
    status: "tayang",
    holdReasons: [],
    isFeatured: false,
    socialCaptionFb: "[CONTOH/PROTOTIPE] Sebelum mengajukan SBU di OSS-RBA, pastikan kode KBLI di akta dan NIB sudah selaras dengan subklasifikasi yang dituju.",
    socialCaptionIg: "[CONTOH/PROTOTIPE] Cek kesesuaian KBLI OSS-RBA vs Subklasifikasi SBU agar permohonan PB-UMKU tidak tertahan.",
    socialHashtags: "#KabarKonstruksi #OSSRBA #KBLI #SBU #Medan",
    socialSuggestedTime: "10.00 WIB (Batch Pagi)",
  },

  // ================= BATCH SIANG (5 artikel) =================
  {
    slug: "contoh-memahami-dokumen-smap-iso-37001-bujk-makassar",
    title: "[CONTOH] Persiapan Dokumen Dasar SMAP (ISO 37001) bagi BUJK Menengah dan Besar di Makassar",
    summary: "Mengenal komitmen manajemen, penilaian risiko penyuapan, dan struktur fungsi kepatuhan yang dibutuhkan BUJK dalam menyiapkan SMAP.",
    content: `<p><strong>Label Prototipe:</strong> Artikel ini adalah naskah edukasi CONTOH/PROTOTIPE untuk menguji portal KabarKonstruksi.</p>
<p>Penerapan Sistem Manajemen Anti Penyuapan (SMAP) bukan sekadar syarat administratif untuk pemenuhan standar SBU pada kualifikasi tertentu, melainkan instrumen tata kelola yang melindungi direksi dan perusahaan dari risiko hukum dalam rantai pengadaan proyek.</p>
<p>Bagi BUJK di Makassar dan kawasan Indonesia Timur yang mulai membangun kerangka SMAP, langkah awal yang realistis meliputi penyusunan kebijakan anti penyuapan tertulis, penunjukan fungsi kepatuhan anti penyuapan (FKAP), pemetaan titik rawan penyuapan pada proses pengadaan dan subkontrak, serta pelatihan berkala bagi staf inti.</p>`,
    categorySlug: "bisnis-kontraktor",
    regionSlug: "makassar",
    batchSlot: "siang",
    hoursAgo: 4,
    readerProblem: "Banyak BUJK belum memahami dokumen minimum apa yang harus disiapkan terlebih dahulu untuk memulai penerapan SMAP secara terukur.",
    verifiedFacts: "Standar SMAP mengacu pada prinsip ISO 37001 dan menjadi bagian dari pemenuhan tata kelola anti penyuapan dalam regulasi jasa konstruksi sesuai kualifikasi BUJK.",
    sourceName: "Kementerian Pekerjaan Umum / JDIH PUPR",
    sourceUrl: "https://jdih.pu.go.id",
    verificationStatus: "terverifikasi",
    practicalImpact: "Membantu BUJK membangun kontrol internal pada proses tender, pembelian material, dan pengelolaan subkontraktor.",
    nextSteps: "1. Tetapkan kebijakan anti penyuapan yang ditandatangani pimpinan puncak. 2. Identifikasi fungsi kepatuhan (FKAP). 3. Lakukan penilaian risiko penyuapan per divisi proyek.",
    productSlug: "lms-smap-bujk",
    ctaText: "Pelajari modul LMS Pembelajaran SMAP untuk BUJK",
    coverImageCredit: "Ilustrasi Internal Redaksi KabarKonstruksi (Prototipe)",
    coverImageLicense: "Lisensi Internal Prototipe / Bebas Royalti",
    pkbPubTrack: "pub",
    pkbPubNote: "Jalur PUB ASPEKINDO: penguatan tata kelola dan SMAP bagi BUJK wilayah Makassar.",
    status: "tayang",
    holdReasons: [],
    isFeatured: true,
    socialCaptionFb: "[CONTOH/PROTOTIPE] Memulai SMAP (ISO 37001) di BUJK tidak harus rumit. Mulai dari kebijakan pimpinan, pemetaan risiko penyuapan, dan penunjukan FKAP.",
    socialCaptionIg: "[CONTOH/PROTOTIPE] 3 langkah awal menyiapkan SMAP bagi BUJK di Makassar dan Indonesia Timur.",
    socialHashtags: "#KabarKonstruksi #SMAP #ISO37001 #BUJK #Makassar",
    socialSuggestedTime: "12.15 WIB (Batch Siang)",
  },
  {
    slug: "contoh-persiapan-portofolio-uji-kompetensi-skk-semarang-solo-yogyakarta",
    title: "[CONTOH] Menyusun Portofolio Pengalaman Proyek untuk Persiapan Uji Kompetensi SKK di Koridor Joglosemar",
    summary: "Panduan merapikan surat referensi proyek, uraian tugas teknis, dan kesesuaian jabatan kerja sebelum mendaftar uji kompetensi SKK di LSP terlisensi.",
    content: `<p><strong>Label Prototipe:</strong> Artikel ini adalah naskah edukasi CONTOH/PROTOTIPE dan bukan liputan berita hari ini.</p>
<p>Calon peserta uji kompetensi SKK Konstruksi di wilayah Semarang, Solo, dan Yogyakarta sering kali memiliki pengalaman lapangan yang kuat, tetapi mengalami kesulitan saat menyusun portofolio tertulis yang sesuai dengan unit kompetensi jabatan kerja yang dilamar.</p>
<p>Asesor menilai kesesuaian bukti objektif — seperti surat keterangan pengalaman kerja yang mencantumkan peran teknis spesifik, ijazah pendidikan, dan pemahaman standar kerja. Persiapan portofolio yang jujur dan terstruktur membantu peserta menghadapi sesi wawancara maupun observasi dengan lebih tenang, tanpa pernah menjanjikan hasil kelulusan tertentu karena keputusan sepenuhnya berada pada asesor LSP terlisensi.</p>`,
    categorySlug: "skk-kompetensi",
    regionSlug: "semarang-solo-yogyakarta",
    batchSlot: "siang",
    hoursAgo: 3.8,
    readerProblem: "Tenaga teknis berpengalaman sering kesulitan memetakan pengalaman proyek lapangan ke dalam format bukti portofolio uji SKK.",
    verifiedFacts: "Uji kompetensi SKK dilaksanakan oleh Lembaga Sertifikasi Profesi (LSP) terlisensi LPJK berdasarkan standar kompetensi kerja nasional (SKKNI) dan jenjang kualifikasi.",
    sourceName: "Lembaga Pengembangan Jasa Konstruksi (LPJK)",
    sourceUrl: "https://lpjk.pu.go.id",
    verificationStatus: "terverifikasi",
    practicalImpact: "Peserta uji kompetensi dapat melengkapi berkas pendaftaran lebih rapi dan memahami ruang lingkup penilaian asesor.",
    nextSteps: "1. Pastikan jabatan kerja dan jenjang SKK sesuai latar pendidikan dan masa pengalaman. 2. Kumpulkan surat referensi proyek yang memuat rincian tugas teknis. 3. Pelajari unit kompetensi SKKNI terkait.",
    productSlug: "persiapan-uji-kompetensi-skk",
    ctaText: "Lihat panduan Persiapan Uji Kompetensi SKK",
    coverImageCredit: "Ilustrasi Internal Redaksi KabarKonstruksi (Prototipe)",
    coverImageLicense: "Lisensi Internal Prototipe / Bebas Royalti",
    pkbPubTrack: "pkb",
    pkbPubNote: "Jalur PKB ASDAMKINDO: pemetaan kompetensi tenaga ahli wilayah Semarang-Solo-Yogyakarta.",
    status: "tayang",
    holdReasons: [],
    isFeatured: false,
    socialCaptionFb: "[CONTOH/PROTOTIPE] Pengalaman lapangan kuat tetap perlu bukti portofolio yang rapi saat mendaftar uji SKK. Simak cara menyusunnya sesuai unit kompetensi.",
    socialCaptionIg: "[CONTOH/PROTOTIPE] Checklist portofolio persiapan uji kompetensi SKK untuk tenaga teknis di Semarang, Solo, dan Yogyakarta.",
    socialHashtags: "#KabarKonstruksi #UjiSKK #TenagaAhli #Joglosemar #Kompetensi",
    socialSuggestedTime: "12.30 WIB (Batch Siang)",
  },
  {
    slug: "contoh-manajemen-arus-kas-termin-proyek-palembang",
    title: "[CONTOH] Menjaga Arus Kas Kontraktor Saat Jeda Pencairan Termin Proyek Infrastruktur di Palembang",
    summary: "Strategi pencatatan kurva-S, dokumentasi opname pekerjaan, dan pengendalian pembelian material bagi BUJK agar kas operasional tetap sehat.",
    content: `<p><strong>Label Prototipe:</strong> Artikel ini adalah naskah edukasi CONTOH/PROTOTIPE untuk menguji portal berita KabarKonstruksi.</p>
<p>Tantangan klasik bisnis kontraktor di berbagai daerah, termasuk Palembang dan Sumatera Selatan, adalah ketimpangan waktu antara kewajiban pembayaran material/upah mingguan dengan jadwal pencairan termin proyek.</p>
<p>Keterlambatan pencairan termin sering dipicu oleh keterlambatan melengkapi dokumen pendukung berita acara kemajuan pekerjaan (backup data volume, foto progres bertanggal, dan hasil uji mutu laboratorium). Dengan menertibkan administrasi opname setiap minggu, kontraktor dapat mengajukan penagihan tepat waktu dan menekan kebutuhan pinjaman jangka pendek.</p>`,
    categorySlug: "bisnis-kontraktor",
    regionSlug: "palembang",
    batchSlot: "siang",
    hoursAgo: 3.5,
    readerProblem: "Keterlambatan pencairan termin sering dipicu oleh dokumen backup volume dan uji mutu yang baru dikumpulkan setelah progres tercapai.",
    verifiedFacts: "Pembayaran termin pekerjaan konstruksi mengacu pada ketentuan kontrak kerja konstruksi dan verifikasi berita acara kemajuan pekerjaan oleh direksi pekerjaan/konsultan pengawas.",
    sourceName: "Lembaga Kebijakan Pengadaan Barang/Jasa Pemerintah (LKPP)",
    sourceUrl: "https://www.lkpp.go.id",
    verificationStatus: "terverifikasi",
    practicalImpact: "Mempercepat siklus penagihan termin dan menjaga stabilitas arus kas operasional perusahaan kontraktor.",
    nextSteps: "1. Tetapkan jadwal kompilasi backup data volume mingguan. 2. Sinkronkan hasil uji mutu material sebelum batas opname. 3. Pisahkan proyeksi kas per proyek secara terpisah.",
    productSlug: "lms-pub-aspekindo",
    ctaText: "Pelajari penguatan manajemen usaha BUJK di LMS PUB",
    coverImageCredit: "Ilustrasi Internal Redaksi KabarKonstruksi (Prototipe)",
    coverImageLicense: "Lisensi Internal Prototipe / Bebas Royalti",
    pkbPubTrack: "none",
    pkbPubNote: null,
    status: "tayang",
    holdReasons: [],
    isFeatured: false,
    socialCaptionFb: "[CONTOH/PROTOTIPE] Arus kas kontraktor sering tertahan bukan karena proyek macet, melainkan dokumen opname termin yang terlambat dirapikan.",
    socialCaptionIg: "[CONTOH/PROTOTIPE] Tips menjaga arus kas termin proyek bagi kontraktor di Palembang: rapikan backup data volume setiap minggu.",
    socialHashtags: "#KabarKonstruksi #BisnisKontraktor #ArusKas #Palembang #BUJK",
    socialSuggestedTime: "13.00 WIB (Batch Siang)",
  },
  {
    slug: "contoh-pengawasan-mutu-tanah-lunak-banjarmasin",
    title: "[CONTOH] Pembelajaran Kontekstual Wilayah: Pengendalian Mutu Fondasi pada Lahan Rawa dan Tanah Lunak di Banjarmasin",
    summary: "Bagaimana karakteristik tanah lunak di Kalimantan Selatan dijadikan studi kasus pembelajaran kontekstual untuk perencanaan mutu dan mitigasi risiko konstruksi.",
    content: `<p><strong>Label Prototipe:</strong> Artikel ini adalah naskah edukasi CONTOH/PROTOTIPE dalam kerangka PKB-PUB Kontekstual.</p>
<p>Wilayah Banjarmasin dan Kalimantan Selatan memiliki karakteristik geoteknik lahan rawa serta tanah lunak yang menuntut ketelitian tinggi pada tahap penyelidikan tanah, desain fondasi, dan pengawasan mutu pemancangan maupun timbunan.</p>
<p>Dalam pendekatan PKB-PUB Kontekstual, isu teknis nyata wilayah seperti ini dapat diangkat sebagai bahan diskusi terstruktur: bagi tenaga ahli SKK jenjang 7-9 (jalur PKB ASDAMKINDO) fokusnya pada verifikasi desain geoteknik dan metode kerja, sedangkan bagi manajemen BUJK (jalur PUB ASPEKINDO) fokusnya pada pengendalian risiko kontrak dan pengawasan mutu lapangan. Seluruh materi pembelajaran wajib ditinjau manusia sebelum dibagikan.</p>`,
    categorySlug: "pkb-pub-kontekstual",
    regionSlug: "banjarmasin",
    batchSlot: "siang",
    hoursAgo: 3.2,
    readerProblem: "Pelaksanaan proyek pada tanah lunak dan lahan rawa memiliki risiko penurunan diferensial bila penyelidikan tanah dan pengawasan mutu tidak disiplin.",
    verifiedFacts: "Standar teknis geoteknik dan pengawasan mutu konstruksi diatur melalui SNI terkait geoteknik dan pedoman teknis Kementerian PUPR.",
    sourceName: "Kementerian Pekerjaan Umum / JDIH PUPR",
    sourceUrl: "https://jdih.pu.go.id",
    verificationStatus: "terverifikasi",
    practicalImpact: "Menjadikan tantangan geoteknik khas Banjarmasin sebagai kurikulum pembelajaran praktis yang langsung relevan dengan proyek setempat.",
    nextSteps: "1. Verifikasi data sondir/boring sebelum finalisasi metode fondasi. 2. Dokumentasikan pencatatan pemancangan dan monitoring penurunan. 3. Ikuti forum tinjauan teknis terverifikasi.",
    productSlug: "lms-pkb-asdamkindo",
    ctaText: "Jelajahi topik kontekstual di LMS PKB ASDAMKINDO",
    coverImageCredit: "Ilustrasi Internal Redaksi KabarKonstruksi (Prototipe)",
    coverImageLicense: "Lisensi Internal Prototipe / Bebas Royalti",
    pkbPubTrack: "pkb",
    pkbPubNote: "Jalur PKB ASDAMKINDO (SKK 7-9): studi kasus geoteknik tanah lunak wilayah Banjarmasin.",
    status: "tayang",
    holdReasons: [],
    isFeatured: false,
    socialCaptionFb: "[CONTOH/PROTOTIPE] Wilayah sebagai kurikulum: bagaimana karakter tanah lunak di Banjarmasin menjadi bahan belajar teknis pengendalian mutu fondasi.",
    socialCaptionIg: "[CONTOH/PROTOTIPE] PKB Kontekstual Banjarmasin: pengendalian mutu fondasi pada lahan rawa dan tanah lunak.",
    socialHashtags: "#KabarKonstruksi #PKBKontekstual #Banjarmasin #Geoteknik #MutuKonstruksi",
    socialSuggestedTime: "13.30 WIB (Batch Siang)",
  },
  {
    slug: "contoh-mitigasi-risiko-cuaca-ekstrem-proyek-manado",
    title: "[CONTOH] Mitigasi Risiko Hujan Lebat dan Lereng pada Pekerjaan Jalan di Wilayah Manado",
    summary: "Langkah operasional pengamanan drainase sementara, kestabilan lereng galian, dan pencatatan cuaca harian untuk proyek infrastruktur di Sulawesi Utara.",
    content: `<p><strong>Label Prototipe:</strong> Artikel ini adalah naskah edukasi CONTOH/PROTOTIPE untuk menguji struktur portal berita KabarKonstruksi.</p>
<p>Topografi berbukit dan curah hujan yang berubah cepat di wilayah Manado dan Sulawesi Utara membuat pekerjaan galian, timbunan, dan pemeliharaan jalan memerlukan rencana mitigasi cuaca yang terukur.</p>
<p>Selain memasang perlindungan lereng dan saluran drainase sementara untuk mencegah gerusan air permukaan, tim proyek wajib mencatat log cuaca harian secara objektif sebagai bagian dari laporan harian proyek yang disetujui pengawas. Dokumentasi ini penting baik untuk keselamatan pekerja maupun dasar evaluasi jadwal kontrak.</p>`,
    categorySlug: "daerah",
    regionSlug: "manado",
    batchSlot: "siang",
    hoursAgo: 3,
    readerProblem: "Curah hujan tinggi di area berlereng dapat memicu longsoran lokal galian dan sengketa jadwal bila log cuaca harian tidak terdokumentasi rapi.",
    verifiedFacts: "Pengendalian pekerjaan tanah dan pencatatan laporan harian proyek merupakan bagian standar spesifikasi umum pekerjaan jalan dan SMKK.",
    sourceName: "Kementerian Pekerjaan Umum / JDIH PUPR",
    sourceUrl: "https://jdih.pu.go.id",
    verificationStatus: "terverifikasi",
    practicalImpact: "Melindungi kestabilan pekerjaan galian-timbunan dan memberikan dasar administrasi yang sah apabila terjadi kendala cuaca ekstrem.",
    nextSteps: "1. Siapkan saluran drainase sementara sebelum membuka galian lebar. 2. Inspeksi kestabilan lereng setelah hujan deras. 3. Pastikan laporan harian cuaca ditandatangani para pihak.",
    productSlug: "lms-pub-aspekindo",
    ctaText: "Pelajari manajemen risiko proyek BUJK di LMS PUB",
    coverImageCredit: "Ilustrasi Internal Redaksi KabarKonstruksi (Prototipe)",
    coverImageLicense: "Lisensi Internal Prototipe / Bebas Royalti",
    pkbPubTrack: "pub",
    pkbPubNote: "Jalur PUB ASPEKINDO (BUJK): mitigasi risiko lapangan & kontrak wilayah Manado.",
    status: "tayang",
    holdReasons: [],
    isFeatured: false,
    socialCaptionFb: "[CONTOH/PROTOTIPE] Proyek jalan di area berlereng seperti Manado membutuhkan proteksi drainase sementara dan log cuaca harian yang disiplin.",
    socialCaptionIg: "[CONTOH/PROTOTIPE] Mitigasi risiko cuaca ekstrem & lereng pada proyek konstruksi wilayah Manado.",
    socialHashtags: "#KabarKonstruksi #KonstruksiDaerah #Manado #K3Konstruksi #Infrastruktur",
    socialSuggestedTime: "14.00 WIB (Batch Siang)",
  },

  // ================= BATCH SORE (5 artikel) =================
  {
    slug: "contoh-kurikulum-wilayah-pub-bujk-pekanbaru",
    title: "[CONTOH] PKB-PUB Kontekstual Pekanbaru: Memetakan Kesiapan Tata Kelola BUJK Menghadapi Proyek Koridor Sumatera",
    summary: "Studi tematik jalur PUB ASPEKINDO bagi BUJK di Pekanbaru tentang penguatan kapasitas organisasi, peralatan, dan kepatuhan administrasi proyek daerah.",
    content: `<p><strong>Label Prototipe:</strong> Artikel ini adalah naskah edukasi CONTOH/PROTOTIPE untuk halaman PKB-PUB Kontekstual KabarKonstruksi.</p>
<p>Sebagai simpul aktivitas ekonomi dan infrastruktur di koridor Sumatera Tengah, BUJK di Pekanbaru dan Riau menghadapi tuntutan peningkatan kapasitas manajerial — mulai dari pemeliharaan catatan pengalaman proyek, manajemen rantai pasok material, hingga pemenuhan kewajiban Pengembangan Usaha Berkelanjutan (PUB).</p>
<p>Melalui kerangka PUB ASPEKINDO yang terpisah secara tegas dari jalur PKB tenaga ahli, badan usaha dapat menjadikan isu operasional nyata di Pekanbaru sebagai pintu masuk pembenahan sistem internal. Perlu dicatat bahwa sertifikat kursus pembelajaran merupakan sertifikat penyelesaian kursus, bukan bukti pemenuhan resmi, dan seluruh materi harus melalui tinjauan manusia sebelum dibagikan.</p>`,
    categorySlug: "pkb-pub-kontekstual",
    regionSlug: "pekanbaru",
    batchSlot: "sore",
    hoursAgo: 2.5,
    readerProblem: "BUJK daerah di Pekanbaru membutuhkan kerangka pembelajaran organisasi yang kontekstual dengan tantangan proyek lokal, bukan sekadar teori umum.",
    verifiedFacts: "Pengembangan Usaha Berkelanjutan (PUB) ditujukan bagi badan usaha jasa konstruksi (BUJK) dan dibedakan dari Pengembangan Keprofesian Berkelanjutan (PKB) yang ditujukan bagi tenaga ahli pemegang SKK.",
    sourceName: "Dinas PUPR Provinsi Riau & LPJK",
    sourceUrl: "https://lpjk.pu.go.id",
    verificationStatus: "terverifikasi",
    practicalImpact: "Membantu pimpinan BUJK di Pekanbaru menyusun agenda peningkatan kapasitas perusahaan secara terukur sepanjang tahun.",
    nextSteps: "1. Petakan kebutuhan penguatan organisasi BUJK (administrasi, mutu, K3, SMAP). 2. Pisahkan rencana PUB perusahaan dari rencana PKB tenaga ahli. 3. Verifikasi ketentuan pelaporan resmi melalui kanal regulator.",
    productSlug: "lms-pub-aspekindo",
    ctaText: "Akses informasi LMS Pembelajaran PUB (ASPEKINDO)",
    coverImageCredit: "Ilustrasi Internal Redaksi KabarKonstruksi (Prototipe)",
    coverImageLicense: "Lisensi Internal Prototipe / Bebas Royalti",
    pkbPubTrack: "pub",
    pkbPubNote: "Jalur PUB ASPEKINDO (BUJK) — Wilayah Prioritas Pekanbaru.",
    status: "tayang",
    holdReasons: [],
    isFeatured: true,
    socialCaptionFb: "[CONTOH/PROTOTIPE] PUB untuk BUJK dan PKB untuk tenaga ahli SKK adalah dua jalur berbeda. Simak panduan kontekstual penguatan tata kelola BUJK di Pekanbaru.",
    socialCaptionIg: "[CONTOH/PROTOTIPE] PKB-PUB Kontekstual Pekanbaru: Fokus jalur PUB ASPEKINDO untuk peningkatan kapasitas BUJK.",
    socialHashtags: "#KabarKonstruksi #PUBASPEKINDO #Pekanbaru #BUJK #Riau",
    socialSuggestedTime: "16.15 WIB (Batch Sore)",
  },
  {
    slug: "contoh-pemahaman-pjtbu-dan-pjskbu-pada-sbu-nasional",
    title: "[CONTOH] Memahami Perbedaan Peran PJTBU dan PJSKBU dalam Struktur Kepatuhan BUJK Nasional",
    summary: "Penjelasan ringkas fungsi Penanggung Jawab Teknik Badan Usaha (PJTBU) dan Penanggung Jawab Subklasifikasi Badan Usaha (PJSKBU) beserta aturan penempatannya.",
    content: `<p><strong>Label Prototipe:</strong> Artikel ini adalah naskah edukasi CONTOH/PROTOTIPE dan tidak merujuk pada peristiwa berita aktual.</p>
<p>Dalam penyusunan dokumen SBU, masih banyak badan usaha yang tertukar antara peran Penanggung Jawab Teknik Badan Usaha (PJTBU) dengan Penanggung Jawab Subklasifikasi Badan Usaha (PJSKBU), termasuk ketentuan larangan rangkap jabatan lintas badan usaha.</p>
<p>Memastikan kesesuaian jenjang SKK tenaga tetap yang ditunjuk sebagai PJTBU dan PJSKBU serta memeriksa status penugasan mereka secara berkala menjadi kunci agar sertifikat badan usaha tidak mengalami kendala administratif di tengah pelaksanaan proyek.</p>`,
    categorySlug: "nasional",
    regionSlug: "jadobetabek",
    batchSlot: "sore",
    hoursAgo: 2.2,
    readerProblem: "BUJK kerap mengalami kendala verifikasi SBU akibat kekeliruan penempatan jenjang SKK untuk PJTBU dan PJSKBU atau status rangkap penugasan.",
    verifiedFacts: "Ketentuan penempatan PJTBU dan PJSKBU beserta persyaratan jenjang SKK diatur dalam peraturan pemerintah dan peraturan menteri bidang jasa konstruksi.",
    sourceName: "Kementerian Pekerjaan Umum / JDIH PUPR & LPJK",
    sourceUrl: "https://lpjk.pu.go.id",
    verificationStatus: "terverifikasi",
    practicalImpact: "Menghindari penolakan permohonan SBU dan menjaga kesinambungan legalitas teknis perusahaan.",
    nextSteps: "1. Periksa daftar nama PJTBU dan PJSKBU terdaftar pada SBU aktif. 2. Pastikan masa berlaku SKK seluruh tenaga tetap masih panjang. 3. Siapkan rencana regenerasi tenaga ahli internal.",
    productSlug: "cek-kesiapan-sbu",
    ctaText: "Periksa kelengkapan struktur SBU lewat Cek Kesiapan SBU",
    coverImageCredit: "Ilustrasi Internal Redaksi KabarKonstruksi (Prototipe)",
    coverImageLicense: "Lisensi Internal Prototipe / Bebas Royalti",
    pkbPubTrack: "none",
    pkbPubNote: null,
    status: "tayang",
    holdReasons: [],
    isFeatured: false,
    socialCaptionFb: "[CONTOH/PROTOTIPE] Masih sering tertukar antara PJTBU dan PJSKBU saat mengurus SBU? Simak ringkasan peran dan poin kepatuhannya.",
    socialCaptionIg: "[CONTOH/PROTOTIPE] Beda PJTBU vs PJSKBU dalam struktur kepatuhan BUJK nasional.",
    socialHashtags: "#KabarKonstruksi #PJTBU #PJSKBU #SBU #Nasional",
    socialSuggestedTime: "16.30 WIB (Batch Sore)",
  },
  {
    slug: "contoh-pencatatan-ekumulasi-kegiatan-exum-pkb-bandung",
    title: "[CONTOH] Menata Dokumentasi Bukti Belajar Tenaga Ahli Menggunakan Kerangka Rekapitulasi PKB di Bandung",
    summary: "Cara mengarsipkan sertifikat kegiatan, bukti publikasi teknis, dan penugasan proyek agar proses rekapitulasi PKB tenaga ahli jenjang 7-9 lebih tertib.",
    content: `<p><strong>Label Prototipe:</strong> Artikel ini adalah naskah edukasi CONTOH/PROTOTIPE untuk menguji fitur PKB-PUB Kontekstual.</p>
<p>Tenaga ahli konstruksi di Bandung yang aktif mengikuti seminar teknik, lokakarya regulasi, maupun proyek desain dan pengawasan sering kehilangan jejak bukti kegiatan karena dokumen tersebar di email, pesan instan, dan perangkat kerja berbeda.</p>
<p>Dengan membiasakan pencatatan terpusat berdasarkan kategori kegiatan dan tanggal pelaksanaan, tenaga ahli dapat memantau kelengkapan berkas pendukung sebelum mengajukan pelaporan PKB resmi. Ingat bahwa alat bantu pencatatan berfungsi membantu kerapian dokumen dan tidak menggantikan verifikasi resmi lembaga berwenang.</p>`,
    categorySlug: "pkb-pub-kontekstual",
    regionSlug: "bandung",
    batchSlot: "sore",
    hoursAgo: 2,
    readerProblem: "Bukti kegiatan teknis dan pelatihan tenaga ahli sering tercecer sehingga menyulitkan saat menyusun laporan PKB.",
    verifiedFacts: "Pelaporan PKB tenaga ahli konstruksi membutuhkan bukti kegiatan yang terdokumentasi dan diverifikasi sesuai ketentuan LPJK.",
    sourceName: "Lembaga Pengembangan Jasa Konstruksi (LPJK)",
    sourceUrl: "https://lpjk.pu.go.id",
    verificationStatus: "terverifikasi",
    practicalImpact: "Menghemat waktu administrasi tenaga ahli SKK jenjang 7-9 dan mengurangi risiko bukti kegiatan hilang.",
    nextSteps: "1. Buat indeks arsip digital per tahun untuk semua bukti kegiatan teknis. 2. Cantumkan tanggal, penyelenggara, dan peran dalam setiap dokumen. 3. Lakukan evaluasi triwulanan.",
    productSlug: "exum-pkb",
    ctaText: "Kenali alat bantu dokumentasi EXUM-PKB di Gustafta",
    coverImageCredit: "Ilustrasi Internal Redaksi KabarKonstruksi (Prototipe)",
    coverImageLicense: "Lisensi Internal Prototipe / Bebas Royalti",
    pkbPubTrack: "pkb",
    pkbPubNote: "Jalur PKB ASDAMKINDO (SKK 7-9): tata kelola portofolio & rekapitulasi kegiatan wilayah Bandung.",
    status: "tayang",
    holdReasons: [],
    isFeatured: false,
    socialCaptionFb: "[CONTOH/PROTOTIPE] Bukti seminar dan proyek sering tercecer? Begini cara menata arsip kegiatan PKB tenaga ahli jenjang 7-9 sejak awal.",
    socialCaptionIg: "[CONTOH/PROTOTIPE] Tips merapikan arsip bukti belajar PKB bagi tenaga ahli SKK di Bandung.",
    socialHashtags: "#KabarKonstruksi #EXUMPKB #PKBASDAMKINDO #Bandung #SKK",
    socialSuggestedTime: "17.00 WIB (Batch Sore)",
  },
  {
    slug: "contoh-audit-dokumen-kontrak-subkontraktor-surabaya",
    title: "[CONTOH] Poin Penting Perjanjian Subkontraktor agar Risiko Mutu dan K3 Tidak Membebani Kontraktor Utama",
    summary: "Klausul operasional yang perlu diperjelas dalam kontrak kerja sama subkontraktor spesialis di kawasan industri Surabaya dan Jawa Timur.",
    content: `<p><strong>Label Prototipe:</strong> Artikel ini adalah naskah edukasi CONTOH/PROTOTIPE untuk menguji portal KabarKonstruksi.</p>
<p>Pada proyek bangunan industri dan komersial di Surabaya, keterlibatan subkontraktor spesialis (mekanikal-elektrikal, struktur baja, hingga bekisting) merupakan hal lazim. Namun, perjanjian subkontrak yang terlalu singkat sering menimbulkan perselisihan mengenai tanggung jawab APD, standar mutu hasil kerja, dan jadwal perbaikan cacat mutu.</p>
<p>Kontraktor utama perlu memastikan ruang lingkup pekerjaan, standar spesifikasi teknis, kewajiban mematuhi RKK proyek, serta mekanisme retensi dan serah terima tertulis secara jelas sebelum pekerjaan dimulai.</p>`,
    categorySlug: "tender-proyek",
    regionSlug: "surabaya",
    batchSlot: "sore",
    hoursAgo: 1.8,
    readerProblem: "Perjanjian subkontrak yang tidak rinci sering memicu sengketa tanggung jawab keselamatan kerja dan perbaikan cacat mutu di lapangan.",
    verifiedFacts: "Pengaturan hubungan kerja sama antara penyedia jasa utama dan subpenyedia jasa diatur dalam kontrak kerja konstruksi serta ketentuan keselamatan konstruksi yang mengikat seluruh pihak di lokasi proyek.",
    sourceName: "Kementerian Pekerjaan Umum / JDIH PUPR",
    sourceUrl: "https://jdih.pu.go.id",
    verificationStatus: "terverifikasi",
    practicalImpact: "Memperjelas batas tanggung jawab mutu, jadwal, dan K3 antara kontraktor utama dan subkontraktor.",
    nextSteps: "1. Lampirkan spesifikasi teknis dan ringkasan RKK dalam kontrak subkontraktor. 2. Tetapkan kriteria serah terima parsial dan masa pemeliharaan. 3. Periksa kelayakan legalitas subkontraktor spesialis.",
    productSlug: "lms-smap-bujk",
    ctaText: "Pelajari tata kelola rantai pasok & SMAP BUJK",
    coverImageCredit: "Ilustrasi Internal Redaksi KabarKonstruksi (Prototipe)",
    coverImageLicense: "Lisensi Internal Prototipe / Bebas Royalti",
    pkbPubTrack: "none",
    pkbPubNote: null,
    status: "tayang",
    holdReasons: [],
    isFeatured: false,
    socialCaptionFb: "[CONTOH/PROTOTIPE] Kerja sama subkontraktor spesialis perlu klausul mutu dan K3 yang tegas sejak awal agar tidak menjadi beban di akhir proyek.",
    socialCaptionIg: "[CONTOH/PROTOTIPE] 4 poin penting kontrak subkontraktor untuk proyek industri di Surabaya.",
    socialHashtags: "#KabarKonstruksi #KontrakKonstruksi #Subkontraktor #Surabaya #BUJK",
    socialSuggestedTime: "17.30 WIB (Batch Sore)",
  },
  {
    slug: "contoh-draft-antrean-evaluasi-pengalaman-bujk-medan",
    title: "[CONTOH] Cara Mencatat Pengalaman Pekerjaan Konstruksi untuk Evaluasi Kualifikasi BUJK di Medan",
    summary: "Panduan menyusun daftar pengalaman proyek beserta BAST agar sah digunakan saat pemutakhiran data perusahaan dan tender berikutnya.",
    content: `<p><strong>Label Prototipe:</strong> Artikel ini adalah naskah edukasi CONTOH/PROTOTIPE yang ditempatkan pada status Menunggu Persetujuan untuk menguji antrean redaksi.</p>
<p>Berita Acara Serah Terima (BAST) pekerjaan pertama dan akhir merupakan bukti utama pengalaman badan usaha. Kontraktor di Medan perlu memastikan setiap kontrak yang telah selesai dicatat lengkap dengan nilai kontrak, subklasifikasi pekerjaan, dan identitas pengguna jasa agar siap dipakai pada evaluasi kualifikasi berikutnya.</p>`,
    categorySlug: "sbu-sertifikasi",
    regionSlug: "medan",
    batchSlot: "sore",
    hoursAgo: 1.5,
    readerProblem: "Arsip BAST proyek lama sering tidak tersimpan lengkap sehingga pengalaman perusahaan tidak dapat dihitung penuh saat evaluasi kualifikasi.",
    verifiedFacts: "Pengalaman badan usaha dibuktikan melalui kontrak kerja konstruksi dan berita acara serah terima pekerjaan yang sah.",
    sourceName: "Lembaga Kebijakan Pengadaan Barang/Jasa Pemerintah (LKPP)",
    sourceUrl: "https://www.lkpp.go.id",
    verificationStatus: "terverifikasi",
    practicalImpact: "Memastikan seluruh rekam jejak proyek perusahaan dapat diakui dalam pemutakhiran SBU maupun tender.",
    nextSteps: "1. Digitalisasi seluruh kontrak dan BAST dalam arsip terstruktur. 2. Cocokkan kode subklasifikasi setiap paket pekerjaan. 3. Perbarui rekap pengalaman setiap akhir semester.",
    productSlug: "cek-kesiapan-sbu",
    ctaText: "Cek kelengkapan dokumen pengalaman di Cek Kesiapan SBU",
    coverImageCredit: "Ilustrasi Internal Redaksi KabarKonstruksi (Prototipe)",
    coverImageLicense: "Lisensi Internal Prototipe / Bebas Royalti",
    pkbPubTrack: "none",
    pkbPubNote: null,
    status: "menunggu_persetujuan",
    holdReasons: [],
    isFeatured: false,
    socialCaptionFb: "[CONTOH/PROTOTIPE] Simpan kontrak dan BAST secara rapi agar seluruh pengalaman proyek BUJK dapat diakui saat evaluasi kualifikasi.",
    socialCaptionIg: "[CONTOH/PROTOTIPE] Tips arsip BAST & pengalaman proyek bagi kontraktor di Medan.",
    socialHashtags: "#KabarKonstruksi #BAST #SBU #Medan #Kontraktor",
    socialSuggestedTime: "18.00 WIB (Batch Sore)",
  },

  // ================= BATCH MALAM (5 artikel) =================
  {
    slug: "contoh-membaca-perubahan-regulasi-jasa-konstruksi-makassar",
    title: "[CONTOH] Panduan Membaca Hierarki Peraturan Jasa Konstruksi bagi Pengurus BUJK di Makassar",
    summary: "Cara membedakan ketentuan di tingkat Undang-Undang, Peraturan Pemerintah, Permen PUPR, dan surat edaran teknis agar tidak salah menafsirkan aturan.",
    content: `<p><strong>Label Prototipe:</strong> Artikel ini adalah naskah edukasi CONTOH/PROTOTIPE untuk menguji portal berita KabarKonstruksi.</p>
<p>Informasi mengenai perubahan syarat SBU, SKK, maupun pengadaan sering beredar cepat di grup percakapan dalam bentuk potongan tangkapan layar tanpa konteks. Pelaku usaha di Makassar dan wilayah lain kerap bingung membedakan mana aturan yang sudah berlaku resmi dan mana yang masih berupa rancangan atau imbauan.</p>
<p>Kebiasaan memeriksa naskah resmi melalui JDIH Kementerian PUPR dan pengumuman resmi LPJK membantu manajemen BUJK mengambil keputusan kepatuhan berdasarkan sumber Tier 1 yang dapat dipertanggungjawabkan.</p>`,
    categorySlug: "regulasi",
    regionSlug: "makassar",
    batchSlot: "malam",
    hoursAgo: 1.2,
    readerProblem: "Potongan informasi regulasi di media sosial sering menimbulkan kebingungan di kalangan kontraktor mengenai aturan yang benar-benar berlaku.",
    verifiedFacts: "Naskah peraturan perundang-undangan sektor konstruksi yang sah dipublikasikan melalui jaringan dokumentasi dan informasi hukum (JDIH) resmi pemerintah.",
    sourceName: "Kementerian Pekerjaan Umum / JDIH PUPR",
    sourceUrl: "https://jdih.pu.go.id",
    verificationStatus: "terverifikasi",
    practicalImpact: "Menghindarkan perusahaan dari keputusan administratif yang keliru akibat informasi tidak terverifikasi.",
    nextSteps: "1. Selalu cek nomor dan tanggal berlaku peraturan di JDIH resmi. 2. Cek apakah ada peraturan pelaksana atau masa transisi. 3. Diskusikan dampak aturan dengan tim kepatuhan internal.",
    productSlug: "lms-pub-aspekindo",
    ctaText: "Pelajari pembaruan tata kelola regulasi BUJK di LMS PUB",
    coverImageCredit: "Ilustrasi Internal Redaksi KabarKonstruksi (Prototipe)",
    coverImageLicense: "Lisensi Internal Prototipe / Bebas Royalti",
    pkbPubTrack: "pub",
    pkbPubNote: "Jalur PUB ASPEKINDO (BUJK): literasi regulasi primer wilayah Makassar.",
    status: "tayang",
    holdReasons: [],
    isFeatured: false,
    socialCaptionFb: "[CONTOH/PROTOTIPE] Jangan mengambil keputusan kepatuhan hanya dari potongan tangkapan layar di grup chat. Selalu verifikasi naskah lengkap di JDIH resmi.",
    socialCaptionIg: "[CONTOH/PROTOTIPE] Cara membedakan aturan konstruksi yang berlaku resmi dari sekadar rumor grup chat.",
    socialHashtags: "#KabarKonstruksi #RegulasiKonstruksi #JDIHPUPR #Makassar #BUJK",
    socialSuggestedTime: "19.45 WIB (Batch Malam)",
  },
  {
    slug: "contoh-inspeksi-alat-berat-dan-k3-semarang-solo-yogyakarta",
    title: "[CONTOH] Daftar Periksa Kelaikan Alat Berat dan Sertifikasi Operator Sebelum Mobilisasi Proyek di Joglosemar",
    summary: "Langkah verifikasi surat izin alat (SIA) dan surat izin operator (SIO) agar mobilisasi peralatan proyek berjalan aman dan patuh regulasi K3.",
    content: `<p><strong>Label Prototipe:</strong> Artikel ini adalah naskah edukasi CONTOH/PROTOTIPE untuk menguji portal KabarKonstruksi.</p>
<p>Sebelum ekskavator, mobile crane, atau alat pancang memasuki lokasi proyek di koridor Semarang-Solo-Yogyakarta, tim K3 proyek wajib memastikan pemeriksaan kelaikan alat (SIA) dan kewenangan operator (SIO) masih aktif dan sesuai kapasitas alat.</p>
<p>Pemeriksaan awal sebelum mobilisasi bukan hanya menurunkan risiko insiden di lapangan, tetapi juga mencegah penghentian pekerjaan sementara saat inspeksi keselamatan oleh pengguna jasa atau pengawas ketenagakerjaan.</p>`,
    categorySlug: "k3-mutu",
    regionSlug: "semarang-solo-yogyakarta",
    batchSlot: "malam",
    hoursAgo: 1,
    readerProblem: "Mobilisasi alat berat tanpa verifikasi masa aktif SIA dan SIO berisiko menimbulkan insiden K3 dan penundaan pekerjaan proyek.",
    verifiedFacts: "Pengoperasian pesawat angkat dan angkut serta peralatan konstruksi tertentu memerlukan pemeriksaan kelaikan dan operator berkompeten sesuai ketentuan K3 Kemnaker dan SMKK.",
    sourceName: "Kementerian Ketenagakerjaan (Kemnaker) — Bidang K3",
    sourceUrl: "https://kemnaker.go.id",
    verificationStatus: "terverifikasi",
    practicalImpact: "Menjamin keselamatan operasi alat berat dan kelancaran progres pekerjaan lapangan.",
    nextSteps: "1. Periksa salinan SIA dan SIO sebelum alat masuk gerbang proyek. 2. Lakukan inspeksi visual harian (pre-start check). 3. Tetapkan area steril pergerakan alat berat.",
    productSlug: "persiapan-uji-kompetensi-skk",
    ctaText: "Lihat panduan kesiapan kompetensi tenaga konstruksi",
    coverImageCredit: "Ilustrasi Internal Redaksi KabarKonstruksi (Prototipe)",
    coverImageLicense: "Lisensi Internal Prototipe / Bebas Royalti",
    pkbPubTrack: "none",
    pkbPubNote: null,
    status: "tayang",
    holdReasons: [],
    isFeatured: false,
    socialCaptionFb: "[CONTOH/PROTOTIPE] Sebelum alat berat masuk lokasi proyek, pastikan SIA dan SIO operator aktif serta pre-start check terdokumentasi.",
    socialCaptionIg: "[CONTOH/PROTOTIPE] Checklist K3 mobilisasi alat berat untuk proyek di Semarang, Solo, dan Yogyakarta.",
    socialHashtags: "#KabarKonstruksi #K3Konstruksi #AlatBerat #Joglosemar #SMKK",
    socialSuggestedTime: "20.00 WIB (Batch Malam)",
  },
  {
    slug: "contoh-antrean-persiapan-tenaga-ahli-palembang",
    title: "[CONTOH] Memetakan Jalur Jenjang SKK Konstruksi dari Jenjang 7 hingga 9 bagi Insinyur Proyek di Palembang",
    summary: "Ringkasan perbedaan tanggung jawab teknis dan persyaratan pengalaman antara SKK jenjang 7 (Ahli Muda), 8 (Ahli Madya), dan 9 (Ahli Utama).",
    content: `<p><strong>Label Prototipe:</strong> Artikel ini adalah naskah edukasi CONTOH/PROTOTIPE berstatus Menunggu Persetujuan untuk menguji alur keputusan Editor.</p>
<p>Tenaga ahli konstruksi di Palembang sering merencanakan kenaikan jenjang dari Ahli Muda (jenjang 7) ke Ahli Madya (jenjang 8) atau Ahli Utama (jenjang 9). Perencanaan ini perlu memperhatikan kesesuaian latar belakang pendidikan, lama pengalaman profesional terdokumentasi, serta pemenuhan kegiatan PKB.</p>`,
    categorySlug: "skk-kompetensi",
    regionSlug: "palembang",
    batchSlot: "malam",
    hoursAgo: 0.8,
    readerProblem: "Banyak insinyur proyek belum memetakan syarat transisi jenjang SKK 7 ke 8 dan 9 sejak awal karir.",
    verifiedFacts: "Jenjang kualifikasi tenaga ahli konstruksi (jenjang 7, 8, dan 9) diatur dalam kerangka kualifikasi nasional dan regulasi sertifikasi kompetensi kerja konstruksi.",
    sourceName: "Lembaga Pengembangan Jasa Konstruksi (LPJK)",
    sourceUrl: "https://lpjk.pu.go.id",
    verificationStatus: "terverifikasi",
    practicalImpact: "Membantu tenaga ahli merencanakan jalur karir dan penugasan proyek secara terukur.",
    nextSteps: "1. Periksa persyaratan jenjang target pada skema LSP. 2. Dokumentasikan peran kompleksitas proyek yang ditangani. 3. Susun rencana belajar PKB tahunan.",
    productSlug: "exum-pkb",
    ctaText: "Kelola rekap belajar PKB dengan EXUM-PKB",
    coverImageCredit: "Ilustrasi Internal Redaksi KabarKonstruksi (Prototipe)",
    coverImageLicense: "Lisensi Internal Prototipe / Bebas Royalti",
    pkbPubTrack: "pkb",
    pkbPubNote: "Jalur PKB ASDAMKINDO (SKK 7-9): perencanaan jenjang kompetensi wilayah Palembang.",
    status: "menunggu_persetujuan",
    holdReasons: [],
    isFeatured: false,
    socialCaptionFb: "[CONTOH/PROTOTIPE] Merencanakan kenaikan SKK dari jenjang 7 ke 8 atau 9? Pahami syarat pengalaman dan dokumentasi PKB sejak dini.",
    socialCaptionIg: "[CONTOH/PROTOTIPE] Peta jenjang SKK Ahli Muda (7), Madya (8), dan Utama (9) bagi insinyur di Palembang.",
    socialHashtags: "#KabarKonstruksi #SKK #TenagaAhli #Palembang #PKB",
    socialSuggestedTime: "20.15 WIB (Batch Malam)",
  },
  {
    slug: "contoh-hold-tanpa-sumber-banjarmasin",
    title: "[CONTOH HOLD] Draf Evaluasi Perubahan Syarat Administrasi Proyek Daerah Banjarmasin (Menunggu Verifikasi Sumber)",
    summary: "Contoh artikel yang otomatis ditahan (Hold) karena belum mencantumkan sumber primer terverifikasi dan wajib dibaca manusia sebelum tayang.",
    content: `<p><strong>Label Prototipe:</strong> Artikel ini sengaja berstatus HOLD (CONTOH/PROTOTIPE) untuk membuktikan bahwa sistem memblokir penayangan artikel tanpa sumber primer dan tidak dapat dilewati melalui persetujuan batch.</p>
<p>Naskah ini berasal dari sinyal awal lapangan mengenai penyesuaian kelengkapan administrasi proyek daerah di Banjarmasin. Karena sumber resmi Tier 1 belum dilampirkan, sistem menempatkannya dalam antrean Hold hingga Editor melengkapi rujukan resmi dan melakukan tinjauan manusia.</p>`,
    categorySlug: "daerah",
    regionSlug: "banjarmasin",
    batchSlot: "malam",
    hoursAgo: 0.6,
    readerProblem: "Pelaku usaha mendengar kabar perubahan syarat administrasi lokal namun belum ada dokumen resmi yang diverifikasi.",
    verifiedFacts: "Belum terverifikasi — menunggu lampiran dokumen resmi Dinas PUPR atau LKPP terkait.",
    sourceName: null,
    sourceUrl: null,
    verificationStatus: "sinyal_awal",
    practicalImpact: "Menunjukkan gerbang kualitas redaksi: kabar tanpa sumber tidak boleh tampil ke publik.",
    nextSteps: "Editor wajib menambahkan sumber Tier 1 dan mencentang konfirmasi tinjauan manusia sebelum mengubah status ke Tayang.",
    productSlug: null,
    ctaText: null,
    coverImageCredit: "Ilustrasi Internal Redaksi KabarKonstruksi (Prototipe)",
    coverImageLicense: "Lisensi Internal Prototipe / Bebas Royalti",
    pkbPubTrack: "none",
    pkbPubNote: null,
    status: "hold",
    holdReasons: ["Klaim tanpa sumber: sumber utama belum diisi."],
    isFeatured: false,
    socialCaptionFb: "[CONTOH HOLD] Belum siap tayang — menunggu verifikasi sumber primer.",
    socialCaptionIg: "[CONTOH HOLD] Belum siap tayang — menunggu verifikasi sumber primer.",
    socialHashtags: "#KabarKonstruksi #HoldRedaksi",
    socialSuggestedTime: "Ditahan sampai lolos verifikasi",
  },
  {
    slug: "contoh-hold-tanpa-lisensi-gambar-manado",
    title: "[CONTOH HOLD] Draf Kesiapan Audit Mutu Material Beton di Manado (Menunggu Kredit & Lisensi Gambar)",
    summary: "Contoh artikel yang otomatis ditahan (Hold) karena kredit dan lisensi gambar sampul belum dilengkapi sesuai aturan redaksi.",
    content: `<p><strong>Label Prototipe:</strong> Artikel ini sengaja berstatus HOLD (CONTOH/PROTOTIPE) untuk menguji validasi wajib kredit dan lisensi gambar sebelum penayangan.</p>
<p>Pengendalian mutu beton di proyek infrastruktur Manado memerlukan pencatatan uji slump, pembuatan benda uji silinder/kubus, dan hasil uji tekan laboratorium terakreditasi. Namun naskah ini belum dapat ditayangkan sampai Editor melengkapi kredit serta lisensi gambar sampul.</p>`,
    categorySlug: "k3-mutu",
    regionSlug: "manado",
    batchSlot: "malam",
    hoursAgo: 0.4,
    readerProblem: "Kontraktor perlu menjaga ketertiban dokumen uji mutu beton dari pengiriman batching plant hingga hasil uji tekan 28 hari.",
    verifiedFacts: "Pengendalian mutu beton struktural mengacu pada SNI tata cara pelaksanaan dan pengujian beton yang berlaku.",
    sourceName: "Kementerian Pekerjaan Umum / JDIH PUPR",
    sourceUrl: "https://jdih.pu.go.id",
    verificationStatus: "terverifikasi",
    practicalImpact: "Menunjukkan perlindungan hak cipta gambar: artikel tanpa kredit & lisensi gambar ditolak tayang.",
    nextSteps: "Editor wajib mengisi kredit gambar dan lisensi gambar yang sah serta mencentang konfirmasi tinjauan manusia.",
    productSlug: "lms-pub-aspekindo",
    ctaText: "Pelajari pengendalian mutu proyek di LMS PUB",
    coverImageCredit: null,
    coverImageLicense: null,
    pkbPubTrack: "none",
    pkbPubNote: null,
    status: "hold",
    holdReasons: ["Foto tanpa lisensi/kredit: kredit atau lisensi gambar sampul belum lengkap."],
    isFeatured: false,
    socialCaptionFb: "[CONTOH HOLD] Belum siap tayang — menunggu kredit & lisensi gambar sampul.",
    socialCaptionIg: "[CONTOH HOLD] Belum siap tayang — menunggu kredit & lisensi gambar sampul.",
    socialHashtags: "#KabarKonstruksi #HoldRedaksi",
    socialSuggestedTime: "Ditahan sampai lolos verifikasi",
  },
];

export async function ensureBaseDataSeeded(): Promise<void> {
  // 1. Seed default site pages (idempotent via onConflictDoNothing)
  for (const page of DEFAULT_PAGES) {
    await db
      .insert(sitePagesTable)
      .values(page)
      .onConflictDoNothing({ target: sitePagesTable.slug });
  }

  // 2. Seed default Gustafta related products (idempotent)
  for (const product of DEFAULT_PRODUCTS) {
    await db
      .insert(relatedProductsTable)
      .values(product)
      .onConflictDoNothing({ target: relatedProductsTable.slug });
  }

  // 3. Seed default sources idempotently (by name, without duplicating or overwriting existing edits)
  const existingSources = await db
    .select({ name: editorialSourcesTable.name })
    .from(editorialSourcesTable);
  const existingNames = new Set(existingSources.map((s) => s.name));
  const missingSources = DEFAULT_SOURCES.filter((s) => !existingNames.has(s.name));
  if (missingSources.length > 0) {
    await db.insert(editorialSourcesTable).values(missingSources);
  }

  // 4. Ensure sample_articles_enabled setting exists
  await db
    .insert(portalSettingsTable)
    .values({ key: "sample_articles_enabled", value: "true" })
    .onConflictDoNothing({ target: portalSettingsTable.key });
}

export async function seedSampleArticlesIdempotent(): Promise<{ inserted: number; skipped: number }> {
  await ensureBaseDataSeeded();

  const products = await db.select().from(relatedProductsTable);
  const productBySlug = new Map(products.map((p) => [p.slug, p]));

  const existingArticles = await db
    .select({ slug: articlesTable.slug })
    .from(articlesTable)
    .where(
      inArray(
        articlesTable.slug,
        SAMPLE_ARTICLES.map((a) => a.slug),
      ),
    );
  const existingSlugs = new Set(existingArticles.map((a) => a.slug));

  let inserted = 0;
  let skipped = 0;
  const now = Date.now();

  for (const sample of SAMPLE_ARTICLES) {
    if (existingSlugs.has(sample.slug)) {
      skipped++;
      continue;
    }

    const scheduledAt = new Date(now - sample.hoursAgo * 60 * 60 * 1000);
    const product = sample.productSlug ? productBySlug.get(sample.productSlug) : undefined;

    await db.insert(articlesTable).values({
      slug: sample.slug,
      title: sample.title,
      summary: sample.summary,
      content: sample.content,
      categorySlug: sample.categorySlug,
      regionSlug: sample.regionSlug,
      batchSlot: sample.batchSlot,
      scheduledAt,
      publishedAt: sample.status === "tayang" ? scheduledAt : null,
      authorName: "Redaksi KabarKonstruksi (Prototipe)",
      coverImageUrl: null,
      coverImageCredit: sample.coverImageCredit,
      coverImageLicense: sample.coverImageLicense,
      readerProblem: sample.readerProblem,
      verifiedFacts: sample.verifiedFacts,
      sourceName: sample.sourceName,
      sourceUrl: sample.sourceUrl,
      sourceId: null,
      verificationStatus: sample.verificationStatus,
      practicalImpact: sample.practicalImpact,
      nextSteps: sample.nextSteps,
      relatedProductId: product?.id ?? null,
      ctaText: sample.ctaText,
      ctaUrl: product?.targetUrl ?? null,
      socialCaptionFb: sample.socialCaptionFb,
      socialCaptionIg: sample.socialCaptionIg,
      socialHashtags: sample.socialHashtags,
      socialSuggestedTime: sample.socialSuggestedTime,
      pkbPubTrack: sample.pkbPubTrack,
      pkbPubNote: sample.pkbPubNote,
      status: sample.status,
      holdReasons: sample.holdReasons,
      isFeatured: sample.isFeatured,
      isSample: true,
    });
    inserted++;
  }

  return { inserted, skipped };
}

export async function getSampleArticlesEnabled(): Promise<boolean> {
  const rows = await db
    .select()
    .from(portalSettingsTable)
    .where(eq(portalSettingsTable.key, "sample_articles_enabled"));
  if (rows.length === 0) return true;
  return rows[0].value !== "false";
}

export async function setSampleArticlesEnabled(enabled: boolean): Promise<void> {
  await db
    .insert(portalSettingsTable)
    .values({
      key: "sample_articles_enabled",
      value: enabled ? "true" : "false",
      updatedAt: new Date(),
    })
    .onConflictDoUpdate({
      target: portalSettingsTable.key,
      set: {
        value: enabled ? "true" : "false",
        updatedAt: new Date(),
      },
    });
}
