import { Link } from "wouter";

export default function NotFound() {
  return (
    <div className="blueprint flex min-h-[100dvh] flex-col items-center justify-center px-6 text-center text-white">
      <div className="hazard mb-8 h-2 w-40" />
      <p className="kicker text-accent">Galat 404 &middot; Lokasi tidak ada di denah</p>
      <h1 className="mt-3 font-display text-6xl font-extrabold md:text-8xl">Halaman tidak ditemukan</h1>
      <p className="mt-4 max-w-md text-white/70">Alamat yang Anda tuju tidak tercantum dalam gambar kerja kami. Mungkin sudah dipindah, atau memang belum pernah dibangun.</p>
      <div className="mt-8 flex gap-3">
        <Link href="/" className="bg-accent px-5 py-3 font-semibold text-accent-foreground" data-testid="link-404-home">Ke Beranda</Link>
        <Link href="/cari" className="border border-white/40 px-5 py-3 font-semibold" data-testid="link-404-search">Cari Berita</Link>
      </div>
    </div>
  );
}
