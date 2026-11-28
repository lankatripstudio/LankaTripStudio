--
-- PostgreSQL database dump
--

\restrict MeByQ1FLRviAEYEw52kzAei9w13mOJ4wx7caeItcnuGwHBaczvot7wg0WyeqhaZ

-- Dumped from database version 18.4
-- Dumped by pg_dump version 18.4

SET statement_timeout = 0;
SET lock_timeout = 0;
SET idle_in_transaction_session_timeout = 0;
SET transaction_timeout = 0;
SET client_encoding = 'UTF8';
SET standard_conforming_strings = on;
SELECT pg_catalog.set_config('search_path', '', false);
SET check_function_bodies = false;
SET xmloption = content;
SET client_min_messages = warning;
SET row_security = off;

ALTER TABLE IF EXISTS ONLY public."Vouchers" DROP CONSTRAINT IF EXISTS "FK_Vouchers_Bookings_BookingId";
ALTER TABLE IF EXISTS ONLY public."TripDestinations" DROP CONSTRAINT IF EXISTS "FK_TripDestinations_TripDrafts_TripDraftId";
ALTER TABLE IF EXISTS ONLY public."TripDestinations" DROP CONSTRAINT IF EXISTS "FK_TripDestinations_Cities_CityId";
ALTER TABLE IF EXISTS ONLY public."Quotes" DROP CONSTRAINT IF EXISTS "FK_Quotes_TripDrafts_TripDraftId";
ALTER TABLE IF EXISTS ONLY public."PaymentLedgers" DROP CONSTRAINT IF EXISTS "FK_PaymentLedgers_Bookings_BookingId";
ALTER TABLE IF EXISTS ONLY public."Listings" DROP CONSTRAINT IF EXISTS "FK_Listings_Suppliers_SupplierId";
ALTER TABLE IF EXISTS ONLY public."ItineraryItems" DROP CONSTRAINT IF EXISTS "FK_ItineraryItems_TripDrafts_TripDraftId";
ALTER TABLE IF EXISTS ONLY public."ItineraryItems" DROP CONSTRAINT IF EXISTS "FK_ItineraryItems_Listings_ListingId";
ALTER TABLE IF EXISTS ONLY public."CityActivities" DROP CONSTRAINT IF EXISTS "FK_CityActivities_Cities_CityId";
ALTER TABLE IF EXISTS ONLY public."Bookings" DROP CONSTRAINT IF EXISTS "FK_Bookings_TripDrafts_TripDraftId";
ALTER TABLE IF EXISTS ONLY public."AspNetUserTokens" DROP CONSTRAINT IF EXISTS "FK_AspNetUserTokens_AspNetUsers_UserId";
ALTER TABLE IF EXISTS ONLY public."AspNetUserRoles" DROP CONSTRAINT IF EXISTS "FK_AspNetUserRoles_AspNetUsers_UserId";
ALTER TABLE IF EXISTS ONLY public."AspNetUserRoles" DROP CONSTRAINT IF EXISTS "FK_AspNetUserRoles_AspNetRoles_RoleId";
ALTER TABLE IF EXISTS ONLY public."AspNetUserLogins" DROP CONSTRAINT IF EXISTS "FK_AspNetUserLogins_AspNetUsers_UserId";
ALTER TABLE IF EXISTS ONLY public."AspNetUserClaims" DROP CONSTRAINT IF EXISTS "FK_AspNetUserClaims_AspNetUsers_UserId";
ALTER TABLE IF EXISTS ONLY public."AspNetRoleClaims" DROP CONSTRAINT IF EXISTS "FK_AspNetRoleClaims_AspNetRoles_RoleId";
ALTER TABLE IF EXISTS ONLY public."AgencyPackages" DROP CONSTRAINT IF EXISTS "FK_AgencyPackages_Suppliers_SupplierId";
DROP INDEX IF EXISTS public."trip_drafts_email_updatedAt_idx";
DROP INDEX IF EXISTS public."generated_itineraries_userId_createdAt_idx";
DROP INDEX IF EXISTS public."finance_payout_batches_ledgerFingerprint_key";
DROP INDEX IF EXISTS public."finance_disputes_status_createdAt_idx";
DROP INDEX IF EXISTS public."consultation_bookings_consultationDate_status_idx";
DROP INDEX IF EXISTS public.consultation_bookings_active_slot_unique;
DROP INDEX IF EXISTS public."booking_inquiries_tripId_idx";
DROP INDEX IF EXISTS public."booking_inquiries_agencyId_createdAt_idx";
DROP INDEX IF EXISTS public."UserNameIndex";
DROP INDEX IF EXISTS public."RoleNameIndex";
DROP INDEX IF EXISTS public."IX_Vouchers_VoucherCode";
DROP INDEX IF EXISTS public."IX_Vouchers_BookingId";
DROP INDEX IF EXISTS public."IX_TripDrafts_ReferenceCode";
DROP INDEX IF EXISTS public."IX_TripDestinations_TripDraftId_CityId";
DROP INDEX IF EXISTS public."IX_TripDestinations_CityId";
DROP INDEX IF EXISTS public."IX_Suppliers_SupplierCode";
DROP INDEX IF EXISTS public."IX_Quotes_TripDraftId";
DROP INDEX IF EXISTS public."IX_PaymentLedgers_GatewayProvider_GatewayTransactionRef";
DROP INDEX IF EXISTS public."IX_PaymentLedgers_BookingId";
DROP INDEX IF EXISTS public."IX_Listings_SupplierId";
DROP INDEX IF EXISTS public."IX_ItineraryItems_TripDraftId";
DROP INDEX IF EXISTS public."IX_ItineraryItems_ListingId";
DROP INDEX IF EXISTS public."IX_CityActivities_CityId_Name";
DROP INDEX IF EXISTS public."IX_Cities_Name";
DROP INDEX IF EXISTS public."IX_Bookings_TripDraftId";
DROP INDEX IF EXISTS public."IX_Bookings_BookingReference";
DROP INDEX IF EXISTS public."IX_AspNetUserRoles_RoleId";
DROP INDEX IF EXISTS public."IX_AspNetUserLogins_UserId";
DROP INDEX IF EXISTS public."IX_AspNetUserClaims_UserId";
DROP INDEX IF EXISTS public."IX_AspNetRoleClaims_RoleId";
DROP INDEX IF EXISTS public."IX_AgencyPackages_SupplierId";
DROP INDEX IF EXISTS public."EmailIndex";
ALTER TABLE IF EXISTS ONLY public.trip_drafts DROP CONSTRAINT IF EXISTS trip_drafts_pkey;
ALTER TABLE IF EXISTS ONLY public.generated_itineraries DROP CONSTRAINT IF EXISTS generated_itineraries_pkey;
ALTER TABLE IF EXISTS ONLY public.finance_payout_batches DROP CONSTRAINT IF EXISTS finance_payout_batches_pkey;
ALTER TABLE IF EXISTS ONLY public.finance_disputes DROP CONSTRAINT IF EXISTS finance_disputes_pkey;
ALTER TABLE IF EXISTS ONLY public.domain_visibility DROP CONSTRAINT IF EXISTS domain_visibility_pkey;
ALTER TABLE IF EXISTS ONLY public.consultation_bookings DROP CONSTRAINT IF EXISTS consultation_bookings_pkey;
ALTER TABLE IF EXISTS ONLY public.booking_inquiries DROP CONSTRAINT IF EXISTS booking_inquiries_pkey;
ALTER TABLE IF EXISTS ONLY public."__EFMigrationsHistory" DROP CONSTRAINT IF EXISTS "PK___EFMigrationsHistory";
ALTER TABLE IF EXISTS ONLY public."Vouchers" DROP CONSTRAINT IF EXISTS "PK_Vouchers";
ALTER TABLE IF EXISTS ONLY public."TripDrafts" DROP CONSTRAINT IF EXISTS "PK_TripDrafts";
ALTER TABLE IF EXISTS ONLY public."TripDestinations" DROP CONSTRAINT IF EXISTS "PK_TripDestinations";
ALTER TABLE IF EXISTS ONLY public."Suppliers" DROP CONSTRAINT IF EXISTS "PK_Suppliers";
ALTER TABLE IF EXISTS ONLY public."Quotes" DROP CONSTRAINT IF EXISTS "PK_Quotes";
ALTER TABLE IF EXISTS ONLY public."PaymentLedgers" DROP CONSTRAINT IF EXISTS "PK_PaymentLedgers";
ALTER TABLE IF EXISTS ONLY public."PartnerAgreements" DROP CONSTRAINT IF EXISTS "PK_PartnerAgreements";
ALTER TABLE IF EXISTS ONLY public."Listings" DROP CONSTRAINT IF EXISTS "PK_Listings";
ALTER TABLE IF EXISTS ONLY public."ItineraryItems" DROP CONSTRAINT IF EXISTS "PK_ItineraryItems";
ALTER TABLE IF EXISTS ONLY public."CityActivities" DROP CONSTRAINT IF EXISTS "PK_CityActivities";
ALTER TABLE IF EXISTS ONLY public."Cities" DROP CONSTRAINT IF EXISTS "PK_Cities";
ALTER TABLE IF EXISTS ONLY public."Bookings" DROP CONSTRAINT IF EXISTS "PK_Bookings";
ALTER TABLE IF EXISTS ONLY public."AuditLogs" DROP CONSTRAINT IF EXISTS "PK_AuditLogs";
ALTER TABLE IF EXISTS ONLY public."AspNetUsers" DROP CONSTRAINT IF EXISTS "PK_AspNetUsers";
ALTER TABLE IF EXISTS ONLY public."AspNetUserTokens" DROP CONSTRAINT IF EXISTS "PK_AspNetUserTokens";
ALTER TABLE IF EXISTS ONLY public."AspNetUserRoles" DROP CONSTRAINT IF EXISTS "PK_AspNetUserRoles";
ALTER TABLE IF EXISTS ONLY public."AspNetUserLogins" DROP CONSTRAINT IF EXISTS "PK_AspNetUserLogins";
ALTER TABLE IF EXISTS ONLY public."AspNetUserClaims" DROP CONSTRAINT IF EXISTS "PK_AspNetUserClaims";
ALTER TABLE IF EXISTS ONLY public."AspNetRoles" DROP CONSTRAINT IF EXISTS "PK_AspNetRoles";
ALTER TABLE IF EXISTS ONLY public."AspNetRoleClaims" DROP CONSTRAINT IF EXISTS "PK_AspNetRoleClaims";
ALTER TABLE IF EXISTS ONLY public."AgencyPackages" DROP CONSTRAINT IF EXISTS "PK_AgencyPackages";
DROP TABLE IF EXISTS public.trip_drafts;
DROP TABLE IF EXISTS public.generated_itineraries;
DROP TABLE IF EXISTS public.finance_payout_batches;
DROP TABLE IF EXISTS public.finance_disputes;
DROP TABLE IF EXISTS public.domain_visibility;
DROP TABLE IF EXISTS public.consultation_bookings;
DROP TABLE IF EXISTS public.booking_inquiries;
DROP TABLE IF EXISTS public."__EFMigrationsHistory";
DROP TABLE IF EXISTS public."Vouchers";
DROP TABLE IF EXISTS public."TripDrafts";
DROP TABLE IF EXISTS public."TripDestinations";
DROP TABLE IF EXISTS public."Suppliers";
DROP TABLE IF EXISTS public."Quotes";
DROP TABLE IF EXISTS public."PaymentLedgers";
DROP TABLE IF EXISTS public."PartnerAgreements";
DROP TABLE IF EXISTS public."Listings";
DROP TABLE IF EXISTS public."ItineraryItems";
DROP TABLE IF EXISTS public."CityActivities";
DROP TABLE IF EXISTS public."Cities";
DROP TABLE IF EXISTS public."Bookings";
DROP TABLE IF EXISTS public."AuditLogs";
DROP TABLE IF EXISTS public."AspNetUsers";
DROP TABLE IF EXISTS public."AspNetUserTokens";
DROP TABLE IF EXISTS public."AspNetUserRoles";
DROP TABLE IF EXISTS public."AspNetUserLogins";
DROP TABLE IF EXISTS public."AspNetUserClaims";
DROP TABLE IF EXISTS public."AspNetRoles";
DROP TABLE IF EXISTS public."AspNetRoleClaims";
DROP TABLE IF EXISTS public."AgencyPackages";
DROP TYPE IF EXISTS public."TravelExperience";
--
-- Name: TravelExperience; Type: TYPE; Schema: public; Owner: -
--

