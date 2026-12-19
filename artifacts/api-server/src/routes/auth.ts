import { Router, type IRouter } from "express";
import { LoginAdminBody } from "@workspace/api-zod";
import {
  clearSessionCookie,
  getAuthEnvHint,
  getSessionUser,
  isAuthConfigured,
  setSessionCookie,
  verifyCredentials,
} from "../lib/auth";

const router: IRouter = Router();

router.get("/auth/me", (req, res) => {
  const user = getSessionUser(req);
  res.json({
    authenticated: Boolean(user),
    authConfigured: isAuthConfigured(),
    envHint: getAuthEnvHint(),
    user: user ?? null,
  });
});

router.post("/auth/login", (req, res) => {
  if (!isAuthConfigured()) {
    res.status(503).json({
      error:
        "Login redaksi belum aktif karena secret ADMIN_PASSWORD (atau EDITOR_PASSWORD) belum disetel di Replit Secrets.",
    });
    return;
  }

  const parsed = LoginAdminBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: "Nama pengguna dan kata sandi wajib diisi." });
    return;
  }

  const user = verifyCredentials(parsed.data.username, parsed.data.password);
  if (!user) {
    req.log.warn({ username: parsed.data.username }, "Failed editorial login attempt");
    res.status(401).json({ error: "Nama pengguna atau kata sandi tidak sesuai." });
    return;
  }

  setSessionCookie(req, res, user);
  req.log.info({ username: user.username, role: user.role }, "Editorial user signed in");
  res.json({
    authenticated: true,
    authConfigured: true,
    envHint: getAuthEnvHint(),
    user,
  });
});

router.post("/auth/logout", (req, res) => {
  clearSessionCookie(req, res);
  res.json({ success: true, message: "Sesi redaksi telah diakhiri." });
});

export default router;
