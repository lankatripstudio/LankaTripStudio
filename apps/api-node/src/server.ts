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
import { travelRoutes } from "./routes/travel.routes";
import { goRoutes } from "./routes/go.routes";
import { rateLimit } from "./lib/rateLimit";
import { adminTravelRoutes } from "./routes/adminTravel.routes";
import swaggerUi from "swagger-ui-express";
import swaggerDocument from "./swagger-output.json";

const app = express();
app.disable("x-powered-by");
// Behind one proxy (e.g. the hosting platform) so req.ip is the visitor, used only for rate limits.
app.set("trust proxy", Number(process.env.TRUST_PROXY ?? 1));
app.use((_req, res, next) => {
  res.set("X-Content-Type-Options", "nosniff");
  res.set("Referrer-Policy", "strict-origin-when-cross-origin");
  res.set("X-Frame-Options", "DENY");
  next();
});
app.use(cors({ origin: process.env.WEB_ORIGIN ?? "http://localhost:3000" }));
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
app.use("/api/auth/login", rateLimit(20, 15 * 60_000, "Too many sign-in attempts. Please wait 15 minutes and try again."));
app.use("/api/auth", authRoutes);
app.use("/api/catalog", catalogRoutes);
app.use("/api/travel", travelRoutes);
app.use("/api/go", goRoutes);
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
app.use("/api/admin", adminTravelRoutes);
app.use("/api/finance", financeRoutes);
app.use("/api/consultations", consultationRoutes);
app.use("/api/inquiries", inquiryRoutes);
if (process.env.NODE_ENV !== "production") app.use("/api-docs", swaggerUi.serve, swaggerUi.setup(swaggerDocument));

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

const port = Number(process.env.PORT ?? 5158);
void db.$connect()
  .then(() => app.listen(port, () => console.log(`Lanka Trip Studio API listening on http://localhost:${port}`)))
  .catch((err: unknown) => { console.error("Database connection failed:", err); process.exitCode = 1; });

export { app };
