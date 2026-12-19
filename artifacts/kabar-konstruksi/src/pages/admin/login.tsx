import { useEffect, useState, type FormEvent } from "react";
import { Link, useLocation } from "wouter";
import { useQueryClient } from "@tanstack/react-query";
import { KeyRound, Lock } from "lucide-react";
import { useGetAuthMe, getGetAuthMeQueryKey, useLoginAdmin } from "@workspace/api-client-react";
import { errData } from "@/lib/format";
import { inputCls, Field } from "@/components/admin/admin-layout";

export default function AdminLoginPage() {
  const [, navigate] = useLocation();
  const qc = useQueryClient();
  const me = useGetAuthMe({ query: { queryKey: getGetAuthMeQueryKey(), retry: false } });
  const login = useLoginAdmin();
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [err, setErr] = useState<string | null>(null);

  useEffect(() => { document.title = "Masuk Redaksi — KabarKonstruksi"; }, []);
  useEffect(() => { if (me.data?.authenticated) navigate("/admin"); }, [me.data?.authenticated, navigate]);

  const notConfigured = me.data && me.data.authConfigured === false;

  const submit = (e: FormEvent) => {
    e.preventDefault();
    setErr(null);
    login.mutate({ data: { username, password } }, {
      onSuccess: (res) => {
        qc.setQueryData(getGetAuthMeQueryKey(), res);
        if (res.authenticated) navigate("/admin");
        else setErr("Nama pengguna atau kata sandi salah.");
      },
      onError: (e2) => setErr(errData(e2).error ?? "Gagal masuk."),
    });
  };

  return (
    <div className="grid min-h-[100dvh] md:grid-cols-[1.1fr_1fr]">
      <div className="blueprint relative hidden flex-col justify-between p-10 text-white md:flex">
        <Link href="/" className="font-display text-3xl font-extrabold">KabarKonstruksi</Link>
        <div>
          <p className="kicker text-accent">Meja Redaksi</p>
          <p className="mt-3 max-w-md font-display text-4xl font-bold leading-tight">Tidak ada yang tayang tanpa keputusan manusia.</p>
          <p className="mt-4 max-w-md text-white/70">Riset, kolektor, penulis, editor. Artikel Hold tidak pernah dilewati otomatis.</p>
        </div>
        <div className="hazard h-2 w-32" />
      </div>
      <div className="flex items-center justify-center px-6 py-12">
        <div className="w-full max-w-sm rise">
          <Link href="/" className="font-display text-2xl font-extrabold md:hidden">KabarKonstruksi</Link>
          <p className="kicker mt-6 text-accent md:mt-0">Akses Admin &amp; Editor</p>
          <h1 className="font-display text-3xl font-bold">Masuk Redaksi</h1>

          {notConfigured && (
            <div className="mt-6 border-2 border-accent bg-[hsl(28_92%_52%/0.08)] p-4 text-sm" data-testid="box-auth-not-configured">
              <p className="flex items-center gap-2 font-semibold"><KeyRound className="h-4 w-4" /> Autentikasi belum dikonfigurasi</p>
              <p className="mt-2 text-muted-foreground">Tambahkan Replit Secrets berikut, lalu muat ulang aplikasi:</p>
              <pre className="mt-2 whitespace-pre-wrap break-all bg-foreground p-2 font-mono text-xs text-background" data-testid="text-env-hint">{me.data?.envHint ?? "ADMIN_USERNAME, ADMIN_PASSWORD, SESSION_SECRET"}</pre>
              <p className="mt-2 text-xs text-muted-foreground">Kata sandi tidak pernah disimpan di kode aplikasi.</p>
            </div>
          )}

          <form onSubmit={submit} className="mt-6 space-y-4">
            <Field label="Nama pengguna" hint="Default: admin (bukan alamat email, kecuali ADMIN_USERNAME disetel)"><input className={inputCls + " py-2.5"} placeholder="admin" value={username} onChange={(e) => setUsername(e.target.value)} autoComplete="off" required data-testid="input-username" /></Field>
            <Field label="Kata sandi"><input type="password" className={inputCls + " py-2.5"} value={password} onChange={(e) => setPassword(e.target.value)} autoComplete="current-password" required data-testid="input-password" /></Field>
            {err && <p className="border-l-4 border-destructive bg-[hsl(4_70%_96%)] p-2.5 text-sm text-destructive" data-testid="text-login-error">{err}</p>}
            <button type="submit" disabled={login.isPending || !!notConfigured} className="flex w-full items-center justify-center gap-2 bg-primary py-3 font-semibold text-primary-foreground disabled:opacity-50" data-testid="button-login">
              <Lock className="h-4 w-4" /> {login.isPending ? "Memeriksa..." : "Masuk"}
            </button>
          </form>
          <Link href="/" className="mt-6 block text-center text-sm text-muted-foreground hover:text-primary">Kembali ke portal</Link>
        </div>
      </div>
    </div>
  );
}
