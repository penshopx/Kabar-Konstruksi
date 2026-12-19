import { useState, type ReactNode } from "react";
import { AlertTriangle, Check, Copy, FileSearch, RotateCcw } from "lucide-react";
import { Skeleton } from "@/components/ui/skeleton";
import { STATUS_LABEL, STATUS_STYLE, TIER_LABEL } from "@/lib/format";
import { cn } from "@/lib/utils";

export function SampleBadge({ show, className }: { show?: boolean; className?: string }) {
  if (!show) return null;
  return (
    <span
      data-testid="badge-sample"
      className={cn(
        "inline-flex items-center gap-1 border border-[hsl(28_92%_40%)] bg-[hsl(28_92%_52%)] px-1.5 py-0.5 font-mono text-[10px] font-bold uppercase tracking-[0.12em] text-[hsl(214_64%_10%)]",
        className,
      )}
    >
      CONTOH/PROTOTIPE
    </span>
  );
}

export function StatusBadge({ status }: { status: string }) {
  return (
    <span
      data-testid={`status-${status}`}
      className={cn(
        "inline-flex items-center whitespace-nowrap border px-1.5 py-0.5 font-mono text-[10px] font-semibold uppercase tracking-wider",
        STATUS_STYLE[status] ?? "bg-muted",
      )}
    >
      {STATUS_LABEL[status] ?? status}
    </span>
  );
}

export function TierBadge({ tier }: { tier?: string | null }) {
  if (!tier) return null;
  const t1 = tier === "tier_1";
  return (
    <span
      className={cn(
        "inline-flex items-center border px-1.5 py-0.5 font-mono text-[10px] font-bold uppercase tracking-wider",
        t1 ? "border-primary bg-primary text-primary-foreground" : "border-primary/40 bg-secondary text-secondary-foreground",
      )}
    >
      {TIER_LABEL[tier] ?? tier}
    </span>
  );
}

export function ErrorState({ message, onRetry }: { message?: string; onRetry?: () => void }) {
  return (
    <div data-testid="state-error" className="border border-destructive/40 bg-[hsl(4_70%_96%)] p-6">
      <div className="flex items-start gap-3">
        <AlertTriangle className="mt-0.5 h-5 w-5 shrink-0 text-destructive" />
        <div className="flex-1">
          <p className="font-semibold text-destructive">Data gagal dimuat</p>
          <p className="mt-1 text-sm text-muted-foreground">{message ?? "Periksa koneksi Anda lalu coba lagi."}</p>
          {onRetry && (
            <button
              data-testid="button-retry"
              onClick={onRetry}
              className="mt-3 inline-flex items-center gap-1.5 border border-foreground/30 px-3 py-1.5 text-sm font-medium hover:bg-foreground hover:text-background transition-colors"
            >
              <RotateCcw className="h-3.5 w-3.5" /> Coba lagi
            </button>
          )}
        </div>
      </div>
    </div>
  );
}

export function EmptyState({ title, children, icon }: { title: string; children?: ReactNode; icon?: ReactNode }) {
  return (
    <div data-testid="state-empty" className="relative overflow-hidden border border-dashed border-primary/30 bg-card px-6 py-10 text-center">
      <div className="mx-auto mb-3 flex h-12 w-12 items-center justify-center border border-primary/30 text-primary">
        {icon ?? <FileSearch className="h-5 w-5" />}
      </div>
      <p className="font-display text-xl font-semibold">{title}</p>
      {children && <div className="mx-auto mt-2 max-w-md text-sm text-muted-foreground">{children}</div>}
    </div>
  );
}

export function ListSkeleton({ rows = 4 }: { rows?: number }) {
  return (
    <div className="space-y-5" data-testid="state-loading">
      {Array.from({ length: rows }).map((_, i) => (
        <div key={i} className="flex gap-4 border-b pb-5">
          <Skeleton className="h-20 w-28 shrink-0 rounded-none" />
          <div className="flex-1 space-y-2">
            <Skeleton className="h-3 w-24 rounded-none" />
            <Skeleton className="h-5 w-full rounded-none" />
            <Skeleton className="h-4 w-2/3 rounded-none" />
          </div>
        </div>
      ))}
    </div>
  );
}

export function CopyButton({ text, label = "Salin", testId }: { text: string; label?: string; testId?: string }) {
  const [done, setDone] = useState(false);
  return (
    <button
      type="button"
      data-testid={testId ?? "button-copy"}
      disabled={!text}
      onClick={async () => {
        try {
          await navigator.clipboard.writeText(text);
        } catch {
          const ta = document.createElement("textarea");
          ta.value = text;
          document.body.appendChild(ta);
          ta.select();
          document.execCommand("copy");
          ta.remove();
        }
        setDone(true);
        setTimeout(() => setDone(false), 1600);
      }}
      className={cn(
        "inline-flex items-center gap-1 border px-2 py-1 font-mono text-[11px] font-semibold uppercase tracking-wider transition-colors disabled:opacity-40",
        done ? "border-[hsl(160_45%_40%)] bg-[hsl(160_45%_90%)] text-[hsl(160_60%_22%)]" : "border-primary/40 text-primary hover:bg-primary hover:text-primary-foreground",
      )}
    >
      {done ? <Check className="h-3 w-3" /> : <Copy className="h-3 w-3" />}
      {done ? "Tersalin" : label}
    </button>
  );
}

export function SectionHead({ kicker, title, right }: { kicker?: string; title: string; right?: ReactNode }) {
  return (
    <div className="mb-5 flex items-end justify-between gap-4 border-b-2 border-foreground pb-2">
      <div>
        {kicker && <p className="kicker text-accent">{kicker}</p>}
        <h2 className="font-display text-2xl font-bold leading-tight md:text-[1.7rem]">{title}</h2>
      </div>
      {right}
    </div>
  );
}