CREATE TYPE public."TravelExperience" AS ENUM (
    'Budget',
    'Medium',
    'Luxury'
);


SET default_tablespace = '';

SET default_table_access_method = heap;

--
-- Name: AgencyPackages; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public."AgencyPackages" (
    "Id" uuid NOT NULL,
    "SupplierId" uuid NOT NULL,
    "Title" text NOT NULL,
    "DurationNights" integer NOT NULL,
    "DestinationsCsv" text NOT NULL,
    "HighlightsJson" text NOT NULL,
    "PriceFromUsd" numeric(18,2) NOT NULL,
    "IsActive" boolean NOT NULL,
    "CreatedAtUtc" timestamp with time zone NOT NULL,
    "UpdatedAtUtc" timestamp with time zone NOT NULL,
    "IsVisible" boolean DEFAULT true NOT NULL,
    "DomainKey" text
);


--
-- Name: AspNetRoleClaims; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public."AspNetRoleClaims" (
    "Id" integer NOT NULL,
    "RoleId" uuid NOT NULL,
    "ClaimType" text,
    "ClaimValue" text
);


--
-- Name: AspNetRoleClaims_Id_seq; Type: SEQUENCE; Schema: public; Owner: -
--

ALTER TABLE public."AspNetRoleClaims" ALTER COLUMN "Id" ADD GENERATED BY DEFAULT AS IDENTITY (
    SEQUENCE NAME public."AspNetRoleClaims_Id_seq"
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1
);


