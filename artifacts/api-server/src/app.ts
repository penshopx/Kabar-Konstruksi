import express, { type Express } from "express";
import cors from "cors";
import cookieParser from "cookie-parser";
import pinoHttp from "pino-http";
import router from "./routes";
import { logger } from "./lib/logger";

const app: Express = express();

app.use(
  pinoHttp({
    logger,
    serializers: {
      req(req) {
        return {
          id: req.id,
          method: req.method,
          url: req.url?.split("?")[0],
        };
      },
      res(res) {
        return {
          statusCode: res.statusCode,
        };
      },
    },
  }),
);

// Configurable canonical host redirect when CANONICAL_HOST and ALTERNATE_HOSTS are set
app.use((req, res, next) => {
  const canonicalHost = process.env["CANONICAL_HOST"]?.trim().toLowerCase();
  const alternateRaw = process.env["ALTERNATE_HOSTS"]?.trim();
  if (canonicalHost && alternateRaw) {
    const alternates = alternateRaw
      .split(",")
      .map((h) => h.trim().toLowerCase())
      .filter((h) => h && h !== canonicalHost);
    const reqHost = (req.get("host") || "").toLowerCase().split(":")[0];
    if (reqHost && alternates.includes(reqHost)) {
      const targetUrl = `https://${canonicalHost}${req.originalUrl}`;
      res.redirect(301, targetUrl);
      return;
    }
  }
  next();
});

app.use(cors({ origin: true, credentials: true }));
app.use(cookieParser());
app.use(express.json({ limit: "2mb" }));
app.use(express.urlencoded({ extended: true, limit: "2mb" }));

app.use("/api", router);

export default app;
