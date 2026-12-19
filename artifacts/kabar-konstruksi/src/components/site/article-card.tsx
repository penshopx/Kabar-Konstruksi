import { useState } from "react";
import { Link } from "wouter";
import type { PublicArticleSummary } from "@workspace/api-client-react";
import { SampleBadge } from "./common";
import { formatWib } from "@/lib/format";
import { cn } from "@/lib/utils";

function Meta({ a }: { a: PublicArticleSummary }) {
  return (
    <div className="flex flex-wrap items-center gap-x-2 gap-y-1 font-mono text-[11px] uppercase tracking-wider text-muted-foreground">
      <span className="font-semibold text-primary">{a.categoryName}</span>
      <span aria-hidden>/</span>
      <span>{a.regionName}</span>
      <SampleBadge show={a.isSample} />
    </div>
  );
}

function Cover({ a, className }: { a: PublicArticleSummary; className?: string }) {
  const [imageFailed, setImageFailed] = useState(false);
  if (a.coverImageUrl && !imageFailed) {
    return (
      <img
        src={a.coverImageUrl}
        alt={a.title}
        loading="lazy"
        onError={() => setImageFailed(true)}
        data-testid={`img-article-cover-${a.id}`}
        className={cn("object-cover", className)}
      />
    );
  }
  return (
    <div
      className={cn("blueprint flex items-end overflow-hidden p-2", className)}
      data-testid={`fallback-article-cover-${a.id}`}
    >
      <span className="kicker text-white/70">{a.categoryName}</span>
    </div>
  );
}

function LeadCover({
  a,
  showFallback,
  onImageError,
}: {
  a: PublicArticleSummary;
  showFallback: boolean;
  onImageError: () => void;
}) {
  if (a.coverImageUrl && !showFallback) {
    return (
      <img
        src={a.coverImageUrl}
        alt={a.title}
        loading="lazy"
        onError={onImageError}
        data-testid={`img-article-cover-${a.id}`}
        className="aspect-[16/9] w-full object-cover transition-transform duration-700 group-hover:scale-[1.02]"
      />
    );
  }

  return (
    <div
      className="blueprint relative isolate flex min-h-[420px] flex-col justify-between overflow-hidden p-4 text-white sm:aspect-[16/9] sm:min-h-0"
      data-testid={`fallback-article-cover-${a.id}`}
    >
      <div className="absolute right-0 top-0 -z-0 h-44 w-44 translate-x-1/3 -translate-y-1/3 rotate-12 border-[18px] border-accent/80" aria-hidden="true" />
      <div className="absolute bottom-0 right-0 -z-0 h-1/2 w-1/2 border-l border-t border-white/30" aria-hidden="true" />
      <div className="relative z-10 flex items-center gap-2">
        <span className="kicker text-accent">{a.categoryName}</span>
        <span aria-hidden="true">/</span>
        <span className="kicker text-white/75">{a.regionName}</span>
      </div>
      <div className="relative z-10 max-w-[36rem]">
        <p className="font-mono text-[10px] uppercase tracking-[0.18em] text-white/65">Laporan konstruksi · {a.batchLabel}</p>
        <p className="mt-2 font-display text-2xl font-bold leading-tight sm:text-3xl">{a.title}</p>
        <p className="mt-2 line-clamp-3 text-sm leading-relaxed text-white/75">{a.summary}</p>
      </div>
    </div>
  );
}

export function LeadCard({ a }: { a: PublicArticleSummary }) {
  const [coverFailed, setCoverFailed] = useState(false);
  const showCoverFallback = !a.coverImageUrl || coverFailed;

  return (
    <Link href={`/artikel/${a.slug}`} data-testid={`card-headline-${a.id}`} className="group block">
      <div className="relative overflow-hidden">
        <LeadCover a={a} showFallback={showCoverFallback} onImageError={() => setCoverFailed(true)} />
        {a.isSample && <SampleBadge show className="absolute left-3 top-3 text-xs" />}
      </div>
      {!showCoverFallback && a.coverImageCredit && <p className="mt-1 text-right font-mono text-[10px] text-muted-foreground">Foto: {a.coverImageCredit}</p>}
      <div className="mt-3">
        {!showCoverFallback && (
          <>
            <Meta a={a} />
            <h1 className="mt-2 font-display text-3xl font-extrabold leading-[1.08] tracking-tight group-hover:text-primary md:text-[2.6rem]">{a.title}</h1>
            <p className="mt-3 text-[1.02rem] leading-relaxed text-foreground/80">{a.summary}</p>
          </>
        )}
        <p className="mt-3 font-mono text-[11px] text-muted-foreground" data-testid={`text-headline-time-${a.id}`}>
          {a.authorName} &middot; {formatWib(a.publishedAt ?? a.scheduledAt)} &middot; {a.batchLabel}
        </p>
      </div>
    </Link>
  );
}

export function RowCard({ a, compact }: { a: PublicArticleSummary; compact?: boolean }) {
  return (
    <Link href={`/artikel/${a.slug}`} data-testid={`card-article-${a.id}`} className="group flex gap-4 border-b border-border py-4 first:pt-0">
      {!compact && <Cover a={a} className="h-20 w-28 shrink-0 sm:h-24 sm:w-36" />}
      <div className="min-w-0 flex-1">
        <Meta a={a} />
        <h3 className={cn("mt-1 font-display font-bold leading-snug group-hover:text-primary", compact ? "text-base" : "text-lg md:text-xl")}>{a.title}</h3>
        {!compact && <p className="mt-1 line-clamp-2 text-sm text-muted-foreground">{a.summary}</p>}
        <p className="mt-1.5 font-mono text-[10.5px] text-muted-foreground">
          {formatWib(a.publishedAt ?? a.scheduledAt)} &middot; {a.batchLabel}
        </p>
      </div>
    </Link>
  );
}

export function TileCard({ a }: { a: PublicArticleSummary }) {
  return (
    <Link href={`/artikel/${a.slug}`} data-testid={`card-tile-${a.id}`} className="group block border-t-4 border-primary bg-card p-4 transition-colors hover:border-accent">
      <Meta a={a} />
      <h3 className="mt-2 font-display text-lg font-bold leading-snug group-hover:text-primary">{a.title}</h3>
      <p className="mt-2 line-clamp-3 text-sm text-muted-foreground">{a.summary}</p>
    </Link>
  );
}
