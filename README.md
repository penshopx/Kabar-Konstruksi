# KabarKonstruksi — Portal Berita Harian Bisnis & Profesi Konstruksi Indonesia (MVP Fase 1)

KabarKonstruksi adalah media online harian independen bidang bisnis dan profesi konstruksi Indonesia. Editorial berdiri mandiri dan terpisah dari Gustafta.

> **Didukung oleh ASPEKINDO & ASDAMKINDO**
> - **ASPEKINDO** = Akselerasi Seluruh Pemborongan Konstituen Indonesia
> - **ASDAMKINDO** = Aspirasi Sumber Daya Manusia Kontraktor Indonesia
>
> *Dukungan organisasi ini bukan byline artikel dan tidak mengubah independensi maupun tanggung jawab editorial portal.*

---

## Pilihan Teknis (Sederhana, Aman, Mudah Dirawat Developer Tunggal)

Proyek ini mempertahankan stack monorepo TypeScript yang sudah ada di Replit agar tidak merombak infrastruktur tanpa alasan kuat:
- **Frontend**: React + Vite + TypeScript + Tailwind CSS (`artifacts/kabar-konstruksi`) dengan metadata dinamis per artikel (title, description, Open Graph, canonical URL, dan JSON-LD `NewsArticle`).
- **Backend API & SEO**: Express 5 + TypeScript + Zod (`artifacts/api-server`) termasuk endpoint `/api/sitemap.xml`, `/api/robots.txt`, `/api/rss.xml`.
- **Database**: PostgreSQL bawaan Replit + Drizzle ORM (`lib/db`).
- **Kontrak API**: OpenAPI 3.1 (`lib/api-spec/openapi.yaml`) + Orval codegen (`@workspace/api-client-react` & `@workspace/api-zod`).
- **Autentikasi Admin/Editor**: Cookie sesi HTTP-only bertanda tangan HMAC-SHA256 (`SESSION_SECRET`), memverifikasi kredensial terhadap `ADMIN_PASSWORD` / `EDITOR_PASSWORD` di Replit Secrets dengan `crypto.timingSafeEqual`. Tidak ada password yang di-hardcode di kode.
- **Keamanan**: Sanitasi HTML sisi server untuk mencegah XSS, validasi input Zod, pembatasan payload JSON, serta pemisahan penuh dari database/aplikasi Gustafta atau sistem lain.

---

## Variabel Lingkungan & Secrets

Tambahkan variabel berikut di **Tools > Secrets** (untuk secret) atau Environment Variables di Replit (lihat juga `.env.example`):

| Variabel | Jenis | Keterangan |
|---|---|---|
| `ADMIN_PASSWORD` | Secret (Wajib untuk login Admin) | Kata sandi login peran Admin Redaksi |
| `EDITOR_PASSWORD` | Secret (Opsional) | Kata sandi login peran Editor Redaksi |
| `ADMIN_USERNAME` | Env (Opsional, default: `admin`) | Nama pengguna Admin |
| `EDITOR_USERNAME` | Env (Opsional, default: `editor`) | Nama pengguna Editor |
| `SESSION_SECRET` | Secret (Sudah ada di Replit) | Kunci penandatanganan cookie sesi redaksi |
| `SITE_URL` | Env (Opsional) | URL publik utama untuk canonical, sitemap, robots, dan RSS |
| `CANONICAL_HOST` | Env (Opsional) | Host utama untuk canonical dan target redirect 301 |
| `ALTERNATE_HOSTS` | Env (Opsional) | Daftar host alternatif dipisahkan koma (misal `kabarkonstruksi.aspekindo.id`) untuk redirect 301 ke `CANONICAL_HOST` |
| `DATABASE_URL` | Otomatis Replit | Koneksi PostgreSQL |

---

## Cara Menjalankan & Memeriksa

Di Replit, aplikasi dijalankan otomatis melalui workflow:
- API Server: `artifacts/api-server: API Server`
- Frontend Portal: `artifacts/kabar-konstruksi: web`

Perintah utilitas:
```bash
# Push skema database (development)
pnpm --filter @workspace/db run push

# Regenerasi tipe & hook setelah mengubah lib/api-spec/openapi.yaml
pnpm --filter @workspace/api-spec run codegen

# Typecheck seluruh workspace
pnpm run typecheck
```

---

## Data Contoh (CONTOH/PROTOTIPE) & Seed Idempoten

