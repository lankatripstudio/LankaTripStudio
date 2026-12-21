import "dotenv/config";
import express, { type ErrorRequestHandler, type Express } from "express";
import cors from "cors";
import path from "node:path";
import { db, databaseReady, isDatabaseDown } from "./db";
import { optionalAuth } from "./middleware/auth";
import { csrfGuard } from "./lib/session";
import { authRoutes } from "./routes/auth.routes";
import { catalogRoutes, listingRoutes } from "./routes/catalog.routes";
import { draftRoutes, basketRoutes, generatedPlanningRoutes } from "./routes/planning.routes";
import { savedDraftRoutes } from "./routes/savedDrafts.routes";
import { quoteRoutes, bookingRoutes } from "./routes/checkout.routes";
import { supplierRoutes, plannerRoutes } from "./routes/partner.routes";
import { agreementRoutes } from "./routes/agreement.routes";
import { adminRoutes, financeRoutes } from "./routes/adminFinance.routes";
import { adminCatalogRoutes } from "./routes/adminCatalog.routes";
import { agencyRoutes, modelBRoutes } from "./routes/agency.routes";
import { consultationRoutes } from "./routes/consultations.routes";
import { inquiryRoutes } from "./routes/inquiries.routes";
import { travelRoutes } from "./routes/travel.routes";
import { goRoutes } from "./routes/go.routes";
import { flightAdminRoutes, flightGoRoutes, flightPublicRoutes } from "./routes/flights.routes";
import { carAdminRoutes, carGoRoutes, carPublicRoutes } from "./routes/cars.routes";
import { rateLimit } from "./lib/rateLimit";
import { adminTravelRoutes } from "./routes/adminTravel.routes";
import swaggerUi from "swagger-ui-express";
import swaggerDocument from "./swagger-output.json";

const app: Express = express();
app.disable("x-powered-by");
// Behind one proxy (e.g. the hosting platform) so req.ip is the visitor, used only for rate limits.
app.set("trust proxy", Number(process.env.TRUST_PROXY ?? 1));
app.use((_req, res, next) => {
  res.set("X-Content-Type-Options", "nosniff");
  res.set("Referrer-Policy", "strict-origin-when-cross-origin");
  res.set("X-Frame-Options", "DENY");
  if (process.env.NODE_ENV === "production") res.set("Strict-Transport-Security", "max-age=31536000; includeSubDomains");
  next();
});
// Browsers only call the API directly for public data (airports, photos); signed-in calls go through the website.
app.use(cors({ origin: (process.env.WEB_ORIGIN ?? "http://localhost:3000").split(",").map((value) => value.trim()), credentials: false }));
app.use(express.json({ limit: "7mb" }));
app.use(optionalAuth);
app.use(csrfGuard);
app.use("/uploads", express.static(path.resolve(process.cwd(), "public/uploads")));
app.use("/uploads", express.static(path.resolve(process.cwd(), "../api/TripLanka.Api/wwwroot/uploads")));

