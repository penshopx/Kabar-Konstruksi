import { useState, type FormEvent, type ReactNode } from "react";
import { Link, useLocation } from "wouter";
import { Menu, Search, X } from "lucide-react";
import { useGetPublicHome } from "@workspace/api-client-react";
import { formatWib } from "@/lib/format";

export function SupportBlock({ tone = "dark" }: { tone?: "dark" | "light" }) {
  const dark = tone === "dark";
  return (
    <div data-testid="block-supporter" className={dark ? "border border-white/20 p-4" : "border-l-4 border-accent bg-card p-5"}>
      <p className={`font-display text-lg font-bold ${dark ? "text-white" : ""}`}>Didukung oleh ASPEKINDO &amp; ASDAMKINDO</p>
      <ul className={`mt-2 space-y-1 text-sm ${dark ? "text-white/75" : "text-foreground/80"}`}>
        <li>ASPEKINDO = Akselerasi Seluruh Pemborongan Konstituen Indonesia</li>
        <li>ASDAMKINDO = Aspirasi Sumber Daya Manusia Kontraktor Indonesia</li>
      </ul>
      <p className={`mt-3 text-xs leading-relaxed ${dark ? "text-white/55" : "text-muted-foreground"}`}>
        Dukungan ini bukan byline artikel dan tidak mengubah independensi redaksi. Seluruh keputusan pemberitaan sepenuhnya berada di tangan Redaksi KabarKonstruksi.
      </p>
    </div>
  );
}