--
-- Name: AspNetRoles; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public."AspNetRoles" (
    "Id" uuid NOT NULL,
    "Name" character varying(256),
    "NormalizedName" character varying(256),
    "ConcurrencyStamp" text
);


--
-- Name: AspNetUserClaims; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public."AspNetUserClaims" (
    "Id" integer NOT NULL,
    "UserId" uuid NOT NULL,
    "ClaimType" text,
    "ClaimValue" text
);


--
-- Name: AspNetUserClaims_Id_seq; Type: SEQUENCE; Schema: public; Owner: -
--

ALTER TABLE public."AspNetUserClaims" ALTER COLUMN "Id" ADD GENERATED BY DEFAULT AS IDENTITY (
    SEQUENCE NAME public."AspNetUserClaims_Id_seq"
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1
);


--
-- Name: AspNetUserLogins; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public."AspNetUserLogins" (
    "LoginProvider" text NOT NULL,
    "ProviderKey" text NOT NULL,
    "ProviderDisplayName" text,
    "UserId" uuid NOT NULL
);


--
-- Name: AspNetUserRoles; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public."AspNetUserRoles" (
    "UserId" uuid NOT NULL,
    "RoleId" uuid NOT NULL
);


--
-- Name: AspNetUserTokens; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public."AspNetUserTokens" (
    "UserId" uuid NOT NULL,
    "LoginProvider" text NOT NULL,
    "Name" text NOT NULL,
    "Value" text
);


--
-- Name: AspNetUsers; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public."AspNetUsers" (
    "Id" uuid NOT NULL,
    "UserName" character varying(256),
    "NormalizedUserName" character varying(256),
    "Email" character varying(256),
    "NormalizedEmail" character varying(256),
    "EmailConfirmed" boolean NOT NULL,
    "PasswordHash" text,
    "SecurityStamp" text,
    "ConcurrencyStamp" text,
    "PhoneNumber" text,
    "PhoneNumberConfirmed" boolean NOT NULL,
    "TwoFactorEnabled" boolean NOT NULL,
    "LockoutEnd" timestamp with time zone,
    "LockoutEnabled" boolean NOT NULL,
    "AccessFailedCount" integer NOT NULL
);


--
-- Name: AuditLogs; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public."AuditLogs" (
    "Id" uuid NOT NULL,
    "TimestampUtc" timestamp with time zone NOT NULL,
    "ActorUserId" text NOT NULL,
    "ActorRole" text NOT NULL,
    "Action" text NOT NULL,
    "EntityName" text NOT NULL,
    "EntityId" text NOT NULL,
    "BeforeJson" text,
    "AfterJson" text,
    "Source" text NOT NULL
);


--
-- Name: Bookings; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public."Bookings" (
    "Id" uuid NOT NULL,
    "BookingReference" text NOT NULL,
    "TripDraftId" uuid NOT NULL,
    "QuoteId" uuid,
    "OperationalStatus" integer NOT NULL,
    "PaymentStatus" integer NOT NULL,
    "TotalAmountUsd" numeric(18,2) NOT NULL,
    "PaidAmountUsd" numeric(18,2) NOT NULL,
    "Currency" text NOT NULL,
    "CreatedAtUtc" timestamp with time zone NOT NULL,
    "UpdatedAtUtc" timestamp with time zone NOT NULL
);


--
-- Name: Cities; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public."Cities" (
    "Id" uuid NOT NULL,
    "Name" text NOT NULL,
    "Province" text NOT NULL,
    "Latitude" double precision NOT NULL,
    "Longitude" double precision NOT NULL,
    "Description" text NOT NULL,
    "ImageUrl" text NOT NULL,
    "CreatedAtUtc" timestamp with time zone NOT NULL,
    "UpdatedAtUtc" timestamp with time zone NOT NULL,
    "IsVisible" boolean DEFAULT true NOT NULL,
    "DomainKey" text
);


--
-- Name: CityActivities; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public."CityActivities" (
    "Id" uuid NOT NULL,
    "CityId" uuid NOT NULL,
    "Name" text NOT NULL,
    "Category" text NOT NULL,
    "DurationHours" double precision NOT NULL,
    "EstimatedPriceUsd" numeric(18,2) NOT NULL,
    "Description" text NOT NULL,
    "CreatedAtUtc" timestamp with time zone NOT NULL,
    "UpdatedAtUtc" timestamp with time zone NOT NULL,
    "ImageUrl" text DEFAULT ''::text NOT NULL,
    "IsVisible" boolean DEFAULT true NOT NULL,
    "DomainKey" text
);


