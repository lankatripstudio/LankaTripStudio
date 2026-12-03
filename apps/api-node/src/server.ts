import "dotenv/config";
import express, { type ErrorRequestHandler } from "express";
import cors from "cors";
import path from "node:path";
import { db } from "./db";
import { optionalAuth } from "./middleware/auth";
import { authRoutes } from "./routes/auth.routes";
import { catalogRoutes, listingRoutes } from "./routes/catalog.routes";
import { draftRoutes, basketRoutes, generatedPlanningRoutes } from "./routes/planning.routes";
import { savedDraftRoutes } from "./routes/savedDrafts.routes";
import { modelARoutes } from "./routes/modelA.routes";
import { quoteRoutes, bookingRoutes } from "./routes/checkout.routes";
import { supplierRoutes, plannerRoutes } from "./routes/partner.routes";
import { agreementRoutes } from "./routes/agreement.routes";
import { adminRoutes, financeRoutes } from "./routes/adminFinance.routes";
import { adminCatalogRoutes } from "./routes/adminCatalog.routes";
import { agencyRoutes, modelBRoutes } from "./routes/agency.routes";
import { consultationRoutes } from "./routes/consultations.routes";
import { inquiryRoutes } from "./routes/inquiries.routes";
import swaggerUi from "swagger-ui-express";
import swaggerDocument from "./swagger-output.json";

const app = express();
const configuredOrigins = [process.env.CORS_ORIGIN, process.env.FRONTEND_URL, process.env.WEB_ORIGIN]
  .filter((value): value is string => Boolean(value))
  .flatMap((value) => value.split(","))
  .map((value) => value.trim().replace(/\/$/, ""))
  .filter(Boolean);
const allowedOrigins = configuredOrigins.length ? configuredOrigins : ["http://localhost:3000"];
function isAllowedOrigin(origin: string): boolean {
  try {
    if (new URL(origin).origin !== origin) return false;
  } catch { return false; }
  return allowedOrigins.some((pattern) => {
    if (pattern === origin) return true;
    if (!pattern.startsWith("https://") || !pattern.includes("*")) return false;
    const escaped = pattern.replace(/[.*+?^${}()|[\]\\]/g, "\\$&").replace(/\\\*/g, "[a-z0-9-]+");
    return new RegExp(`^${escaped}$`, "i").test(origin);
  });
}
app.use(cors({ origin: (origin, callback) => callback(null, !origin || isAllowedOrigin(origin)) }));
app.use(express.json({ limit: "7mb" }));
app.use(optionalAuth);
app.use("/uploads", express.static(path.resolve(process.cwd(), "public/uploads")));
app.use("/uploads", express.static(path.resolve(process.cwd(), "../api/TripLanka.Api/wwwroot/uploads")));

app.get("/api/health", (_req, res) => res.json({ status: "success", message: "Lanka Trip Studio API is running", version: "1.0" }));
app.get("/WeatherForecast", (_req, res) => {
  const summaries = ["Freezing", "Bracing", "Chilly", "Cool", "Mild", "Warm", "Balmy", "Hot", "Sweltering", "Scorching"];
  res.json(Array.from({ length: 5 }, (_, index) => {
    const day = new Date(Date.now() + (index + 1) * 86_400_000);
    return { date: day.toISOString().slice(0, 10), temperatureC: Math.floor(Math.random() * 75) - 20,
      summary: summaries[Math.floor(Math.random() * summaries.length)] };
  }));
});
app.use("/api/auth", authRoutes);
app.use("/api/catalog", catalogRoutes);
app.use("/api/listings", listingRoutes);
app.use("/api/trip-drafts", draftRoutes);
app.use("/api/drafts", savedDraftRoutes);
app.use("/api/basket", basketRoutes);
app.use("/api/planning", generatedPlanningRoutes);
app.use("/api/planning/model-a", modelARoutes);
app.use("/api/planning/model-b", modelBRoutes);
app.use("/api/quotes", quoteRoutes);
app.use("/api/bookings", bookingRoutes);
app.use("/api/partner/supplier", supplierRoutes);
app.use("/api/partner/planner", plannerRoutes);
app.use("/api/partner/agency", agencyRoutes);
app.use("/api/partner/agreement", agreementRoutes);
app.use("/api/admin", adminRoutes);
app.use("/api/admin", adminCatalogRoutes);
app.use("/api/finance", financeRoutes);
app.use("/api/consultations", consultationRoutes);
app.use("/api/inquiries", inquiryRoutes);
app.use("/api-docs", swaggerUi.serve, swaggerUi.setup(swaggerDocument));

const handleError: ErrorRequestHandler = (err: unknown, _req, res, _next) => {
  const issue = err as { status?: number; code?: string; message?: string };
  if (issue.code === "P2025") { res.sendStatus(404); return; }
  if (issue.code === "P2002") { res.status(409).json({ message: "A record with this value already exists." }); return; }
  if (issue.code === "P2000" || issue.code === "P2003") { res.status(400).json({ message: "Invalid request data." }); return; }
  if (issue.status && issue.status >= 400 && issue.status < 500) { res.status(issue.status).json({ message: issue.message }); return; }
  console.error("API error:", issue.message ?? err);
  res.status(500).json({ message: "An unexpected server error occurred." });
};
app.use(handleError);

const port = Number(process.env.PORT || 5262);
void db.$connect()
  .then(() => app.listen(port, "0.0.0.0", () => console.log(`Lanka Trip Studio API listening on port ${port}`)))
  .catch((err: unknown) => { console.error("Database connection failed:", err); process.exitCode = 1; });

export { app };
