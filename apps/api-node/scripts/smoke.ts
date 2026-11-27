import "dotenv/config";
import assert from "node:assert/strict";
import jwt from "jsonwebtoken";
import { generateAgreementPdf } from "../src/services/agreementService";

const base = `http://localhost:${process.env.PORT ?? 5158}`;
async function request(path: string, init?: RequestInit) {
  const response = await fetch(`${base}${path}`, init);
  const body = await response.text();
  let json: unknown = null;
  try { json = JSON.parse(body); } catch { /* Empty 401 and 403 responses are expected. */ }
  return { status: response.status, json, headers: response.headers };
}
function object(value: unknown): Record<string, unknown> {
  assert.equal(typeof value, "object"); assert.ok(value && !Array.isArray(value));
  return value as Record<string, unknown>;
}

async function main() {
const health = await request("/api/health");
assert.equal(health.status, 200);
assert.deepEqual(Object.keys(object(health.json)).sort(), ["message", "status", "version"]);
for (const path of ["/api/listings", "/api/catalog/cities", "/api/catalog/agencies", "/api/catalog/cities/by-activities?activities=Nature"]) {
  const response = await request(path);
  assert.equal(response.status, 200, path);
  assert.ok(Array.isArray(response.json), path);
  console.log(`${path}: ${response.json.length} rows`);
}
const listings = await request("/api/listings");
if (Array.isArray(listings.json) && listings.json.length) {
  const first = object(listings.json[0]);
  for (const field of ["id", "category", "basePriceUsd", "imageUrl", "supplierName", "driverStatus"])
    assert.ok(field in first, field);
  assert.equal(typeof first.basePriceUsd, "number");
  const detail = await request(`/api/catalog/listings/${first.id}`);
  assert.equal(detail.status, 200);
  assert.equal(object(detail.json).id, first.id);
}
const unauthorized = await request("/api/partner/agreement?role=Supplier");
assert.equal(unauthorized.status, 401);
const badLogin = await request("/api/auth/login", { method: "POST", headers: { "Content-Type": "application/json" },
  body: JSON.stringify({ email: "nonexistent@example.invalid", password: "invalid" }) });
assert.equal(badLogin.status, 401);
const secret = process.env.JWT_SECRET;
assert.ok(secret, "JWT_SECRET is required for smoke check");
const token = jwt.sign({ sub: "00000000-0000-0000-0000-000000000001", email: "smoke@example.invalid", role: ["Supplier"] }, secret,
  { algorithm: "HS256", issuer: process.env.JWT_ISSUER, audience: process.env.JWT_AUDIENCE, expiresIn: "5m" });
const agreement = await request("/api/partner/agreement?role=Supplier", { headers: { Authorization: `Bearer ${token}` } });
assert.equal(agreement.status, 200);
assert.equal(agreement.json, null);
const forbidden = await request("/api/admin/suppliers", { headers: { Authorization: `Bearer ${token}` } });
assert.equal(forbidden.status, 403);
const cors = await request("/api/health", { method: "OPTIONS", headers: { Origin: "http://localhost:3000", "Access-Control-Request-Method": "GET" } });
assert.equal(cors.headers.get("access-control-allow-origin"), "http://localhost:3000");
let pdfTimeout: ReturnType<typeof setTimeout> | undefined;
const pdfPromise = generateAgreementPdf({
  Id: "00000000-0000-0000-0000-000000000001", PartnerRole: "Supplier", BusinessName: "Smoke Test",
  ContactEmail: "smoke@example.invalid", SltdaLicenseNumber: "TEST-ONLY", CommissionRate: { toString: () => "0.12" },
  AgreementVersion: "v2026.1", SignatoryName: "Smoke Test", SignatoryTitle: "Owner",
  SignatureDataUrl: "data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAIAAAACCAIAAAD91JpzAAAAC0lEQVR4nGNgQAYAAA4AAamRc7EAAAAASUVORK5CYII=",
  SignedAtUtc: new Date("2026-01-01T00:00:00.000Z"),
});
const timeoutPromise = new Promise<Buffer>((_resolve, reject) => {
  pdfTimeout = setTimeout(() => reject(new Error("PDF generation timed out")), 5000);
});
let pdf: Buffer;
try { pdf = await Promise.race([pdfPromise, timeoutPromise]); }
finally { clearTimeout(pdfTimeout); }
assert.equal(pdf.subarray(0, 4).toString("ascii"), "%PDF");
assert.ok(pdf.length > 1000);
console.log("Read-only API smoke checks passed.");
}
void main().catch((error: unknown) => { console.error(error); process.exitCode = 1; });
