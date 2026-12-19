import { useEffect, type ButtonHTMLAttributes, type ReactNode } from "react";
import { Link, useLocation } from "wouter";
import { useQueryClient } from "@tanstack/react-query";
import { FileText, Globe, LayoutDashboard, LogOut, Newspaper, Package, ScrollText } from "lucide-react";
import { useGetAuthMe, getGetAuthMeQueryKey, useLogoutAdmin } from "@workspace/api-client-react";
import { Skeleton } from "@/components/ui/skeleton";
import { cn } from "@/lib/utils";

export const inputCls = "w-full border border-input bg-card px-2.5 py-1.5 text-sm outline-none transition-colors focus:border-primary focus:ring-1 focus:ring-primary/30";

export function Field({ label, hint, children, className }: { label: string; hint?: string; children: ReactNode; className?: string }) {
  return (
    <label className={cn("block", className)}>
      <span className="mb-1 block font-mono text-[10.5px] font-semibold uppercase tracking-wider text-muted-foreground">{label}</span>
      {children}
      {hint && <span className="mt-1 block text-[11px] text-muted-foreground">{hint}</span>}
    </label>
  );
}

export function Panel({ title, right, children, className }: { title?: string; right?: ReactNode; children: ReactNode; className?: string }) {
  return (
    <section className={cn("border bg-card", className)}>
      {title && (
        <div className="flex items-center justify-between gap-2 border-b bg-muted/40 px-4 py-2.5">
          <h2 className="font-mono text-[11px] font-bold uppercase tracking-[0.12em]">{title}</h2>
          {right}
        </div>
      )}
      <div className="p-4">{children}</div>
    </section>
  );
}

const NAV = [
  { href: "/admin", label: "Dashboard", icon: LayoutDashboard },
  { href: "/admin/artikel", label: "Artikel", icon: Newspaper },
  { href: "/admin/produk", label: "Produk Gustafta", icon: Package },
  { href: "/admin/sumber", label: "Sumber Redaksi", icon: ScrollText },
  { href: "/admin/halaman", label: "Halaman Statis", icon: FileText },
];

export function AdminLayout({ title, actions, children }: { title: string; actions?: ReactNode; children: ReactNode }) {
  const [loc, navigate] = useLocation();
  const qc = useQueryClient();
  const me = useGetAuthMe({ query: { queryKey: getGetAuthMeQueryKey(), retry: false } });
  const logout = useLogoutAdmin();
  const authed = me.data?.authenticated;

  useEffect(() => {
    if (me.isError || (me.data && !me.data.authenticated)) navigate("/admin/login");
  }, [me.isError, me.data, navigate]);

  useEffect(() => { document.title = `${title} — Redaksi KabarKonstruksi`; }, [title]);

  if (me.isLoading || !authed) {
    return (
      <div className="flex min-h-[100dvh]">
        <div className="hidden w-60 bg-sidebar md:block" />
        <div className="flex-1 space-y-4 p-8"><Skeleton className="h-8 w-64 rounded-none" /><Skeleton className="h-40 rounded-none" /><Skeleton className="h-64 rounded-none" /></div>
      </div>
    );
  }

  const user = me.data?.user;
  const active = (h: string) => (h === "/admin" ? loc === "/admin" : loc.startsWith(h));

  return (
    <div className="flex min-h-[100dvh] bg-background">
      <aside className="sticky top-0 hidden h-[100dvh] w-60 shrink-0 flex-col bg-sidebar text-sidebar-foreground md:flex">
        <div className="hazard h-1" />
        <Link href="/admin" className="px-5 py-5" data-testid="link-admin-home">
          <p className="font-display text-xl font-extrabold leading-none">Kabar<span className="text-sidebar-primary">Konstruksi</span></p>
          <p className="kicker mt-1 text-sidebar-foreground/50">Meja Redaksi</p>
        </Link>
        <nav className="flex-1 space-y-0.5 px-2">
          {NAV.map((n) => (
            <Link key={n.href} href={n.href} data-testid={`link-nav-${n.href.split("/").pop()}`} className={cn("flex items-center gap-2.5 px-3 py-2 text-sm transition-colors", active(n.href) ? "bg-sidebar-accent font-semibold text-white border-l-2 border-sidebar-primary" : "text-sidebar-foreground/70 hover:bg-sidebar-accent/60 hover:text-white")}>
              <n.icon className="h-4 w-4" /> {n.label}
            </Link>
          ))}
          <a href="/" target="_blank" className="flex items-center gap-2.5 px-3 py-2 text-sm text-sidebar-foreground/70 hover:text-white" data-testid="link-view-portal"><Globe className="h-4 w-4" /> Lihat Portal</a>
        </nav>
        <div className="border-t border-sidebar-border p-4 text-xs">
          <p className="font-semibold" data-testid="text-user-name">{user?.displayName}</p>
          <p className="font-mono uppercase text-sidebar-foreground/50">{user?.role === "admin" ? "Admin" : "Editor"}</p>
          <div className="mt-3 space-y-0.5 font-mono text-[10px] text-sidebar-foreground/50">
            <a href="/api/sitemap.xml" target="_blank" className="block hover:text-white">/api/sitemap.xml</a>
            <a href="/api/robots.txt" target="_blank" className="block hover:text-white">/api/robots.txt</a>
            <a href="/api/rss.xml" target="_blank" className="block hover:text-white">/api/rss.xml</a>
          </div>
          <button
            data-testid="button-logout"
            onClick={() => logout.mutate(undefined, { onSettled: () => { qc.invalidateQueries({ queryKey: getGetAuthMeQueryKey() }); navigate("/admin/login"); } })}
            className="mt-4 flex w-full items-center justify-center gap-2 border border-sidebar-border py-1.5 hover:bg-sidebar-accent"
          >
            <LogOut className="h-3.5 w-3.5" /> Keluar
          </button>
        </div>
      </aside>
      <div className="min-w-0 flex-1">
        <div className="sticky top-0 z-20 flex gap-1 overflow-x-auto bg-sidebar px-2 py-2 md:hidden">
          {NAV.map((n) => (
            <Link key={n.href} href={n.href} className={cn("whitespace-nowrap px-3 py-1.5 text-xs", active(n.href) ? "bg-sidebar-primary text-sidebar-primary-foreground font-semibold" : "text-sidebar-foreground/80")}>{n.label}</Link>
          ))}
        </div>
        <header className="flex flex-wrap items-center justify-between gap-3 border-b bg-card px-4 py-4 md:px-8">
          <h1 className="font-display text-2xl font-bold md:text-3xl" data-testid="text-admin-title">{title}</h1>
          <div className="flex flex-wrap gap-2">{actions}</div>
        </header>
        <main className="px-4 py-6 md:px-8">{children}</main>
      </div>
    </div>
  );
}

export function Btn({ variant = "primary", className, ...p }: ButtonHTMLAttributes<HTMLButtonElement> & { variant?: "primary" | "outline" | "danger" | "accent" | "ghost" }) {
  const v = {
    primary: "bg-primary text-primary-foreground hover:bg-primary/90 border-primary",
    accent: "bg-accent text-accent-foreground hover:brightness-95 border-accent",
    outline: "bg-card border-input hover:border-primary hover:text-primary",
    danger: "bg-destructive text-destructive-foreground border-destructive hover:bg-destructive/90",
    ghost: "border-transparent hover:bg-muted",
  }[variant];
  return <button {...p} className={cn("inline-flex items-center justify-center gap-1.5 border px-3 py-1.5 text-sm font-semibold transition-colors disabled:cursor-not-allowed disabled:opacity-50", v, className)} />;
}
