import { useState } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { ExternalLink, Pencil, Plus, Trash2 } from "lucide-react";
import { useListAdminSources, getListAdminSourcesQueryKey, useCreateAdminSource, useUpdateAdminSource, useDeleteAdminSource } from "@workspace/api-client-react";
import type { EditorialSource, SourceInputTier } from "@workspace/api-client-react";
import { AdminLayout, Btn, Field, inputCls } from "@/components/admin/admin-layout";
import { EmptyState, ErrorState, TierBadge } from "@/components/site/common";
import { Skeleton } from "@/components/ui/skeleton";
import { Switch } from "@/components/ui/switch";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle } from "@/components/ui/alert-dialog";
import { useToast } from "@/hooks/use-toast";
import { errData } from "@/lib/format";

const BLANK = { name: "", url: "", tier: "tier_1" as SourceInputTier, sourceType: "", regionScope: "Nasional", verificationNotes: "", isActive: true };

export default function AdminSourcesPage() {
  const qc = useQueryClient();
  const { toast } = useToast();
  const list = useListAdminSources({ query: { queryKey: getListAdminSourcesQueryKey() } });
  const create = useCreateAdminSource();
  const update = useUpdateAdminSource();
  const del = useDeleteAdminSource();
  const [editing, setEditing] = useState<EditorialSource | null>(null);
  const [open, setOpen] = useState(false);
  const [f, setF] = useState(BLANK);
  const [err, setErr] = useState<string | null>(null);
  const [tierFilter, setTierFilter] = useState("");
  const [delTarget, setDelTarget] = useState<EditorialSource | null>(null);

  const refresh = () => qc.invalidateQueries({ queryKey: getListAdminSourcesQueryKey() });
  const openNew = () => { setEditing(null); setF(BLANK); setErr(null); setOpen(true); };
  const openEdit = (s: EditorialSource) => { setEditing(s); setF({ name: s.name, url: s.url ?? "", tier: s.tier, sourceType: s.sourceType, regionScope: s.regionScope, verificationNotes: s.verificationNotes, isActive: s.isActive }); setErr(null); setOpen(true); };
  const submit = () => {
    const data = { ...f, url: f.url.trim() || null };
    const opts = { onSuccess: () => { toast({ title: editing ? "Sumber diperbarui" : "Sumber ditambahkan" }); setOpen(false); refresh(); }, onError: (e: unknown) => setErr(errData(e).error ?? "Gagal menyimpan") };
    if (editing) update.mutate({ id: editing.id, data }, opts);
    else create.mutate({ data }, opts);
  };
  const rows = (list.data ?? []).filter((s) => !tierFilter || s.tier === tierFilter);

  return (
    <AdminLayout title="Sumber Redaksi" actions={<Btn onClick={openNew} data-testid="button-new-source"><Plus className="h-4 w-4" /> Sumber Baru</Btn>}>
      <div className="mb-4 flex gap-1">
        {[["", "Semua"], ["tier_1", "Tier 1"], ["tier_2", "Tier 2"]].map(([v, l]) => <Btn key={v} variant={tierFilter === v ? "primary" : "outline"} onClick={() => setTierFilter(v)} data-testid={`button-tier-${v || "all"}`}>{l}</Btn>)}
      </div>
      {list.isLoading ? <div className="space-y-2">{[0, 1, 2].map((i) => <Skeleton key={i} className="h-12 rounded-none" />)}</div> : list.isError ? <ErrorState onRetry={() => list.refetch()} /> : rows.length === 0 ? <EmptyState title="Belum ada sumber">Daftarkan sumber resmi Tier 1 (regulator, LPSE, kementerian) dan Tier 2 (asosiasi, media kredibel).</EmptyState> : (
        <div className="overflow-x-auto border bg-card">
          <table className="w-full text-sm">
            <thead className="bg-muted/50"><tr className="text-left font-mono text-[10px] uppercase text-muted-foreground"><th className="p-2.5">Sumber</th><th className="p-2.5">Tier</th><th className="p-2.5">Jenis</th><th className="p-2.5">Cakupan</th><th className="p-2.5">Catatan</th><th className="p-2.5">Aktif</th><th className="p-2.5" /></tr></thead>
            <tbody>{rows.map((s) => (
              <tr key={s.id} className="border-t align-top" data-testid={`row-source-${s.id}`}>
                <td className="p-2.5 font-semibold">{s.name}{s.url && <a href={s.url} target="_blank" rel="noopener noreferrer" className="ml-1 inline-block text-primary"><ExternalLink className="h-3 w-3" /></a>}</td>
                <td className="p-2.5"><TierBadge tier={s.tier} /></td>
                <td className="p-2.5">{s.sourceType}</td>
                <td className="p-2.5">{s.regionScope}</td>
                <td className="max-w-xs p-2.5 text-xs text-muted-foreground">{s.verificationNotes}</td>
                <td className="p-2.5"><Switch checked={s.isActive} onCheckedChange={(v) => update.mutate({ id: s.id, data: { isActive: v } }, { onSuccess: refresh })} data-testid={`switch-source-${s.id}`} /></td>
                <td className="p-2.5"><div className="flex gap-1"><Btn variant="outline" onClick={() => openEdit(s)} data-testid={`button-edit-source-${s.id}`}><Pencil className="h-3.5 w-3.5" /></Btn><Btn variant="outline" className="text-destructive" onClick={() => setDelTarget(s)} data-testid={`button-delete-source-${s.id}`}><Trash2 className="h-3.5 w-3.5" /></Btn></div></td>
              </tr>
            ))}</tbody>
          </table>
        </div>
      )}

      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent className="max-w-lg rounded-none">
          <DialogHeader><DialogTitle className="font-display text-2xl">{editing ? "Ubah sumber" : "Sumber baru"}</DialogTitle></DialogHeader>
          <div className="grid gap-3">
            <Field label="Nama"><input className={inputCls} value={f.name} onChange={(e) => setF({ ...f, name: e.target.value })} data-testid="input-source-name" /></Field>
            <Field label="URL"><input className={inputCls} value={f.url} onChange={(e) => setF({ ...f, url: e.target.value })} data-testid="input-source-url" /></Field>
            <div className="grid grid-cols-2 gap-3">
              <Field label="Tier"><select className={inputCls} value={f.tier} onChange={(e) => setF({ ...f, tier: e.target.value as SourceInputTier })} data-testid="select-source-tier"><option value="tier_1">Tier 1</option><option value="tier_2">Tier 2</option></select></Field>
              <Field label="Jenis sumber"><input className={inputCls} value={f.sourceType} onChange={(e) => setF({ ...f, sourceType: e.target.value })} placeholder="Regulator, LPSE, Asosiasi" data-testid="input-source-type" /></Field>
            </div>
            <Field label="Cakupan wilayah"><input className={inputCls} value={f.regionScope} onChange={(e) => setF({ ...f, regionScope: e.target.value })} data-testid="input-source-region" /></Field>
            <Field label="Catatan verifikasi"><textarea rows={3} className={inputCls} value={f.verificationNotes} onChange={(e) => setF({ ...f, verificationNotes: e.target.value })} data-testid="input-source-notes" /></Field>
            <label className="flex items-center gap-2 text-sm"><Switch checked={f.isActive} onCheckedChange={(v) => setF({ ...f, isActive: v })} /> Aktif</label>
            {err && <p className="text-sm text-destructive">{err}</p>}
            <div className="flex justify-end gap-2"><Btn variant="outline" onClick={() => setOpen(false)}>Batal</Btn><Btn onClick={submit} disabled={create.isPending || update.isPending} data-testid="button-save-source">Simpan</Btn></div>
          </div>
        </DialogContent>
      </Dialog>

      <AlertDialog open={!!delTarget} onOpenChange={(o) => !o && setDelTarget(null)}>
        <AlertDialogContent className="rounded-none">
          <AlertDialogHeader><AlertDialogTitle>Hapus sumber "{delTarget?.name}"?</AlertDialogTitle><AlertDialogDescription>Tindakan ini tidak dapat dibatalkan.</AlertDialogDescription></AlertDialogHeader>
          <AlertDialogFooter><AlertDialogCancel className="rounded-none">Batal</AlertDialogCancel><AlertDialogAction className="rounded-none bg-destructive" data-testid="button-confirm-delete" onClick={() => delTarget && del.mutate({ id: delTarget.id }, { onSuccess: () => { toast({ title: "Sumber dihapus" }); refresh(); setDelTarget(null); }, onError: (e) => toast({ title: "Gagal", description: errData(e).error, variant: "destructive" }) })}>Hapus</AlertDialogAction></AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </AdminLayout>
  );
}
