# Lanka Trip Studio Node API

An Express 5 and TypeScript implementation of the existing ASP.NET API. It runs beside `apps/api` and uses the existing `trip_lanka_db` PostgreSQL database. The Prisma schema includes `consultation_bookings` and `booking_inquiries` tables.

## Setup

1. Run `npm install` in this directory.
2. Copy `.env.example` to `.env` and set `DATABASE_URL`, `JWT_SECRET`, `JWT_ISSUER`, and `JWT_AUDIENCE` to the values used by the existing API. Set the SMTP values to enable outbound mail, `SMTP_AGENCY_DESK_EMAIL` for general package inquiries, and `WEB_ORIGIN` to the web app origin. Keep `.env` private.
3. Run `npm run prisma:generate` to generate the Prisma client from `prisma/schema.prisma`.
4. Run `npm run dev` for development, or `npm run build` followed by `npm start` for the production build. The default port is `5158`.

`npm run prisma:pull` refreshes the Prisma schema from the current database. Review the diff before keeping an introspection update. It does not change tables or data.

Run `npx prisma db push` when applying schema changes to a new database. For consultation booking, the web app uses `NEXT_PUBLIC_CONSULTATIONS_API_URL`, then `NEXT_PUBLIC_API_URL`, then `http://localhost:5158` as the API origin. Point one of these at the Node API.

To create a SQL backup of the existing database on Windows, run `npm run db:dump`. This uses the `DATABASE_URL` in `.env` and the PostgreSQL 18 `pg_dump.exe` installation. Set `PG_DUMP_PATH` if the executable is elsewhere. The backup is saved as `prisma/triplanka_full_dump.sql`, is ignored by Git, and an existing backup is never overwritten.

Run `npm run db:schema` to refresh the tracked structure-only `prisma/database/schema.sql` snapshot. Run `npm run swagger` to refresh the API document served at `/api-docs`.

## API routes

| Module | Routes |
| --- | --- |
| `auth.routes.ts` | `/api/auth/register`, `/login`, `/me`; admin role assignment |
| `catalog.routes.ts` | `/api/catalog/cities`, `/cities/by-activities`, `/agencies`, `/agencies/:supplierId/packages`, `/upload-image`; `/api/listings` |
| `planning.routes.ts` | `/api/trip-drafts` and item routes; `/api/basket/:id` |
| `modelA.routes.ts` | `/api/planning/model-a/optimize-route`, `/:tripId/route`, `/:tripId/submit-inquiry` |
| `checkout.routes.ts` | `/api/quotes/generate/:tripDraftId`, `/by-draft/:tripDraftId`; `/api/bookings/checkout`, `/checkout-item`, `/my`, `/:reference`, item cancellation |
| `partner.routes.ts` | `/api/partner/supplier` profile, listings and availability; `/api/partner/planner` trip and item work |
| `agreement.routes.ts` | `/api/partner/agreement`, `/sign`, `/:id/pdf` |
| `adminFinance.routes.ts` | `/api/admin` supplier verification, audit and booking overrides; `/api/finance` overview, settlement and refunds |
| `agency.routes.ts` | Agency brief/proposal/confirmation and Model B recommendations |
| `consultations.routes.ts` | `GET /api/consultations/slots` and `POST /api/consultations/book` |
| `inquiries.routes.ts` | Public `POST /api/inquiries`; Admin or verified agency `GET /api/inquiries` |

Booking inquiries save even when SMTP is unavailable; the response reports whether each notification email was sent. A curated agency inquiry is visible in the agency portal only after a verified supplier owned by that account has the same contact email. Admin can review all inquiries.

The server also exposes `/api/health`, `/WeatherForecast`, and `/uploads`. Existing upload files can be served from the ASP.NET app's `wwwroot/uploads` directory.

## Checks

Run `npm run typecheck`, `npm run build`, then start the server and run `npm run smoke` in another terminal. The smoke script reads catalog data and checks health, authentication rejection, role enforcement, agreement lookup, and CORS. It does not create bookings or charge payments.

The existing ASP.NET API remains available for comparison. The web app's API URL has not been switched; do that only after checking the workflows you use in a staging copy of the database, including registration, agreement signing and email, supplier updates, quote generation, checkout and refunds. The checkout implementation records payment ledger entries in the same way as the current API; it does not call a live payment gateway.
