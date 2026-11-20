# Lanka Trip Studio

Sri Lankan tourism planning, multi-path booking, and partner operations platform.

## Architecture Overview
- **Frontend (`apps/web`)**: Next.js (App Router), TypeScript, Tailwind CSS, shadcn/ui
- **Backend (`apps/api`)**: ASP.NET Core 8 Web API (Clean Architecture: `Api`, `Application`, `Domain`, `Infrastructure`)
- **Database**: PostgreSQL with Entity Framework Core (`Npgsql`)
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
- Node.js 20+ & `pnpm`
- .NET 8 SDK
- PostgreSQL 15+

### Local Setup
1. Copy `.env.example` to `.env` and fill in your PostgreSQL and gateway credentials:
   ```powershell
   Copy-Item .env.example .env