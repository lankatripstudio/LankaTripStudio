# Lanka Trip Studio

Sri Lankan tourism planning, multi-path booking, and partner operations platform.

## Architecture Overview
- **Frontend (`apps/web`)**: Next.js (App Router), TypeScript, Tailwind CSS, shadcn/ui
- **Web API (`apps/api-node`)**: Express and TypeScript with Prisma. This is the supported backend for the web app’s full public catalog contract.
- **Legacy API (`apps/api`)**: ASP.NET Core 8 with EF Core. Its development HTTP profile uses port 5262 and exposes a different catalog contract.
- **Database**: PostgreSQL, shared by the two API implementations.
- **Brand Palette**: Night (`#0c0f12`), Island Mist (`#d8e3e2`), Mint (`#b6fce1`), Volt (`#f6ff52`), Island Ink (`#123A4A`)

## Core Platform Workspaces
1. **Traveller Experience**: Destination discovery, 3-step Trip Planner wizard, shared drag-and-drop Trip Basket, 3 booking routes (`Self-Service`, `In-House Planner`, `Verified Agency`), Checkout, and `My Trips` PDF vouchers.
2. **Planner & Agency Workspace**: Enquiry inbox, 15-minute consultation calendar (UTC+5:30), versioned itinerary builder, manual supplier checks (4h SLA), and expiring quotes.
3. **Supplier Portal**: SLTDA verification onboarding, listing editor, interactive availability calendar, booking queue, and payout statements.
4. **Admin & Finance Console**: Supplier approvals, booking & SLA escalations, refunds/disputes, gateway batch reconciliation, dual-approval payouts, commission rules, and immutable audit logs.

## Git Branching Strategy
- `main` — Production-ready releases
- `develop` — Shared integration branch
- `feat/core-foundation` — Database schema, EF Core, RBAC, and UI design tokens
- `feat/traveller-planning` — Discovery, 3-step trip builder, map view, and shared trip basket
- `feat/checkout-and-bookings` — Checkout, PayHere/USD gateway, vouchers, and notifications
- `feat/partner-workspaces` — Supplier portal, Planner workspace, and Agency portal
- `feat/admin-and-finance` — Admin operations, reconciliation, payouts, and audit logs

## Getting Started

### Prerequisites
- Node.js 22.12+ and npm
- .NET 8 SDK if running the legacy API
- PostgreSQL 15+

### Local Setup
1. In `apps/api-node`, copy `.env.example` to `.env`, configure the existing database connection and JWT settings, and set `PORT=5000` for local development. Run `npm ci`, `npm run prisma:generate` and `npm run dev`. See the [API setup guide](apps/api-node/README.md).
2. In `apps/web`, set `NEXT_PUBLIC_API_URL=http://localhost:5000` in `.env.local`, then run `npm ci` and `npm run dev`. Set the URL to the API origin without the `/api` suffix.
3. Confirm `GET /api/health` and `GET /api/catalog/cities`, `/listings`, `/activities` and `/domains` on the API origin. Open Explore and select Hotels & Stays to compare the displayed count with the API’s `Stay` listings.

## Production readiness

- Set `NEXT_PUBLIC_API_URL` to the deployed HTTPS API origin **before building** the frontend. The deployed homepage uses `https://lankatripstudio.onrender.com` for the public catalog as observed on 10 December 2026. Set the API’s `WEB_ORIGIN` to the public frontend origin. `NEXT_PUBLIC_SITE_URL` defaults to `https://lankatripstudio.com` for canonical URLs.
- Confirm the support inbox works and test the inquiry delivery path with an authorized test recipient. Set `SITE_SUPPORT_EMAIL` to the monitored address and `SITE_OPERATOR_NAME` to the confirmed operator’s legal name. Configure the API’s SMTP settings separately.
- Before setting `SITE_POLICY_EFFECTIVE_DATE` in ISO date format, have local counsel review the policy text and complete the actual retention, processors and processing locations, contracting terms, complaints and dispute provisions. The policy guidance routes are available for review and stay out of search indexes and the sitemap until both the operator and effective date are configured. Rebuild after setting these values.
- `PUBLIC_AGENCY_SUPPLIER_IDS` is a comma-separated list of supplier UUIDs with documented profile and package publication approval. Leave it empty until the operator verifies the supplier’s identity, contact, authorization, evidence currency and published packages. The API also requires internal supplier approval and still filters packages by activity and visibility. Remove a supplier ID if authorization expires or is withdrawn. The directory makes no claim of regulator certification.
- Use logged-out desktop and mobile browsers on two networks to retest the public pages and catalog endpoints. Record the final URL, time zone, response and rendered result. Confirm raw public HTML, HTTPS, redirects, `/robots.txt`, and `/sitemap.xml`. Keep credentials and traveller details out of the evidence.
- Verify Search Console ownership and submit the sitemap. Add GA4 only after privacy and consent review. Keep traveller data out of analytics. Publish affiliate material only after written approval and approved disclosures. Request reconsideration through CJ after the documented P0 checks pass.
