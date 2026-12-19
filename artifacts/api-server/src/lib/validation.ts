import { CATEGORIES, REGIONS } from "./constants";

const SENSITIVE_KEYWORDS = [
  "korupsi",
  "suap",
  "tersangka",
  "ott",
  "kpk",
  "kecelakaan fatal",
  "tewas",
  "pidana",
  "sengketa pengadilan",
  "blacklist",
];

const COST_CEILING_KEYWORDS = [
  "tarif resmi rp",
  "jaminan lulus",
  "pasti lulus",
  "diskon kilat",
  "promo terbatas",
];

export function sanitizeHtml(input: string): string {
  if (!input) return "";
  return input
    .replace(/<script\b[^<]*(?:(?!<\/script>)<[^<]*)*<\/script>/gi, "")
    .replace(/<iframe\b[^<]*(?:(?!<\/iframe>)<[^<]*)*<\/iframe>/gi, "")
    .replace(/<object\b[^<]*(?:(?!<\/object>)<[^<]*)*<\/object>/gi, "")
    .replace(/<embed\b[^>]*>/gi, "")
    .replace(/\son\w+\s*=\s*(?:"[^"]*"|'[^']*'|[^\s>]+)/gi, "")
    .replace(/javascript:/gi, "");
}

export function slugify(text: string): string {
  return text
    .toLowerCase()
    .normalize("NFKD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[^a-z0-9\s-]/g, "")
    .trim()
    .replace(/\s+/g, "-")
    .replace(/-+/g, "-")
    .slice(0, 96);
}

export interface PublishReadiness {
  ready: boolean;
  missingFields: string[];
  holdBlocking: boolean;
}

export function validatePublishReadiness(article: {
  title?: string | null;
  content?: string | null;
  categorySlug?: string | null;
  regionSlug?: string | null;
  sourceName?: string | null;
  coverImageCredit?: string | null;
  coverImageLicense?: string | null;
  status?: string | null;
  holdReasons?: string[] | null;
}): PublishReadiness {
  const missingFields: string[] = [];

  if (!article.title?.trim()) missingFields.push("Judul artikel");
  if (!article.content?.trim() || article.content.trim().length < 40) {
    missingFields.push("Isi artikel (minimal 40 karakter)");
  }
  if (!article.categorySlug?.trim() || !CATEGORIES.some((c) => c.slug === article.categorySlug)) {
    missingFields.push("Kategori valid");
  }
  if (!article.regionSlug?.trim() || !REGIONS.some((r) => r.slug === article.regionSlug)) {
    missingFields.push("Wilayah prioritas valid");
  }
  if (!article.sourceName?.trim()) {
    missingFields.push("Sumber utama");
  }
  if (!article.coverImageCredit?.trim()) {
    missingFields.push("Kredit gambar sampul");
  }
  if (!article.coverImageLicense?.trim()) {
    missingFields.push("Lisensi gambar sampul");
  }

  const holdBlocking =
    article.status === "hold" ||
    (Array.isArray(article.holdReasons) && article.holdReasons.length > 0);

  return {
    ready: missingFields.length === 0 && !holdBlocking,
    missingFields,
    holdBlocking,
  };
}

export interface TayangDecisionValidation {
  allowed: boolean;
  requiresHumanReview: boolean;
  missingFields: string[];
  holdReasons: string[];
  error?: string;
}

export function validateTayangDecision(
  article: {
    title?: string | null;
    content?: string | null;
    categorySlug?: string | null;
    regionSlug?: string | null;
    sourceName?: string | null;
    coverImageCredit?: string | null;
    coverImageLicense?: string | null;
    status?: string | null;
    holdReasons?: string[] | null;
  },
  humanReviewed: boolean,
): TayangDecisionValidation {
  const holdReasons = article.holdReasons ?? [];
  const readiness = validatePublishReadiness({
    ...article,
    status: article.status === "hold" ? "hold" : "menunggu_persetujuan",
    holdReasons,
  });
  const requiresHumanReview = article.status === "hold" || !readiness.ready;

  if (readiness.missingFields.length > 0 || holdReasons.length > 0) {
    const blockers = [
      ...readiness.missingFields,
      ...(holdReasons.length > 0
        ? [`Alasan Hold belum diselesaikan: ${holdReasons.join("; ")}`]
        : []),
    ];
    return {
      allowed: false,
      requiresHumanReview,
      missingFields: readiness.missingFields,
      holdReasons,
      error: `Artikel belum layak tayang. Lengkapi sumber dan field wajib serta selesaikan alasan Hold terlebih dahulu: ${blockers.join(" | ")}.`,
    };
  }

  if (requiresHumanReview && !humanReviewed) {
    return {
      allowed: false,
      requiresHumanReview,
      missingFields: [],
      holdReasons,
      error: "Tayang terkunci. Artikel ini wajib ditinjau manusia; centang konfirmasi tinjauan sebelum menayangkan.",
    };
  }

  return {
    allowed: true,
    requiresHumanReview,
    missingFields: [],
    holdReasons,
  };
}

export function detectAutoHoldReasons(
  article: {
    title?: string | null;
    summary?: string | null;
    content?: string | null;
    sourceName?: string | null;
    coverImageCredit?: string | null;
    coverImageLicense?: string | null;
  },
  existingTitles: string[] = [],
): string[] {
  const reasons: string[] = [];
  const combined = `${article.title ?? ""} ${article.summary ?? ""} ${article.content ?? ""}`.toLowerCase();

  if (!article.sourceName?.trim()) {
    reasons.push("Klaim tanpa sumber: sumber utama belum diisi.");
  }

  if (!article.coverImageCredit?.trim() || !article.coverImageLicense?.trim()) {
    reasons.push("Foto tanpa lisensi/kredit: kredit atau lisensi gambar sampul belum lengkap.");
  }

  const matchedSensitive = SENSITIVE_KEYWORDS.filter((kw) => combined.includes(kw));
  if (matchedSensitive.length > 0) {
    reasons.push(`Topik sensitif terdeteksi (${matchedSensitive.slice(0, 3).join(", ")}): wajib tinjauan manusia.`);
  }

  const matchedCost = COST_CEILING_KEYWORDS.filter((kw) => combined.includes(kw));
  if (matchedCost.length > 0) {
    reasons.push(`Plafon biaya/klaim komersial (${matchedCost.slice(0, 2).join(", ")}): wajib tinjauan redaksi.`);
  }

  const normalizedTitle = (article.title ?? "").trim().toLowerCase();
  if (
    normalizedTitle &&
    existingTitles.some((t) => t.trim().toLowerCase() === normalizedTitle)
  ) {
    reasons.push("Dugaan duplikat: judul identik dengan artikel yang sudah ada di database.");
  }

  return reasons;
}

export function parseCsvRows(csvText: string): Record<string, string>[] {
  const lines: string[] = [];
  let current = "";
  let inQuotes = false;

  for (let i = 0; i < csvText.length; i++) {
    const ch = csvText[i];
    if (ch === '"') {
      if (inQuotes && csvText[i + 1] === '"') {
        current += '"';
        i++;
      } else {
        inQuotes = !inQuotes;
      }
    } else if ((ch === "\n" || ch === "\r") && !inQuotes) {
      if (current.trim().length > 0) {
        lines.push(current);
      }
      current = "";
    } else {
      current += ch;
    }
  }
  if (current.trim().length > 0) {
    lines.push(current);
  }

  if (lines.length < 2) return [];

  const splitLine = (line: string): string[] => {
    const cols: string[] = [];
    let val = "";
    let quoted = false;
    for (let i = 0; i < line.length; i++) {
      const ch = line[i];
      if (ch === '"') {
        if (quoted && line[i + 1] === '"') {
          val += '"';
          i++;
        } else {
          quoted = !quoted;
        }
      } else if (ch === "," && !quoted) {
        cols.push(val.trim());
        val = "";
      } else {
        val += ch;
      }
    }
    cols.push(val.trim());
    return cols;
  };

  const headers = splitLine(lines[0]).map((h) => h.trim());
  const rows: Record<string, string>[] = [];

  for (let i = 1; i < lines.length; i++) {
    const values = splitLine(lines[i]);
    const row: Record<string, string> = {};
    headers.forEach((header, idx) => {
      row[header] = values[idx] ?? "";
    });
    rows.push(row);
  }

  return rows;
}