--
-- Name: ItineraryItems; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public."ItineraryItems" (
    "Id" uuid NOT NULL,
    "TripDraftId" uuid NOT NULL,
    "ListingId" uuid,
    "DayNumber" integer NOT NULL,
    "SortOrder" integer NOT NULL,
    "ServiceDate" date NOT NULL,
    "CustomTitle" text NOT NULL,
    "Category" integer NOT NULL,
    "Quantity" integer NOT NULL,
    "EstimatedPriceUsd" numeric(18,2) NOT NULL,
    "ConfirmedPriceUsd" numeric(18,2),
    "SupplierStatus" integer NOT NULL,
    "SupplierReplyDeadlineUtc" timestamp with time zone,
    "PolicySnapshot" text NOT NULL,
    "CreatedAtUtc" timestamp with time zone NOT NULL,
    "UpdatedAtUtc" timestamp with time zone NOT NULL
);


--
-- Name: Listings; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public."Listings" (
    "Id" uuid NOT NULL,
    "SupplierId" uuid NOT NULL,
    "Title" text NOT NULL,
    "Category" integer NOT NULL,
    "Destination" text NOT NULL,
    "StarRating" integer,
    "BasePriceUsd" numeric(18,2) NOT NULL,
    "PricingUnit" text NOT NULL,
    "RequiresManualCheck" boolean NOT NULL,
    "AllowsDeposit" boolean NOT NULL,
    "CancellationPolicyText" text NOT NULL,
    "FreeCancellationDaysBefore" integer,
    "IsPublished" boolean NOT NULL,
    "CreatedAtUtc" timestamp with time zone NOT NULL,
    "UpdatedAtUtc" timestamp with time zone NOT NULL,
    "Description" character varying(2000) DEFAULT ''::character varying NOT NULL,
    "ImageUrl" text DEFAULT ''::text NOT NULL,
    "DriverName" text DEFAULT ''::text NOT NULL,
    "DriverStatus" text DEFAULT ''::text NOT NULL,
    "VehicleCapacity" integer,
    "VehicleType" text DEFAULT ''::text NOT NULL,
    "IsVisible" boolean DEFAULT true NOT NULL,
    "DomainKey" text
);


--
-- Name: PartnerAgreements; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public."PartnerAgreements" (
    "Id" uuid NOT NULL,
    "UserId" uuid NOT NULL,
    "PartnerRole" text NOT NULL,
    "BusinessName" text NOT NULL,
    "ContactEmail" text NOT NULL,
    "SltdaLicenseNumber" text NOT NULL,
    "CommissionRate" numeric(18,2) NOT NULL,
    "AgreementVersion" text NOT NULL,
    "SignatoryName" text NOT NULL,
    "SignatoryTitle" text NOT NULL,
    "SignatureDataUrl" text NOT NULL,
    "SignedAtUtc" timestamp with time zone NOT NULL,
    "EmailSent" boolean NOT NULL,
    "Status" text DEFAULT 'PENDING'::text NOT NULL,
    "AgreementPdfData" bytea,
    "AgreementPdfUrl" text
);


--
-- Name: PaymentLedgers; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public."PaymentLedgers" (
    "Id" uuid NOT NULL,
    "BookingId" uuid NOT NULL,
    "GatewayProvider" text NOT NULL,
    "GatewayTransactionRef" text NOT NULL,
    "EntryType" text NOT NULL,
    "Amount" numeric(18,2) NOT NULL,
    "Currency" text NOT NULL,
    "GatewayFee" numeric(18,2) NOT NULL,
    "IsSettled" boolean NOT NULL,
    "MaskedCardLast4" text,
    "CreatedAtUtc" timestamp with time zone NOT NULL,
    "UpdatedAtUtc" timestamp with time zone NOT NULL,
    "ItineraryItemId" uuid
);


--
-- Name: Quotes; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public."Quotes" (
    "Id" uuid NOT NULL,
    "TripDraftId" uuid NOT NULL,
    "Version" integer NOT NULL,
    "ItemsSubtotalUsd" numeric(18,2) NOT NULL,
    "TaxesUsd" numeric(18,2) NOT NULL,
    "ServiceFeeUsd" numeric(18,2) NOT NULL,
    "PlatformCommissionDisclosedUsd" numeric(18,2) NOT NULL,
    "TotalUsd" numeric(18,2) NOT NULL,
    "EligibleDepositUsd" numeric(18,2),
    "ExpiresAtUtc" timestamp with time zone NOT NULL,
    "IsAccepted" boolean NOT NULL,
    "CreatedAtUtc" timestamp with time zone NOT NULL,
    "UpdatedAtUtc" timestamp with time zone NOT NULL
);


--
-- Name: Suppliers; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public."Suppliers" (
    "Id" uuid NOT NULL,
    "SupplierCode" text NOT NULL,
    "OwnerUserId" uuid NOT NULL,
    "BusinessName" text NOT NULL,
    "PrimaryCategory" integer NOT NULL,
    "CityDistrict" text NOT NULL,
    "ContactEmail" text NOT NULL,
    "ContactPhone" text NOT NULL,
    "SltdaLicenseNumber" text,
    "LicenseExpiryDate" date,
    "VerificationStatus" integer NOT NULL,
    "CommissionRate" numeric(18,2) NOT NULL,
    "BankAccountMasked" text,
    "CreatedAtUtc" timestamp with time zone NOT NULL,
    "UpdatedAtUtc" timestamp with time zone NOT NULL,
    "AgreementStatus" text DEFAULT 'PENDING'::text NOT NULL,
    "AgreementPdfData" bytea,
    "AgreementPdfUrl" text
);