export function PublicLayout({ children }: { children: ReactNode }) {
  const { data } = useGetPublicHome();
  const [, navigate] = useLocation();
  const [q, setQ] = useState("");
  const [open, setOpen] = useState(false);
  const today = data?.wibDateLabel ?? formatWib(new Date().toISOString(), false);

  const submit = (e: FormEvent) => {
    e.preventDefault();
    setOpen(false);
    navigate(`/cari${q.trim() ? `?q=${encodeURIComponent(q.trim())}` : ""}`);
  };

  return (
    <div className="flex min-h-[100dvh] flex-col">
      <div className="hazard h-1.5" />
      <div className="bg-primary text-primary-foreground">
        <div className="mx-auto flex max-w-7xl items-center justify-between gap-3 px-4 py-1.5 font-mono text-[11px] uppercase tracking-wider">
          <span data-testid="text-wib-date">{today}</span>
          <span className="hidden sm:inline">Harian independen bisnis konstruksi &amp; profesi teknik</span>
          <Link href="/admin" className="opacity-70 hover:opacity-100" data-testid="link-admin">Redaksi</Link>
        </div>
      </div>
      <header className="border-b bg-background/95 backdrop-blur">
        <div className="mx-auto max-w-7xl px-4">
          <div className="flex items-center justify-between gap-4 py-4 md:py-6">
            <button className="md:hidden" onClick={() => setOpen((v) => !v)} data-testid="button-menu" aria-label="Menu" aria-expanded={open} aria-controls="public-mobile-navigation">
              {open ? <X className="h-6 w-6" /> : <Menu className="h-6 w-6" />}
            </button>
            <Link href="/" data-testid="link-home" className="group flex flex-col items-center md:items-start">
              <span className="font-display text-[2rem] font-extrabold leading-none tracking-tight md:text-[3.2rem]">
                Kabar<span className="text-primary">Konstruksi</span>
              </span>
              <span className="kicker mt-1 hidden text-muted-foreground md:block">Edisi Harian &middot; 4 Batch &middot; Pagi &middot; Siang &middot; Sore &middot; Malam</span>
            </Link>
            <form onSubmit={submit} className="hidden items-center border-b-2 border-foreground md:flex">
              <Search className="h-4 w-4 text-muted-foreground" />
              <input
                data-testid="input-quick-search"
                value={q}
                onChange={(e) => setQ(e.target.value)}
                placeholder="Cari berita, proyek, wilayah..."
                className="w-64 bg-transparent px-2 py-1.5 text-sm outline-none placeholder:text-muted-foreground"
              />
            </form>
            <Link href="/cari" className="md:hidden" data-testid="link-search-mobile" aria-label="Cari">
              <Search className="h-5 w-5" />
            </Link>
          </div>
          <nav aria-label="Navigasi kategori dan rubrik" className="rule-double hidden flex-wrap items-center gap-x-0.5 gap-y-1 py-2 text-[13px] font-semibold md:flex" data-testid="nav-public-categories">
            {(data?.categories ?? []).map((c) => (
              <Link key={c.slug} href={`/kategori/${c.slug}`} data-testid={`link-category-${c.slug}`} className="whitespace-nowrap px-2 py-1 hover:bg-primary hover:text-primary-foreground">
                {c.name}
              </Link>
            ))}
            <span className="mx-1.5 h-4 w-px shrink-0 bg-border" />
            <Link href="/pkb-pub" data-testid="link-pkb-pub" className="whitespace-nowrap bg-accent px-2.5 py-1 text-accent-foreground">PKB-PUB</Link>
            <Link href="/pipeline" data-testid="link-pipeline" className="whitespace-nowrap px-2 py-1 hover:bg-primary hover:text-primary-foreground">Pipeline</Link>
          </nav>
          <div className="hidden flex-wrap items-center gap-x-3 gap-y-1 border-t py-1.5 font-mono text-[11px] uppercase tracking-wider md:flex" data-testid="nav-public-regions">
            <span className="text-muted-foreground">Wilayah:</span>
            {(data?.regions ?? []).map((r) => (
              <Link key={r.slug} href={`/wilayah/${r.slug}`} data-testid={`link-region-${r.slug}`} className="whitespace-nowrap hover:text-primary">{r.name}</Link>
            ))}
          </div>
        </div>
        {open && (
          <div id="public-mobile-navigation" className="border-t bg-card px-4 pb-6 md:hidden rise">
            <form onSubmit={submit} className="mt-4 flex items-center border-b-2 border-foreground">
              <Search className="h-4 w-4" />
              <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Cari berita..." className="flex-1 bg-transparent px-2 py-2 outline-none" data-testid="input-quick-search-mobile" />
            </form>
            <p className="kicker mt-5 text-muted-foreground">Kategori</p>
            <div className="mt-2 grid grid-cols-2 gap-1">
              {(data?.categories ?? []).map((c) => (
                <Link key={c.slug} href={`/kategori/${c.slug}`} onClick={() => setOpen(false)} className="py-1.5 font-semibold">{c.name}</Link>
              ))}
            </div>
            <p className="kicker mt-5 text-muted-foreground">Wilayah</p>
            <div className="mt-2 flex flex-wrap gap-2">
              {(data?.regions ?? []).map((r) => (
                <Link key={r.slug} href={`/wilayah/${r.slug}`} onClick={() => setOpen(false)} className="border px-2 py-1 text-sm">{r.name}</Link>
              ))}
            </div>
            <div className="mt-5 flex gap-2">
              <Link href="/pkb-pub" onClick={() => setOpen(false)} className="bg-accent px-3 py-2 text-sm font-semibold text-accent-foreground">PKB-PUB</Link>
              <Link href="/pipeline" onClick={() => setOpen(false)} className="border px-3 py-2 text-sm font-semibold">Pipeline Redaksi</Link>
            </div>
          </div>
        )}
      </header>

      <main className="flex-1">{children}</main>

      <footer className="blueprint mt-16 text-white" data-testid="footer">
        <div className="mx-auto grid max-w-7xl gap-10 px-4 py-12 md:grid-cols-[1.3fr_1fr_1fr]">
          <div>
            <p className="font-display text-3xl font-extrabold">KabarKonstruksi</p>
            <p className="mt-2 max-w-sm text-sm text-white/70">Surat kabar harian daring yang independen untuk kontraktor, insinyur proyek, dan pelaku bisnis konstruksi Indonesia.</p>
            <div className="mt-6"><SupportBlock /></div>
          </div>
          <div>
            <p className="kicker text-accent">Redaksi</p>
            <ul className="mt-3 space-y-2 text-sm">
              {[
                ["tentang", "Tentang"],
                ["redaksi-etika", "Redaksi & Etika"],
                ["kontak", "Kontak"],
                ["kebijakan-koreksi", "Kebijakan Koreksi"],
                ["privasi", "Privasi"],
              ].map(([s, l]) => (
                <li key={s}><Link href={`/halaman/${s}`} data-testid={`link-page-${s}`} className="text-white/80 hover:text-white hover:underline">{l}</Link></li>
              ))}
              <li><Link href="/pipeline" className="text-white/80 hover:text-white hover:underline">Pipeline &amp; Aturan</Link></li>
              <li><Link href="/pkb-pub" className="text-white/80 hover:text-white hover:underline">PKB-PUB Kontekstual</Link></li>
            </ul>
          </div>
          <div>
            <p className="kicker text-accent">Data Terbuka</p>
            <ul className="mt-3 space-y-2 font-mono text-xs">
              <li><a href="/api/sitemap.xml" data-testid="link-sitemap" className="text-white/80 hover:text-white">/api/sitemap.xml</a></li>
              <li><a href="/api/robots.txt" data-testid="link-robots" className="text-white/80 hover:text-white">/api/robots.txt</a></li>
              <li><a href="/api/rss.xml" data-testid="link-rss" className="text-white/80 hover:text-white">/api/rss.xml</a></li>
            </ul>
            <p className="mt-6 text-xs text-white/50">Semua waktu dalam Waktu Indonesia Barat (WIB).</p>
          </div>
        </div>
        <div className="border-t border-white/15">
          <p className="mx-auto max-w-7xl px-4 py-4 font-mono text-[11px] text-white/50">&copy; {new Date().getFullYear()} KabarKonstruksi. Redaksi independen.</p>
        </div>
      </footer>
    </div>
  );
}