// Health check for the host: 200 when the API and database both answer, 503 when the database is down.
app.get("/api/health", async (_req, res) => {
  const database = await databaseReady();
  res.set("Cache-Control", "no-store");
  res.status(database ? 200 : 503).json({ status: database ? "success" : "degraded", database: database ? "up" : "down", version: "1.0" });
});
app.use("/api/auth/login", rateLimit(20, 15 * 60_000, "Too many sign-in attempts. Please wait 15 minutes and try again."));
app.use("/api/auth/register", rateLimit(10, 60 * 60_000, "Too many new accounts from this connection. Please try again later."));
app.use("/api/inquiries", rateLimit(20, 60 * 60_000, "Too many messages from this connection. Please try again later, or email us."));
app.use("/api/consultations", rateLimit(20, 60 * 60_000, "Too many requests from this connection. Please try again later."));
app.use("/api/auth", authRoutes);
app.use("/api/catalog", catalogRoutes);
app.use("/api/travel", travelRoutes);
app.use("/api/travel", flightPublicRoutes);
app.use("/api/travel", carPublicRoutes);
app.use("/api/go/flight", flightGoRoutes);
app.use("/api/go/car", carGoRoutes);
app.use("/api/go", goRoutes);
app.use("/api/listings", listingRoutes);
app.use("/api/trip-drafts", draftRoutes);
app.use("/api/drafts", savedDraftRoutes);
app.use("/api/basket", basketRoutes);
app.use("/api/planning", generatedPlanningRoutes);
app.use("/api/planning/model-b", modelBRoutes);
app.use("/api/quotes", quoteRoutes);
app.use("/api/bookings", bookingRoutes);
app.use("/api/partner/supplier", supplierRoutes);
app.use("/api/partner/planner", plannerRoutes);
app.use("/api/partner/agency", agencyRoutes);
app.use("/api/partner/agreement", agreementRoutes);
app.use("/api/admin", adminRoutes);
app.use("/api/admin", adminCatalogRoutes);
app.use("/api/admin", adminTravelRoutes);
app.use("/api/admin", flightAdminRoutes);
app.use("/api/admin", carAdminRoutes);
app.use("/api/finance", financeRoutes);
app.use("/api/consultations", consultationRoutes);
app.use("/api/inquiries", inquiryRoutes);
// API docs only when explicitly switched on, and never in production.
if (process.env.NODE_ENV !== "production" && process.env.ENABLE_API_DOCS === "true") app.use("/api-docs", swaggerUi.serve, swaggerUi.setup(swaggerDocument));

const handleError: ErrorRequestHandler = (err: unknown, _req, res, _next) => {
  const issue = err as { status?: number; code?: string; message?: string };
  if (issue.code === "P2025") { res.sendStatus(404); return; }
  if (issue.code === "P2002") { res.status(409).json({ message: "A record with this value already exists." }); return; }
  if (issue.code === "P2000" || issue.code === "P2003") { res.status(400).json({ message: "Invalid request data." }); return; }
  if (issue.status && issue.status >= 400 && issue.status < 500) { res.status(issue.status).json({ message: issue.message }); return; }
  if ((err as { type?: string }).type === "entity.too.large") { res.status(413).json({ message: "That upload is too large." }); return; }
  if ((err as { type?: string }).type === "entity.parse.failed") { res.status(400).json({ message: "The request could not be read." }); return; }
  if (isDatabaseDown(err)) {
    console.error("Database unavailable:", issue.message ?? err);
    res.set("Retry-After", "30").status(503).json({ message: "Our service is briefly unavailable. Please try again in a moment." });
    return;
  }
  console.error("API error:", issue.message ?? err);
  res.status(500).json({ message: "An unexpected server error occurred." });
};
app.use(handleError);

const port = Number(process.env.PORT ?? 5158);

/** Connects to the database (retrying while it starts up), then listens; closes cleanly on shutdown. */
async function start() {
  for (let attempt = 1; ; attempt++) {
    try { await db.$connect(); await db.$queryRaw`SELECT 1`; break; }
    catch (err) {
      if (attempt >= 8) { console.error("Database connection failed:", err); process.exit(1); }
      const wait = Math.min(30_000, 1000 * 2 ** attempt);
      console.error(`Database not reachable (attempt ${attempt}), retrying in ${wait / 1000}s…`);
      await new Promise((resolve) => setTimeout(resolve, wait));
    }
  }
  const server = app.listen(port, () => console.log(`Lanka Trip Studio API listening on http://localhost:${port}`));
  server.keepAliveTimeout = 65_000; // longer than common load balancers, avoids dropped connections
  server.headersTimeout = 66_000;
  const stop = (signal: string) => {
    console.log(`${signal} received, closing…`);
    server.close(() => { void db.$disconnect().finally(() => process.exit(0)); });
    setTimeout(() => process.exit(0), 10_000).unref();
  };
  process.on("SIGTERM", () => stop("SIGTERM"));
  process.on("SIGINT", () => stop("SIGINT"));
}
process.on("unhandledRejection", (reason) => console.error("Unhandled rejection:", reason));
void start();

export { app };