--
-- Name: TripDestinations; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public."TripDestinations" (
    "Id" uuid NOT NULL,
    "TripDraftId" uuid NOT NULL,
    "CityId" uuid NOT NULL,
    "StayNights" integer NOT NULL,
    "StayPriority" integer NOT NULL,
    "SortOrder" integer NOT NULL,
    "CreatedAtUtc" timestamp with time zone NOT NULL,
    "UpdatedAtUtc" timestamp with time zone NOT NULL
);


--
-- Name: TripDrafts; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public."TripDrafts" (
    "Id" uuid NOT NULL,
    "ReferenceCode" text NOT NULL,
    "TravelerUserId" uuid,
    "LeadFullName" text NOT NULL,
    "LeadEmail" text NOT NULL,
    "LeadPhone" text NOT NULL,
    "LeadCountry" text NOT NULL,
    "DestinationsCsv" text NOT NULL,
    "StartDate" date,
    "Nights" integer NOT NULL,
    "DatesFlexible" boolean NOT NULL,
    "Adults" integer NOT NULL,
    "Children" integer NOT NULL,
    "Pace" text NOT NULL,
    "InterestsJson" text NOT NULL,
    "SpecialRequests" text,
    "SelectedPath" integer NOT NULL,
    "Status" integer NOT NULL,
    "AssignedStaffOrAgencyId" uuid,
    "Version" integer NOT NULL,
    "CreatedAtUtc" timestamp with time zone NOT NULL,
    "UpdatedAtUtc" timestamp with time zone NOT NULL,
    "AgencyHotelCheckAssistanceRequested" boolean DEFAULT false NOT NULL,
    "AgencyInquirySubmittedAtUtc" timestamp with time zone,
    "ArrivalColomboActivitiesJson" text DEFAULT '[]'::text NOT NULL,
    "ArrivalDayPreference" text DEFAULT 'decide_later'::text NOT NULL,
    "DepartureActivitiesJson" text DEFAULT '[]'::text NOT NULL,
    "DepartureDayPreference" text DEFAULT 'decide_later'::text NOT NULL,
    "DepartureTime" text
);


--
-- Name: Vouchers; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public."Vouchers" (
    "Id" uuid NOT NULL,
    "VoucherCode" text NOT NULL,
    "BookingId" uuid NOT NULL,
    "ItineraryItemId" uuid NOT NULL,
    "SupplierConfirmationRef" text NOT NULL,
    "PdfStoragePath" text NOT NULL,
    "IssuedAtUtc" timestamp with time zone NOT NULL,
    "CreatedAtUtc" timestamp with time zone NOT NULL,
    "UpdatedAtUtc" timestamp with time zone NOT NULL
);


--
-- Name: __EFMigrationsHistory; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public."__EFMigrationsHistory" (
    "MigrationId" character varying(150) NOT NULL,
    "ProductVersion" character varying(32) NOT NULL
);


--
-- Name: booking_inquiries; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.booking_inquiries (
    id uuid NOT NULL,
    "agencyId" text,
    "tripId" uuid,
    "fullName" text,
    "arrivalDate" date NOT NULL,
    "departureDate" date NOT NULL,
    phone text,
    email text,
    "travelExperience" public."TravelExperience" NOT NULL,
    notes text,
    status text DEFAULT 'PENDING'::text NOT NULL,
    "createdAt" timestamp(6) with time zone DEFAULT CURRENT_TIMESTAMP NOT NULL,
    "arrivalColomboActivitiesJson" text DEFAULT '[]'::text,
    "arrivalDayPreference" text DEFAULT 'decide_later'::text,
    "departureActivitiesJson" text DEFAULT '[]'::text,
    "departureDayPreference" text DEFAULT 'decide_later'::text,
    "departureTime" text,
    "preferredContactChannel" text DEFAULT 'whatsapp'::text NOT NULL,
    "socialMediaHandle" text,
    "socialMediaPlatform" text,
    "planData" jsonb
);


--
-- Name: consultation_bookings; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.consultation_bookings (
    id uuid NOT NULL,
    "fullName" text NOT NULL,
    email text NOT NULL,
    phone text NOT NULL,
    "arrivalDate" date NOT NULL,
    "departureDate" date NOT NULL,
    "timeZone" text NOT NULL,
    "consultationDate" text NOT NULL,
    "slotStartUtc" timestamp(6) with time zone NOT NULL,
    status text DEFAULT 'CONFIRMED'::text NOT NULL,
    "createdAt" timestamp(6) with time zone DEFAULT CURRENT_TIMESTAMP NOT NULL
);


--
-- Name: domain_visibility; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.domain_visibility (
    "domainKey" text NOT NULL,
    label text NOT NULL,
    "isVisible" boolean DEFAULT true NOT NULL,
    "updatedAt" timestamp(6) with time zone NOT NULL
);


--
-- Name: finance_disputes; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.finance_disputes (
    id uuid NOT NULL,
    "bookingReference" text NOT NULL,
    "travelerName" text NOT NULL,
    item text NOT NULL,
    "requestedUsd" numeric(18,2) NOT NULL,
    policy text NOT NULL,
    status text DEFAULT 'OPEN'::text NOT NULL,
    "decisionNote" text,
    "createdAt" timestamp(6) with time zone DEFAULT CURRENT_TIMESTAMP NOT NULL,
    "updatedAt" timestamp(6) with time zone NOT NULL
);


--
-- Name: finance_payout_batches; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.finance_payout_batches (
    id uuid NOT NULL,
    "ledgerFingerprint" text NOT NULL,
    "ledgerIds" jsonb NOT NULL,
    "netAmountUsd" numeric(18,2) NOT NULL,
    status text DEFAULT 'APPROVED'::text NOT NULL,
    "approvedByUserId" uuid NOT NULL,
    "approvedAt" timestamp(6) with time zone DEFAULT CURRENT_TIMESTAMP NOT NULL
);


--
-- Name: generated_itineraries; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.generated_itineraries (
    id uuid NOT NULL,
    model text NOT NULL,
    "userId" uuid,
    "arrivalDate" text NOT NULL,
    "departureDate" text NOT NULL,
    "guestsSummary" jsonb NOT NULL,
    tier text,
    destinations jsonb NOT NULL,
    "itineraryData" jsonb NOT NULL,
    "createdAt" timestamp(6) with time zone DEFAULT CURRENT_TIMESTAMP NOT NULL
);


