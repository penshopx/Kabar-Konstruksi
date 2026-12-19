import { useEffect } from "react";
import { ExternalLink } from "lucide-react";
import { useGetPublicPipeline, getGetPublicPipelineQueryKey } from "@workspace/api-client-react";
import { PublicLayout } from "@/components/site/public-layout";
import { ErrorState, ListSkeleton, SectionHead, TierBadge } from "@/components/site/common";
import { applySeo } from "@/lib/seo";

export default function PipelinePage() {
  const { data, isLoading, isError, refetch } = useGetPublicPipeline({ query: { queryKey: getGetPublicPipelineQueryKey() } });
  useEffect(() => applySeo({ title: "Pipeline & Aturan Redaksi — KabarKonstruksi", description: "Alur kerja redaksi: Riset, Kolektor, Penulis, Editor, gerbang kualitas, aturan Hold, dan daftar sumber." }), []);

  return (
    <PublicLayout>
      <div className="mx-auto max-w-6xl px-4 py-10">
        <p className="kicker text-accent">Transparansi Redaksi</p>
        <h1 className="font-display text-4xl font-extrabold md:text-5xl">Pipeline &amp; Aturan</h1>
        <p className="mt-2 max-w-2xl text-muted-foreground">Setiap artikel melewati empat tahap dan gerbang kualitas sebelum tayang. Artikel yang tidak memenuhi syarat ditahan (Hold) sampai ditinjau manusia.</p>
        {isLoading ? <div className="mt-8"><ListSkeleton /></div> : isError || !data ? <div className="mt-8"><ErrorState onRetry={() => refetch()} /></div> : (
          <>
            <ol className="mt-10 grid gap-0 md:grid-cols-4" data-testid="list-stages">
              {data.stages.map((s) => (
                <li key={s.step} className="relative border border-foreground p-5 md:-ml-px">
                  <span className="font-display text-5xl font-extrabold text-primary/20">{String(s.step).padStart(2, "0")}</span>
                  <p className="font-display text-xl font-bold">{s.name}</p>
                  <p className="mt-1 text-sm">{s.role}</p>
                  <p className="mt-3 border-t pt-2 text-xs text-muted-foreground"><span className="kicker text-accent">Gerbang</span><br />{s.qualityGate}</p>
                </li>
              ))}
            </ol>
            <section className="mt-14">
              <SectionHead kicker="Aturan" title="Aturan Hold" />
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
            <section className="mt-14">
              <SectionHead kicker="Rujukan" title="Daftar Sumber Tier 1 / Tier 2" />
              <div className="overflow-x-auto">
                <table className="w-full text-sm">
                  <thead><tr className="border-b-2 border-foreground text-left font-mono text-[11px] uppercase"><th className="py-2 pr-3">Sumber</th><th className="pr-3">Tier</th><th className="pr-3">Jenis</th><th className="pr-3">Cakupan</th><th>Catatan Verifikasi</th></tr></thead>
                  <tbody>
                    {data.sources.map((s) => (
                      <tr key={s.id} className="border-b align-top">
                        <td className="py-2.5 pr-3 font-semibold">{s.url ? <a href={s.url} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-1 hover:text-primary">{s.name}<ExternalLink className="h-3 w-3" /></a> : s.name}</td>
                        <td className="pr-3"><TierBadge tier={s.tier} /></td>
                        <td className="pr-3">{s.sourceType}</td>
                        <td className="pr-3">{s.regionScope}</td>
                        <td className="text-muted-foreground">{s.verificationNotes}</td>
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
