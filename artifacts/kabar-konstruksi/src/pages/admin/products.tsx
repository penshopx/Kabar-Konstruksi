import { useState } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { ExternalLink, Pencil, Plus, Trash2 } from "lucide-react";
import { useListAdminProducts, getListAdminProductsQueryKey, useCreateAdminProduct, useUpdateAdminProduct, useDeleteAdminProduct } from "@workspace/api-client-react";
import type { RelatedProduct } from "@workspace/api-client-react";
import { AdminLayout, Btn, Field, inputCls } from "@/components/admin/admin-layout";
import { EmptyState, ErrorState } from "@/components/site/common";
import { Skeleton } from "@/components/ui/skeleton";
import { Switch } from "@/components/ui/switch";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle } from "@/components/ui/alert-dialog";
import { useToast } from "@/hooks/use-toast";
import { errData } from "@/lib/format";

const BLANK = { slug: "", name: "", shortDescription: "", targetUrl: "", categoryTag: "", isActive: true, sortOrder: "0" };

export default function AdminProductsPage() {
  const qc = useQueryClient();
  const { toast } = useToast();
  const list = useListAdminProducts({ query: { queryKey: getListAdminProductsQueryKey() } });
  const create = useCreateAdminProduct();
  const update = useUpdateAdminProduct();
  const del = useDeleteAdminProduct();
  const [editing, setEditing] = useState<RelatedProduct | null>(null);
  const [open, setOpen] = useState(false);
  const [f, setF] = useState(BLANK);
  const [err, setErr] = useState<string | null>(null);
  const [delTarget, setDelTarget] = useState<RelatedProduct | null>(null);

  const refresh = () => qc.invalidateQueries({ queryKey: getListAdminProductsQueryKey() });
  const openNew = () => { setEditing(null); setF(BLANK); setErr(null); setOpen(true); };
  const openEdit = (p: RelatedProduct) => { setEditing(p); setF({ slug: p.slug, name: p.name, shortDescription: p.shortDescription, targetUrl: p.targetUrl, categoryTag: p.categoryTag, isActive: p.isActive, sortOrder: String(p.sortOrder) }); setErr(null); setOpen(true); };

  const submit = () => {
    const base = { name: f.name, shortDescription: f.shortDescription, targetUrl: f.targetUrl, categoryTag: f.categoryTag, isActive: f.isActive, sortOrder: Number(f.sortOrder) || 0 };
    const opts = { onSuccess: () => { toast({ title: editing ? "Produk diperbarui" : "Produk ditambahkan" }); setOpen(false); refresh(); }, onError: (e: unknown) => setErr(errData(e).error ?? "Gagal menyimpan") };
    if (editing) update.mutate({ id: editing.id, data: base }, opts);
    else create.mutate({ data: { ...base, slug: f.slug } }, opts);
  };

  return (
    <AdminLayout title="Produk Terkait Gustafta" actions={<Btn onClick={openNew} data-testid="button-new-product"><Plus className="h-4 w-4" /> Produk Baru</Btn>}>
      <p className="mb-5 max-w-3xl border-l-4 border-accent bg-card p-3 text-sm">Produk dan CTA ini tampil sebagai <strong>Tautan Terkait Gustafta</strong> yang terpisah dari isi berita. Hindari klaim jaminan lulus sertifikasi dan urgensi palsu.</p>
      {list.isLoading ? <div className="space-y-2">{[0, 1, 2].map((i) => <Skeleton key={i} className="h-16 rounded-none" />)}</div> : list.isError ? <ErrorState onRetry={() => list.refetch()} /> : !list.data?.length ? <EmptyState title="Belum ada produk">Tambahkan produk pembelajaran Gustafta untuk ditautkan ke artikel.</EmptyState> : (
        <div className="divide-y border bg-card">
          {[...list.data].sort((a, b) => a.sortOrder - b.sortOrder).map((p) => (
            <div key={p.id} className="flex flex-wrap items-center gap-4 p-4" data-testid={`row-product-${p.id}`}>
              <span className="w-8 font-mono text-xs text-muted-foreground">{p.sortOrder}</span>
              <div className="min-w-0 flex-1">
                <p className="font-semibold">{p.name} <span className="ml-1 font-mono text-[10px] text-muted-foreground">{p.categoryTag}</span></p>
                <p className="text-sm text-muted-foreground">{p.shortDescription}</p>
                <a href={p.targetUrl} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-1 break-all font-mono text-[11px] text-primary">{p.targetUrl}<ExternalLink className="h-3 w-3" /></a>
              </div>
              <label className="flex items-center gap-2 text-xs"><Switch checked={p.isActive} onCheckedChange={(v) => update.mutate({ id: p.id, data: { isActive: v } }, { onSuccess: refresh })} data-testid={`switch-active-${p.id}`} />{p.isActive ? "Aktif" : "Nonaktif"}</label>
              <Btn variant="outline" onClick={() => openEdit(p)} data-testid={`button-edit-${p.id}`}><Pencil className="h-3.5 w-3.5" /></Btn>
              <Btn variant="outline" className="text-destructive" onClick={() => setDelTarget(p)} data-testid={`button-delete-${p.id}`}><Trash2 className="h-3.5 w-3.5" /></Btn>
            </div>
          ))}
        </div>
      )}

      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent className="max-w-lg rounded-none">
          <DialogHeader><DialogTitle className="font-display text-2xl">{editing ? "Ubah produk" : "Produk baru"}</DialogTitle></DialogHeader>
          <div className="grid gap-3">
            {!editing && <Field label="Slug"><input className={inputCls} value={f.slug} onChange={(e) => setF({ ...f, slug: e.target.value })} data-testid="input-product-slug" /></Field>}
            <Field label="Nama"><input className={inputCls} value={f.name} onChange={(e) => setF({ ...f, name: e.target.value })} data-testid="input-product-name" /></Field>
            <Field label="Deskripsi singkat"><textarea rows={2} className={inputCls} value={f.shortDescription} onChange={(e) => setF({ ...f, shortDescription: e.target.value })} data-testid="input-product-desc" /></Field>
            <Field label="URL tujuan"><input className={inputCls} value={f.targetUrl} onChange={(e) => setF({ ...f, targetUrl: e.target.value })} data-testid="input-product-url" /></Field>
            <div className="grid grid-cols-2 gap-3">
              <Field label="Tag kategori"><input className={inputCls} value={f.categoryTag} onChange={(e) => setF({ ...f, categoryTag: e.target.value })} data-testid="input-product-tag" /></Field>
              <Field label="Urutan"><input type="number" className={inputCls} value={f.sortOrder} onChange={(e) => setF({ ...f, sortOrder: e.target.value })} data-testid="input-product-order" /></Field>
            </div>
            <label className="flex items-center gap-2 text-sm"><Switch checked={f.isActive} onCheckedChange={(v) => setF({ ...f, isActive: v })} /> Aktif</label>
            {err && <p className="text-sm text-destructive">{err}</p>}
            <div className="flex justify-end gap-2"><Btn variant="outline" onClick={() => setOpen(false)}>Batal</Btn><Btn onClick={submit} disabled={create.isPending || update.isPending} data-testid="button-save-product">Simpan</Btn></div>
          </div>
        </DialogContent>
      </Dialog>

      <AlertDialog open={!!delTarget} onOpenChange={(o) => !o && setDelTarget(null)}>
        <AlertDialogContent className="rounded-none">
          <AlertDialogHeader><AlertDialogTitle>Hapus produk "{delTarget?.name}"?</AlertDialogTitle><AlertDialogDescription>Artikel yang menautkan produk ini tidak lagi menampilkan tautannya.</AlertDialogDescription></AlertDialogHeader>
          <AlertDialogFooter><AlertDialogCancel className="rounded-none">Batal</AlertDialogCancel><AlertDialogAction className="rounded-none bg-destructive" data-testid="button-confirm-delete" onClick={() => delTarget && del.mutate({ id: delTarget.id }, { onSuccess: () => { toast({ title: "Produk dihapus" }); refresh(); setDelTarget(null); }, onError: (e) => toast({ title: "Gagal", description: errData(e).error, variant: "destructive" }) })}>Hapus</AlertDialogAction></AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </AdminLayout>
  );
}