--
-- Name: trip_drafts; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.trip_drafts (
    id uuid NOT NULL,
    "fullName" text NOT NULL,
    country text NOT NULL,
    email text NOT NULL,
    model text DEFAULT 'B'::text NOT NULL,
    stage text DEFAULT 'PLAN_FULL_TRIP'::text NOT NULL,
    "tripData" jsonb NOT NULL,
    "createdAt" timestamp(6) with time zone DEFAULT CURRENT_TIMESTAMP NOT NULL,
    "updatedAt" timestamp(6) with time zone NOT NULL
);


--
-- Name: AgencyPackages PK_AgencyPackages; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public."AgencyPackages"
    ADD CONSTRAINT "PK_AgencyPackages" PRIMARY KEY ("Id");


--
-- Name: AspNetRoleClaims PK_AspNetRoleClaims; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public."AspNetRoleClaims"
    ADD CONSTRAINT "PK_AspNetRoleClaims" PRIMARY KEY ("Id");


--
-- Name: AspNetRoles PK_AspNetRoles; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public."AspNetRoles"
    ADD CONSTRAINT "PK_AspNetRoles" PRIMARY KEY ("Id");


--
-- Name: AspNetUserClaims PK_AspNetUserClaims; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public."AspNetUserClaims"
    ADD CONSTRAINT "PK_AspNetUserClaims" PRIMARY KEY ("Id");


--
-- Name: AspNetUserLogins PK_AspNetUserLogins; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public."AspNetUserLogins"
    ADD CONSTRAINT "PK_AspNetUserLogins" PRIMARY KEY ("LoginProvider", "ProviderKey");


--
-- Name: AspNetUserRoles PK_AspNetUserRoles; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public."AspNetUserRoles"
    ADD CONSTRAINT "PK_AspNetUserRoles" PRIMARY KEY ("UserId", "RoleId");


--
-- Name: AspNetUserTokens PK_AspNetUserTokens; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public."AspNetUserTokens"
    ADD CONSTRAINT "PK_AspNetUserTokens" PRIMARY KEY ("UserId", "LoginProvider", "Name");


--
-- Name: AspNetUsers PK_AspNetUsers; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public."AspNetUsers"
    ADD CONSTRAINT "PK_AspNetUsers" PRIMARY KEY ("Id");


--
-- Name: AuditLogs PK_AuditLogs; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public."AuditLogs"
    ADD CONSTRAINT "PK_AuditLogs" PRIMARY KEY ("Id");


--
-- Name: Bookings PK_Bookings; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public."Bookings"
    ADD CONSTRAINT "PK_Bookings" PRIMARY KEY ("Id");


--
-- Name: Cities PK_Cities; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public."Cities"
    ADD CONSTRAINT "PK_Cities" PRIMARY KEY ("Id");


--
-- Name: CityActivities PK_CityActivities; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public."CityActivities"
    ADD CONSTRAINT "PK_CityActivities" PRIMARY KEY ("Id");


--
-- Name: ItineraryItems PK_ItineraryItems; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public."ItineraryItems"
    ADD CONSTRAINT "PK_ItineraryItems" PRIMARY KEY ("Id");


--
-- Name: Listings PK_Listings; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public."Listings"
    ADD CONSTRAINT "PK_Listings" PRIMARY KEY ("Id");


--
-- Name: PartnerAgreements PK_PartnerAgreements; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public."PartnerAgreements"
    ADD CONSTRAINT "PK_PartnerAgreements" PRIMARY KEY ("Id");


--
-- Name: PaymentLedgers PK_PaymentLedgers; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public."PaymentLedgers"
    ADD CONSTRAINT "PK_PaymentLedgers" PRIMARY KEY ("Id");


--
-- Name: Quotes PK_Quotes; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public."Quotes"
    ADD CONSTRAINT "PK_Quotes" PRIMARY KEY ("Id");


--
-- Name: Suppliers PK_Suppliers; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public."Suppliers"
    ADD CONSTRAINT "PK_Suppliers" PRIMARY KEY ("Id");


--
-- Name: TripDestinations PK_TripDestinations; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public."TripDestinations"
    ADD CONSTRAINT "PK_TripDestinations" PRIMARY KEY ("Id");


--
-- Name: TripDrafts PK_TripDrafts; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public."TripDrafts"
    ADD CONSTRAINT "PK_TripDrafts" PRIMARY KEY ("Id");


--
-- Name: Vouchers PK_Vouchers; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public."Vouchers"
    ADD CONSTRAINT "PK_Vouchers" PRIMARY KEY ("Id");


--
-- Name: __EFMigrationsHistory PK___EFMigrationsHistory; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public."__EFMigrationsHistory"
    ADD CONSTRAINT "PK___EFMigrationsHistory" PRIMARY KEY ("MigrationId");


--
-- Name: booking_inquiries booking_inquiries_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.booking_inquiries
    ADD CONSTRAINT booking_inquiries_pkey PRIMARY KEY (id);


--
-- Name: consultation_bookings consultation_bookings_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.consultation_bookings
    ADD CONSTRAINT consultation_bookings_pkey PRIMARY KEY (id);


--
-- Name: domain_visibility domain_visibility_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.domain_visibility
    ADD CONSTRAINT domain_visibility_pkey PRIMARY KEY ("domainKey");


--
-- Name: finance_disputes finance_disputes_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.finance_disputes
    ADD CONSTRAINT finance_disputes_pkey PRIMARY KEY (id);


--
-- Name: finance_payout_batches finance_payout_batches_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.finance_payout_batches
    ADD CONSTRAINT finance_payout_batches_pkey PRIMARY KEY (id);


--
-- Name: generated_itineraries generated_itineraries_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.generated_itineraries
    ADD CONSTRAINT generated_itineraries_pkey PRIMARY KEY (id);


--
-- Name: trip_drafts trip_drafts_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.trip_drafts
    ADD CONSTRAINT trip_drafts_pkey PRIMARY KEY (id);


