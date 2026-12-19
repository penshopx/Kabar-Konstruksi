import crypto from "crypto";
import type { Request, Response, NextFunction } from "express";

export interface SessionUser {
  username: string;
  role: "admin" | "editor";
  displayName: string;
}

const COOKIE_NAME = "kk_editorial_session";
const SESSION_TTL_MS = 1000 * 60 * 60 * 12; // 12 hours

// Ephemeral fallback only if SESSION_SECRET is unset in dev; never used as a password
const EPHEMERAL_FALLBACK_KEY = crypto.randomBytes(32).toString("hex");

function getSigningKey(): string {
  return process.env["SESSION_SECRET"]?.trim() || EPHEMERAL_FALLBACK_KEY;
}

export function isAuthConfigured(): boolean {
  return Boolean(
    process.env["ADMIN_PASSWORD"]?.trim() || process.env["EDITOR_PASSWORD"]?.trim(),
  );
}

export function getAuthEnvHint(): string {
  return "Setel secret ADMIN_PASSWORD (dan opsional EDITOR_PASSWORD, ADMIN_USERNAME, EDITOR_USERNAME) di Replit Secrets untuk mengaktifkan login redaksi.";
}

function safeCompare(a: string, b: string): boolean {
  const bufA = Buffer.from(a, "utf8");
  const bufB = Buffer.from(b, "utf8");
  if (bufA.length !== bufB.length) {
    return false;
  }
  return crypto.timingSafeEqual(bufA, bufB);
}

export function verifyCredentials(username: string, password: string): SessionUser | null {
  const adminUser = (process.env["ADMIN_USERNAME"]?.trim() || "admin").toLowerCase();
  const adminPass = process.env["ADMIN_PASSWORD"]?.trim();

  const editorUser = (process.env["EDITOR_USERNAME"]?.trim() || "editor").toLowerCase();
  const editorPass = process.env["EDITOR_PASSWORD"]?.trim();

  const normalizedInputUser = username.trim().toLowerCase();

  if (adminPass && normalizedInputUser === adminUser && safeCompare(password, adminPass)) {
    return {
      username: adminUser,
      role: "admin",
      displayName: "Admin Redaksi",
    };
  }

  if (editorPass && normalizedInputUser === editorUser && safeCompare(password, editorPass)) {
    return {
      username: editorUser,
      role: "editor",
      displayName: "Editor Redaksi",
    };
  }

  return null;
}

function signToken(payload: { user: SessionUser; exp: number }): string {
  const data = Buffer.from(JSON.stringify(payload), "utf8").toString("base64url");
  const sig = crypto
    .createHmac("sha256", getSigningKey())
    .update(data)
    .digest("base64url");
  return `${data}.${sig}`;
}

function verifyToken(token: string): SessionUser | null {
  const parts = token.split(".");
  if (parts.length !== 2) return null;
  const [data, sig] = parts;
  const expectedSig = crypto
    .createHmac("sha256", getSigningKey())
    .update(data)
    .digest("base64url");

  if (!safeCompare(sig, expectedSig)) return null;

  try {
    const parsed = JSON.parse(Buffer.from(data, "base64url").toString("utf8")) as {
      user?: SessionUser;
      exp?: number;
    };
    if (!parsed.user || !parsed.exp || Date.now() > parsed.exp) {
      return null;
    }
    return parsed.user;
  } catch {
    return null;
  }
}

function isHttpsRequest(req: Request): boolean {
  const xfProto = req.headers["x-forwarded-proto"];
  const proto = Array.isArray(xfProto) ? xfProto[0] : xfProto;
  return req.secure || proto?.split(",")[0]?.trim() === "https" || process.env["NODE_ENV"] === "production";
}

export function setSessionCookie(req: Request, res: Response, user: SessionUser): void {
  const token = signToken({ user, exp: Date.now() + SESSION_TTL_MS });
  const https = isHttpsRequest(req);
  res.cookie(COOKIE_NAME, token, {
    httpOnly: true,
    sameSite: https ? "none" : "lax",
    secure: https,
    maxAge: SESSION_TTL_MS,
    path: "/",
  });
}

export function clearSessionCookie(req: Request, res: Response): void {
  const https = isHttpsRequest(req);
  res.clearCookie(COOKIE_NAME, {
    httpOnly: true,
    sameSite: https ? "none" : "lax",
    secure: https,
    path: "/",
  });
}

export function getSessionUser(req: Request): SessionUser | null {
  const token = req.cookies?.[COOKIE_NAME];
  if (!token || typeof token !== "string") return null;
  return verifyToken(token);
}

declare global {
  namespace Express {
    interface Request {
      editorialUser?: SessionUser;
    }
  }
}

export function requireAuth(req: Request, res: Response, next: NextFunction): void {
  const user = getSessionUser(req);
  if (!user) {
    res.status(401).json({
      error: "Akses redaksi memerlukan login. Silakan masuk terlebih dahulu.",
    });
    return;
  }
  req.editorialUser = user;
  next();
}
