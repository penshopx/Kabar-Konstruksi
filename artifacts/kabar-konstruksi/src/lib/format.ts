export function formatWib(iso?: string | null, withTime = true): string {
  if (!iso) return "-";
  const d = new Date(iso);
  if (isNaN(d.getTime())) return iso;
  const date = new Intl.DateTimeFormat("id-ID", {
    timeZone: "Asia/Jakarta",
    day: "numeric",
    month: "long",
    year: "numeric",
  }).format(d);
  if (!withTime) return date;
  const time = new Intl.DateTimeFormat("id-ID", {
    timeZone: "Asia/Jakarta",
    hour: "2-digit",
    minute: "2-digit",
    hour12: false,
  }).format(d);
  return `${date}, ${time.replace(":", ".")} WIB`;
}

export const STATUS_LABEL: Record<string, string> = {
  draft: "Draft",
  menunggu_persetujuan: "Menunggu Persetujuan",
  tayang: "Tayang",
  pending: "Pending",
  revisi: "Revisi",
  tolak: "Tolak",
  hold: "Hold",
};

export const STATUS_STYLE: Record<string, string> = {
  draft: "bg-muted text-muted-foreground border-border",
  menunggu_persetujuan: "bg-[hsl(45_95%_88%)] text-[hsl(35_80%_25%)] border-[hsl(40_80%_60%)]",
  tayang: "bg-[hsl(160_45%_90%)] text-[hsl(160_60%_22%)] border-[hsl(160_40%_55%)]",
  pending: "bg-secondary text-secondary-foreground border-[hsl(214_40%_70%)]",
  revisi: "bg-[hsl(270_30%_92%)] text-[hsl(270_40%_30%)] border-[hsl(270_25%_70%)]",
  tolak: "bg-[hsl(4_70%_93%)] text-[hsl(4_70%_32%)] border-[hsl(4_60%_70%)]",
  hold: "bg-[hsl(4_72%_44%)] text-white border-[hsl(4_72%_36%)]",
};

export const BATCHES = [
  { slot: "pagi", label: "Pagi", time: "08.00" },
  { slot: "siang", label: "Siang", time: "12.00" },
  { slot: "sore", label: "Sore", time: "16.00" },
  { slot: "malam", label: "Malam", time: "19.30" },
] as const;

export const BATCH_LABEL: Record<string, string> = {
  pagi: "Pagi 08.00",
  siang: "Siang 12.00",
  sore: "Sore 16.00",
  malam: "Malam 19.30",
};

export const TRACK_LABEL: Record<string, string> = {
  none: "Tidak ada",
  pkb: "PKB ASDAMKINDO (SKK Jenjang 7-9)",
  pub: "PUB ASPEKINDO (BUJK)",
};

export const TIER_LABEL: Record<string, string> = {
  tier_1: "Tier 1",
  tier_2: "Tier 2",
};

export interface ApiErrData {
  error?: string;
  missingFields?: string[];
  holdReasons?: string[];
}

export function errData(err: unknown): ApiErrData {
  const e = err as { data?: unknown; message?: string } | null;
  if (e && e.data && typeof e.data === "object") return e.data as ApiErrData;
  return { error: e?.message ?? "Terjadi kesalahan tak terduga." };
}

export function errStatus(err: unknown): number | undefined {
  return (err as { status?: number } | null)?.status;
}

const ALLOWED = new Set(["P", "BR", "STRONG", "EM", "B", "I", "UL", "OL", "LI", "H2", "H3", "H4", "BLOCKQUOTE", "A", "TABLE", "THEAD", "TBODY", "TR", "TD", "TH", "FIGURE", "FIGCAPTION", "SPAN"]);

export function sanitizeHtml(content: string): string {
  if (!/<[a-z][\s\S]*>/i.test(content)) {
    return content
      .split(/\n{2,}/)
      .map((p) => `<p>${escapeHtml(p.trim()).replace(/\n/g, "<br/>")}</p>`)
      .join("");
  }
  const doc = new DOMParser().parseFromString(`<div>${content}</div>`, "text/html");
  const walk = (node: Element) => {
    Array.from(node.children).forEach((child) => {
      if (!ALLOWED.has(child.tagName)) {
        if (["SCRIPT", "STYLE", "IFRAME", "OBJECT", "EMBED"].includes(child.tagName)) {
          child.remove();
          return;
        }
        walk(child);
        child.replaceWith(...Array.from(child.childNodes));
        return;
      }
      Array.from(child.attributes).forEach((a) => {
        const keep = child.tagName === "A" && a.name === "href" && /^(https?:|mailto:|\/)/i.test(a.value.trim());
        if (!keep) child.removeAttribute(a.name);
      });
      if (child.tagName === "A") {
        child.setAttribute("rel", "noopener noreferrer");
        child.setAttribute("target", "_blank");
      }
      walk(child);
    });
  };
  const root = doc.body.firstElementChild as Element;
  walk(root);
  return root.innerHTML;
}

export function escapeHtml(s: string) {
  return s.replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c] as string);
}

export function splitLines(s?: string | null): string[] {
  return (s ?? "").split(/\n+/).map((x) => x.replace(/^[-*\u2022]\s*/, "").trim()).filter(Boolean);
}