--
-- Name: EmailIndex; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX "EmailIndex" ON public."AspNetUsers" USING btree ("NormalizedEmail");


--
-- Name: IX_AgencyPackages_SupplierId; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX "IX_AgencyPackages_SupplierId" ON public."AgencyPackages" USING btree ("SupplierId");


--
-- Name: IX_AspNetRoleClaims_RoleId; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX "IX_AspNetRoleClaims_RoleId" ON public."AspNetRoleClaims" USING btree ("RoleId");


--
-- Name: IX_AspNetUserClaims_UserId; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX "IX_AspNetUserClaims_UserId" ON public."AspNetUserClaims" USING btree ("UserId");


--
-- Name: IX_AspNetUserLogins_UserId; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX "IX_AspNetUserLogins_UserId" ON public."AspNetUserLogins" USING btree ("UserId");


--
-- Name: IX_AspNetUserRoles_RoleId; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX "IX_AspNetUserRoles_RoleId" ON public."AspNetUserRoles" USING btree ("RoleId");


--
-- Name: IX_Bookings_BookingReference; Type: INDEX; Schema: public; Owner: -
--

CREATE UNIQUE INDEX "IX_Bookings_BookingReference" ON public."Bookings" USING btree ("BookingReference");


--
-- Name: IX_Bookings_TripDraftId; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX "IX_Bookings_TripDraftId" ON public."Bookings" USING btree ("TripDraftId");


--
-- Name: IX_Cities_Name; Type: INDEX; Schema: public; Owner: -
--

CREATE UNIQUE INDEX "IX_Cities_Name" ON public."Cities" USING btree ("Name");


--
-- Name: IX_CityActivities_CityId_Name; Type: INDEX; Schema: public; Owner: -
--

CREATE UNIQUE INDEX "IX_CityActivities_CityId_Name" ON public."CityActivities" USING btree ("CityId", "Name");


--
-- Name: IX_ItineraryItems_ListingId; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX "IX_ItineraryItems_ListingId" ON public."ItineraryItems" USING btree ("ListingId");


--
-- Name: IX_ItineraryItems_TripDraftId; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX "IX_ItineraryItems_TripDraftId" ON public."ItineraryItems" USING btree ("TripDraftId");


--
-- Name: IX_Listings_SupplierId; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX "IX_Listings_SupplierId" ON public."Listings" USING btree ("SupplierId");


--
-- Name: IX_PaymentLedgers_BookingId; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX "IX_PaymentLedgers_BookingId" ON public."PaymentLedgers" USING btree ("BookingId");


--
-- Name: IX_PaymentLedgers_GatewayProvider_GatewayTransactionRef; Type: INDEX; Schema: public; Owner: -
--

CREATE UNIQUE INDEX "IX_PaymentLedgers_GatewayProvider_GatewayTransactionRef" ON public."PaymentLedgers" USING btree ("GatewayProvider", "GatewayTransactionRef");


--
-- Name: IX_Quotes_TripDraftId; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX "IX_Quotes_TripDraftId" ON public."Quotes" USING btree ("TripDraftId");


--
-- Name: IX_Suppliers_SupplierCode; Type: INDEX; Schema: public; Owner: -
--

CREATE UNIQUE INDEX "IX_Suppliers_SupplierCode" ON public."Suppliers" USING btree ("SupplierCode");


--
-- Name: IX_TripDestinations_CityId; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX "IX_TripDestinations_CityId" ON public."TripDestinations" USING btree ("CityId");


--
-- Name: IX_TripDestinations_TripDraftId_CityId; Type: INDEX; Schema: public; Owner: -
--

CREATE UNIQUE INDEX "IX_TripDestinations_TripDraftId_CityId" ON public."TripDestinations" USING btree ("TripDraftId", "CityId");


--
-- Name: IX_TripDrafts_ReferenceCode; Type: INDEX; Schema: public; Owner: -
--

CREATE UNIQUE INDEX "IX_TripDrafts_ReferenceCode" ON public."TripDrafts" USING btree ("ReferenceCode");


--
-- Name: IX_Vouchers_BookingId; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX "IX_Vouchers_BookingId" ON public."Vouchers" USING btree ("BookingId");


--
-- Name: IX_Vouchers_VoucherCode; Type: INDEX; Schema: public; Owner: -
--

CREATE UNIQUE INDEX "IX_Vouchers_VoucherCode" ON public."Vouchers" USING btree ("VoucherCode");


--
-- Name: RoleNameIndex; Type: INDEX; Schema: public; Owner: -
--

CREATE UNIQUE INDEX "RoleNameIndex" ON public."AspNetRoles" USING btree ("NormalizedName");


--
-- Name: UserNameIndex; Type: INDEX; Schema: public; Owner: -
--

CREATE UNIQUE INDEX "UserNameIndex" ON public."AspNetUsers" USING btree ("NormalizedUserName");


--
-- Name: booking_inquiries_agencyId_createdAt_idx; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX "booking_inquiries_agencyId_createdAt_idx" ON public.booking_inquiries USING btree ("agencyId", "createdAt");


--
-- Name: booking_inquiries_tripId_idx; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX "booking_inquiries_tripId_idx" ON public.booking_inquiries USING btree ("tripId");


--
-- Name: consultation_bookings_active_slot_unique; Type: INDEX; Schema: public; Owner: -
--

CREATE UNIQUE INDEX consultation_bookings_active_slot_unique ON public.consultation_bookings USING btree ("slotStartUtc") WHERE (status <> 'CANCELLED'::text);


--
-- Name: consultation_bookings_consultationDate_status_idx; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX "consultation_bookings_consultationDate_status_idx" ON public.consultation_bookings USING btree ("consultationDate", status);


--
-- Name: finance_disputes_status_createdAt_idx; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX "finance_disputes_status_createdAt_idx" ON public.finance_disputes USING btree (status, "createdAt");


--
-- Name: finance_payout_batches_ledgerFingerprint_key; Type: INDEX; Schema: public; Owner: -
--

CREATE UNIQUE INDEX "finance_payout_batches_ledgerFingerprint_key" ON public.finance_payout_batches USING btree ("ledgerFingerprint");