Saat server pertama kali menyala, sistem menjalankan seed idempoten berisi:
- **20 artikel contoh** (5 per batch: Pagi 08.00, Siang 12.00, Sore 16.00, Malam 19.30 WIB), mencakup seluruh **10 wilayah prioritas termasuk Pekanbaru** dan 9 kategori.
- Seluruh artikel contoh berlabel jelas **CONTOH/PROTOTIPE** dan tidak mengarang peristiwa nyata, kutipan, angka, nama pejabat/perusahaan, atau harga.
- **Idempoten**: menjalankan ulang seed (via startup atau tombol di `/admin/artikel`) tidak menggandakan data dan tidak menimpa keputusan redaksi yang sudah ada.
- **Menonaktifkan / Menghapus sebelum peluncuran publik**: buka `/admin/artikel` lalu gunakan tombol **Sembunyikan Data Contoh** atau **Hapus Permanen Semua Data Contoh**.

---

## Cara Impor Artikel (JSON / CSV)

Buka `/admin/artikel` -> bagian **Impor Artikel (JSON/CSV)**.
- Hasil impor **tidak pernah langsung tayang**. Baris yang lengkap masuk ke status **Menunggu Persetujuan**, sedangkan baris yang melanggar aturan (misalnya tanpa sumber, tanpa kredit/lisensi gambar, judul duplikat, atau topik sensitif) otomatis masuk status **Hold** beserta alasannya.

Contoh JSON:
```json
[
  {
    "title": "Panduan Pemeriksaan Kelengkapan Dokumen SBU Kualifikasi Menengah",
    "summary": "Ringkasan dokumen yang perlu disiapkan BUJK sebelum proses verifikasi.",
    "content": "<p>Isi artikel terverifikasi minimal 40 karakter menjelaskan konteks masalah, fakta, dan langkah praktis.</p>",
    "categorySlug": "sbu-sertifikasi",
    "regionSlug": "pekanbaru",
    "batchSlot": "pagi",
    "authorName": "Redaksi KabarKonstruksi",
    "sourceName": "Lembaga Pengembangan Jasa Konstruksi (LPJK)",
    "sourceUrl": "https://lpjk.pu.go.id",
    "coverImageCredit": "Dokumentasi Redaksi",
    "coverImageLicense": "Lisensi Internal",
    "readerProblem": "BUJK sering terhambat verifikasi karena berkas tidak sinkron.",
    "verifiedFacts": "Persyaratan SBU mengacu pada ketentuan regulasi jasa konstruksi.",
    "practicalImpact": "Mempercepat kesiapan administrasi sebelum tender.",
    "nextSteps": "Lakukan audit dokumen internal sebelum mengajukan ke LSBU.",
    "pkbPubTrack": "pub"
  }
]
```

Contoh CSV:
```csv
title,summary,content,categorySlug,regionSlug,batchSlot,sourceName,coverImageCredit,coverImageLicense
"Panduan Kesiapan SKK Pekanbaru","Ringkasan kesiapan SKK","<p>Isi lengkap panduan kesiapan SKK konstruksi bagi tenaga ahli di Pekanbaru.</p>","skk-kompetensi","pekanbaru","siang","LPJK","Dokumentasi Redaksi","Lisensi Internal"
```

---

## Cara Mengganti Produk Terkait / CTA Gustafta

1. Masuk ke `/admin/produk`.
2. Ubah nama produk, deskripsi singkat, URL tujuan (ganti URL placeholder `https://gustafta.example.id/...` dengan URL resmi yang sudah aktif), atau aktif/nonaktifkan produk.
3. Hubungkan produk ke artikel pada halaman editor `/admin/artikel/:id`.

---

## Posting Media Sosial (Manual)

Akun Facebook dan Instagram **tidak terhubung otomatis** ke aplikasi ini. Pada setiap artikel di `/admin/artikel/:id`, tersedia **Paket Medsos Siap Salin** (caption Facebook, caption Instagram, hashtag, CTA, tautan artikel, dan saran jam posting WIB) dengan tombol **Salin** untuk posting manual.

---

## Mengatur Canonical Host & Deploy / Custom Domain di Replit

Rencana domain: `kabarkonstruksi.gustafta.my.id` dan `kabarkonstruksi.aspekindo.id`. Catatan: DNS kedua domain tersebut belum tentu aktif saat ini.

1. Klik **Publish** di Replit untuk men-deploy aplikasi ke produksi.
2. Setelah Anda memutuskan domain utama, buka pengaturan **Custom Domains** pada panel Deployment di Replit dan tambahkan catatan DNS (`A` / `CNAME` / `TXT`) di penyedia DNS domain Anda.
3. Setelah DNS terverifikasi aktif, setel environment variable produksi di Replit:
   - `SITE_URL=https://<domain-utama-pilihan-anda>`
   - `CANONICAL_HOST=<domain-utama-pilihan-anda>`
   - `ALTERNATE_HOSTS=<domain-alternatif-anda>` (opsional, untuk redirect 301 otomatis ke host utama tanpa mengubah kode)
4. Endpoint SEO otomatis mengikuti `SITE_URL`:
   - Sitemap: `/api/sitemap.xml`
   - Robots: `/api/robots.txt`
   - RSS Feed: `/api/rss.xml`