--
-- Name: generated_itineraries_userId_createdAt_idx; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX "generated_itineraries_userId_createdAt_idx" ON public.generated_itineraries USING btree ("userId", "createdAt");


--
-- Name: trip_drafts_email_updatedAt_idx; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX "trip_drafts_email_updatedAt_idx" ON public.trip_drafts USING btree (email, "updatedAt");


--
-- Name: AgencyPackages FK_AgencyPackages_Suppliers_SupplierId; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public."AgencyPackages"
    ADD CONSTRAINT "FK_AgencyPackages_Suppliers_SupplierId" FOREIGN KEY ("SupplierId") REFERENCES public."Suppliers"("Id") ON DELETE RESTRICT;


--
-- Name: AspNetRoleClaims FK_AspNetRoleClaims_AspNetRoles_RoleId; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public."AspNetRoleClaims"
    ADD CONSTRAINT "FK_AspNetRoleClaims_AspNetRoles_RoleId" FOREIGN KEY ("RoleId") REFERENCES public."AspNetRoles"("Id") ON DELETE CASCADE;


--
-- Name: AspNetUserClaims FK_AspNetUserClaims_AspNetUsers_UserId; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public."AspNetUserClaims"
    ADD CONSTRAINT "FK_AspNetUserClaims_AspNetUsers_UserId" FOREIGN KEY ("UserId") REFERENCES public."AspNetUsers"("Id") ON DELETE CASCADE;


--
-- Name: AspNetUserLogins FK_AspNetUserLogins_AspNetUsers_UserId; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public."AspNetUserLogins"
    ADD CONSTRAINT "FK_AspNetUserLogins_AspNetUsers_UserId" FOREIGN KEY ("UserId") REFERENCES public."AspNetUsers"("Id") ON DELETE CASCADE;


--
-- Name: AspNetUserRoles FK_AspNetUserRoles_AspNetRoles_RoleId; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public."AspNetUserRoles"
    ADD CONSTRAINT "FK_AspNetUserRoles_AspNetRoles_RoleId" FOREIGN KEY ("RoleId") REFERENCES public."AspNetRoles"("Id") ON DELETE CASCADE;


--
-- Name: AspNetUserRoles FK_AspNetUserRoles_AspNetUsers_UserId; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public."AspNetUserRoles"
    ADD CONSTRAINT "FK_AspNetUserRoles_AspNetUsers_UserId" FOREIGN KEY ("UserId") REFERENCES public."AspNetUsers"("Id") ON DELETE CASCADE;


--
-- Name: AspNetUserTokens FK_AspNetUserTokens_AspNetUsers_UserId; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public."AspNetUserTokens"
    ADD CONSTRAINT "FK_AspNetUserTokens_AspNetUsers_UserId" FOREIGN KEY ("UserId") REFERENCES public."AspNetUsers"("Id") ON DELETE CASCADE;


--
-- Name: Bookings FK_Bookings_TripDrafts_TripDraftId; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public."Bookings"
    ADD CONSTRAINT "FK_Bookings_TripDrafts_TripDraftId" FOREIGN KEY ("TripDraftId") REFERENCES public."TripDrafts"("Id") ON DELETE RESTRICT;


--
-- Name: CityActivities FK_CityActivities_Cities_CityId; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public."CityActivities"
    ADD CONSTRAINT "FK_CityActivities_Cities_CityId" FOREIGN KEY ("CityId") REFERENCES public."Cities"("Id") ON DELETE CASCADE;


--
-- Name: ItineraryItems FK_ItineraryItems_Listings_ListingId; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public."ItineraryItems"
    ADD CONSTRAINT "FK_ItineraryItems_Listings_ListingId" FOREIGN KEY ("ListingId") REFERENCES public."Listings"("Id");


--
-- Name: ItineraryItems FK_ItineraryItems_TripDrafts_TripDraftId; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public."ItineraryItems"
    ADD CONSTRAINT "FK_ItineraryItems_TripDrafts_TripDraftId" FOREIGN KEY ("TripDraftId") REFERENCES public."TripDrafts"("Id") ON DELETE CASCADE;


--
-- Name: Listings FK_Listings_Suppliers_SupplierId; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public."Listings"
    ADD CONSTRAINT "FK_Listings_Suppliers_SupplierId" FOREIGN KEY ("SupplierId") REFERENCES public."Suppliers"("Id") ON DELETE CASCADE;


--
-- Name: PaymentLedgers FK_PaymentLedgers_Bookings_BookingId; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public."PaymentLedgers"
    ADD CONSTRAINT "FK_PaymentLedgers_Bookings_BookingId" FOREIGN KEY ("BookingId") REFERENCES public."Bookings"("Id") ON DELETE CASCADE;


--
-- Name: Quotes FK_Quotes_TripDrafts_TripDraftId; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public."Quotes"
    ADD CONSTRAINT "FK_Quotes_TripDrafts_TripDraftId" FOREIGN KEY ("TripDraftId") REFERENCES public."TripDrafts"("Id") ON DELETE CASCADE;


--
-- Name: TripDestinations FK_TripDestinations_Cities_CityId; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public."TripDestinations"
    ADD CONSTRAINT "FK_TripDestinations_Cities_CityId" FOREIGN KEY ("CityId") REFERENCES public."Cities"("Id") ON DELETE CASCADE;


--
-- Name: TripDestinations FK_TripDestinations_TripDrafts_TripDraftId; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public."TripDestinations"
    ADD CONSTRAINT "FK_TripDestinations_TripDrafts_TripDraftId" FOREIGN KEY ("TripDraftId") REFERENCES public."TripDrafts"("Id") ON DELETE CASCADE;


--
-- Name: Vouchers FK_Vouchers_Bookings_BookingId; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public."Vouchers"
    ADD CONSTRAINT "FK_Vouchers_Bookings_BookingId" FOREIGN KEY ("BookingId") REFERENCES public."Bookings"("Id") ON DELETE CASCADE;


--
-- PostgreSQL database dump complete
--

\unrestrict MeByQ1FLRviAEYEw52kzAei9w13mOJ4wx7caeItcnuGwHBaczvot7wg0WyeqhaZ
