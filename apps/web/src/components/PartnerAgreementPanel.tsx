"use client";

import { useEffect, useRef, useState } from "react";
import { useAuth } from "@/context/AuthContext";
import { handleImageError } from "@/lib/imageFallback";

export interface PartnerAgreementRecord {
  id: string;
  partnerRole: string;
  businessName: string;
  contactEmail: string;
  sltdaLicenseNumber: string;
  commissionRate: number;
  agreementVersion: string;
  signatoryName: string;
  signatoryTitle: string;
  signatureDataUrl: string;
  signedAtUtc: string;
  emailSent: boolean;
  status: string;
  agreementPdfUrl?: string | null;
  hasApprovedPdf?: boolean;
}

const API_BASE = process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:5000";

export function PartnerAgreementPanel({
  partnerRole,
  defaultBusinessName = "",
  defaultEmail = "",
  defaultLicense = "",
  onAgreementChange,
}: {
  partnerRole: "Supplier" | "Agency";
  defaultBusinessName?: string;
  defaultEmail?: string;
  defaultLicense?: string;
  onAgreementChange?: (status: string) => void;
}) {
  const { token } = useAuth();
  const [agreement, setAgreement] = useState<PartnerAgreementRecord | null>(null);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const [businessNameInput, setBusinessName] = useState<string | null>(null);
  const [contactEmailInput, setContactEmail] = useState<string | null>(null);
  const [sltdaLicenseInput, setSltdaLicense] = useState<string | null>(null);
  const businessName = businessNameInput ?? defaultBusinessName;
  const contactEmail = contactEmailInput ?? defaultEmail;
  const sltdaLicense = sltdaLicenseInput ?? defaultLicense;
  const [signatoryName, setSignatoryName] = useState("");
  const [signatoryTitle, setSignatoryTitle] = useState("Managing Director");
  const [acceptedTerms, setAcceptedTerms] = useState(false);
  const [hasStroke, setHasStroke] = useState(false);

  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const isDrawing = useRef(false);

  useEffect(() => {
    fetch(`${API_BASE}/api/partner/agreement?role=${partnerRole}`, {
      headers: token ? { Authorization: `Bearer ${token}` } : {},
    })
      .then((r) => (r.ok ? r.json() : null))
      .then((data) => setAgreement(data))
      .catch(() => null)
      .finally(() => setLoading(false));
  }, [partnerRole, token]);

  const getPoint = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    return {
      x: ((e.clientX - rect.left) / rect.width) * e.currentTarget.width,
      y: ((e.clientY - rect.top) / rect.height) * e.currentTarget.height,
    };
  };

  const handlePointerDown = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const ctx = canvasRef.current?.getContext("2d");
    if (!ctx) return;
    isDrawing.current = true;
    const { x, y } = getPoint(e);
    ctx.strokeStyle = "#0c0f12";
    ctx.lineWidth = 2.4;
    ctx.lineCap = "round";
    ctx.beginPath();
    ctx.moveTo(x, y);
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (!isDrawing.current) return;
    const ctx = canvasRef.current?.getContext("2d");
    if (!ctx) return;
    const { x, y } = getPoint(e);
    ctx.lineTo(x, y);
    ctx.stroke();
    setHasStroke(true);
  };

  const handlePointerUp = () => {
    isDrawing.current = false;
  };

  const clearSignature = () => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    ctx?.clearRect(0, 0, canvas.width, canvas.height);
    setHasStroke(false);
  };

  const handleSignSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!hasStroke || !canvasRef.current) {
      setError("Please draw your signature inside the signature box.");
      return;
    }
    setBusy(true);
    setError(null);
    setNotice(null);

    try {
      const signatureDataUrl = canvasRef.current.toDataURL("image/png");
      const res = await fetch(`${API_BASE}/api/partner/agreement/sign`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          ...(token ? { Authorization: `Bearer ${token}` } : {}),
        },
        body: JSON.stringify({
          partnerRole,
          businessName,
          contactEmail,
          sltdaLicenseNumber: sltdaLicense,
          signatoryName,
          signatoryTitle,
          signatureDataUrl,
        }),
      });

      if (!res.ok) {
        const err = await res.json().catch(() => ({}));
        throw new Error(err.message || "Could not sign agreement.");
      }

      const saved: PartnerAgreementRecord = await res.json();
      setAgreement(saved);
      onAgreementChange?.(saved.status);
      setNotice(
        saved.emailSent
          ? `Agreement signed, saved to your dashboard, and emailed as PDF to ${saved.contactEmail}.`
          : `Agreement signed and saved to your dashboard. You can download the PDF below.`
      );
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : "Signing failed.");
    } finally {
      setBusy(false);
    }
  };

  const handleDownloadPdf = async (agreementId: string, approved = false) => {
    const preview = approved ? window.open("", "_blank") : null;
    if (preview) preview.opener = null;
    try {
      const res = await fetch(`${API_BASE}/api/partner/agreement/${agreementId}/pdf`, {
        headers: token ? { Authorization: `Bearer ${token}` } : {},
      });
      if (!res.ok) throw new Error("Could not load agreement PDF.");
      const blob = await res.blob();
      const url = URL.createObjectURL(blob);
      if (preview) preview.location.href = url;
      else {
        const a = document.createElement("a");
        a.href = url;
        a.download = `LankaTripStudio-${partnerRole}-Agreement.pdf`;
        a.click();
      }
      window.setTimeout(() => URL.revokeObjectURL(url), 60000);
    } catch {
      preview?.close();
      setError("Could not open the agreement PDF.");
    }
  };

  if (loading) {
    return <p className="mt-6 text-xs text-[#46636c]">Loading agreement status...</p>;
  }

  return (
    <div className="mt-6 max-w-4xl space-y-6">
      {notice && (
        <div className="rounded-2xl bg-[#0c0f12] px-5 py-3.5 text-xs text-[#b6fce1]">
          {notice}
        </div>
      )}
      {error && (
        <div className="rounded-2xl border border-red-300 bg-red-50 px-5 py-3.5 text-xs text-red-800">
          {error}
        </div>
      )}

      {/* Saved Signed Agreement Card */}
      {agreement && (
        <div className="rounded-3xl border border-[#123a4a]/15 bg-white p-6 shadow-sm sm:p-8">
          <div className="flex flex-wrap items-center justify-between gap-4 border-b border-[#123a4a]/10 pb-5">
            <div>
              <span className="rounded-full bg-[#b6fce1] px-3 py-0.5 text-xs font-extrabold text-[#0c0f12]">
                {agreement.status === "APPROVED" ? "Approved" : "Signed · Pending approval"} • {agreement.agreementVersion}
              </span>
              <h2 className="font-editorial mt-2 text-2xl font-bold text-[#0c0f12]">
                {agreement.businessName} — {agreement.partnerRole} Agreement
              </h2>
              <p className="mt-1 text-xs text-[#46636c]">
                Signed by <strong>{agreement.signatoryName}</strong> ({agreement.signatoryTitle}) on{" "}
                {new Date(agreement.signedAtUtc).toLocaleString()} • Registered Mail:{" "}
                <strong>{agreement.contactEmail}</strong>
              </p>
            </div>

            <button
              type="button"
              onClick={() => handleDownloadPdf(agreement.id, agreement.status === "APPROVED")}
              className="rounded-full bg-[#f6ff52] px-5 py-2.5 text-xs font-extrabold text-[#0c0f12] shadow-sm"
            >
              {agreement.status === "APPROVED" ? "View / Download Approved Agreement PDF" : "Download Signed PDF"}
            </button>
          </div>

          <div className="mt-5 grid grid-cols-1 gap-4 sm:grid-cols-3">
            <div className="rounded-2xl bg-[#d8e3e2]/45 p-4 text-xs">
              <span className="font-bold text-[#46636c]">SLTDA License</span>
              <p className="mt-1 font-mono font-bold text-[#0c0f12]">
                {agreement.sltdaLicenseNumber}
              </p>
            </div>
            <div className="rounded-2xl bg-[#d8e3e2]/45 p-4 text-xs">
              <span className="font-bold text-[#46636c]">Platform Commission</span>
              <p className="mt-1 font-bold text-[#0c0f12]">
                {(agreement.commissionRate * 100).toFixed(1)}%
              </p>
            </div>
            <div className="rounded-2xl bg-[#d8e3e2]/45 p-4 text-xs">
              <span className="font-bold text-[#46636c]">Digital Signature</span>
              <img
                src={agreement.signatureDataUrl}
                alt="Saved partner signature"
                onError={handleImageError}
                className="mt-1 h-12 w-auto object-contain"
              />
            </div>
          </div>
        </div>
      )}

      {/* Agreement Terms & Signature Pad Form */}
      <form
        onSubmit={handleSignSubmit}
        className="space-y-5 rounded-3xl border border-[#123a4a]/10 bg-white p-6 shadow-sm sm:p-8"
      >
        <div>
          <span className="text-[11px] font-extrabold tracking-widest text-[#46636c] uppercase">
            Lanka Trip Studio • Digital Execution
          </span>
          <h2 className="font-editorial mt-1 text-2xl font-bold text-[#0c0f12]">
            {agreement ? "Re-sign or Update Partner Agreement" : `Sign ${partnerRole} Commercial Agreement`}
          </h2>
        </div>

        <div className="max-h-48 overflow-y-auto rounded-2xl border border-[#123a4a]/15 bg-[#d8e3e2]/35 p-4 text-xs leading-relaxed text-[#0c0f12]">
          <p className="font-bold">1. Scope & SLTDA Licensing Compliance</p>
          <p className="mt-1 text-[#46636c]">
            The Partner warrants that it holds an active Sri Lanka Tourism Development Authority (SLTDA)
            registration and agrees to maintain valid insurance and service standards across all bookings
            fulfilled through Lanka Trip Studio.
          </p>
          <p className="mt-3 font-bold">2. Commission, Payouts & Cancellation Rules</p>
          <p className="mt-1 text-[#46636c]">
            {partnerRole === "Agency"
              ? "Partner Agencies operate on a 30% booking deposit and 70% pre-arrival balance milestone schedule, subject to the agreed platform service fee and proposal sign-off rules."
              : "Suppliers commit to a 4-hour SLA on non-instant booking requests, honor the cancellation policy snapshot disclosed at checkout, and receive net payouts after platform commission."}
          </p>
        </div>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <div>
            <label className="block text-xs font-semibold text-[#123a4a]">
              Registered Business Name
            </label>
            <input
              type="text"
              required
              value={businessName}
              onChange={(e) => setBusinessName(e.target.value)}
              className="mt-1 w-full rounded-xl border border-[#46636c]/30 px-3.5 py-2.5 text-xs text-[#0c0f12]"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-[#123a4a]">
              Registered Email (PDF will be sent here)
            </label>
            <input
              type="email"
              required
              value={contactEmail}
              onChange={(e) => setContactEmail(e.target.value)}
              className="mt-1 w-full rounded-xl border border-[#46636c]/30 px-3.5 py-2.5 text-xs text-[#0c0f12]"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-[#123a4a]">
              SLTDA License Number
            </label>
            <input
              type="text"
              required
              value={sltdaLicense}
              onChange={(e) => setSltdaLicense(e.target.value)}
              className="mt-1 w-full rounded-xl border border-[#46636c]/30 px-3.5 py-2.5 text-xs text-[#0c0f12]"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-[#123a4a]">
              Authorized Signatory Full Name
            </label>
            <input
              type="text"
              required
              value={signatoryName}
              onChange={(e) => setSignatoryName(e.target.value)}
              placeholder="e.g. Nimal Perera"
              className="mt-1 w-full rounded-xl border border-[#46636c]/30 px-3.5 py-2.5 text-xs text-[#0c0f12]"
            />
          </div>
          <div className="sm:col-span-2">
            <label className="block text-xs font-semibold text-[#123a4a]">
              Signatory Title / Role
            </label>
            <input
              type="text"
              required
              value={signatoryTitle}
              onChange={(e) => setSignatoryTitle(e.target.value)}
              className="mt-1 w-full rounded-xl border border-[#46636c]/30 px-3.5 py-2.5 text-xs text-[#0c0f12]"
            />
          </div>
        </div>

        {/* Interactive Signature Pad */}
        <div>
          <div className="flex items-center justify-between">
            <label className="text-xs font-semibold text-[#123a4a]">
              Draw Signature Below <span className="text-red-600">*</span>
            </label>
            <button
              type="button"
              onClick={clearSignature}
              className="text-xs font-bold text-[#46636c] underline hover:text-[#0c0f12]"
            >
              Clear signature
            </button>
          </div>
          <canvas
            ref={canvasRef}
            width={640}
            height={160}
            onPointerDown={handlePointerDown}
            onPointerMove={handlePointerMove}
            onPointerUp={handlePointerUp}
            onPointerLeave={handlePointerUp}
            className="mt-1.5 h-36 w-full touch-none rounded-2xl border-2 border-dashed border-[#123a4a]/30 bg-[#f9fbfb] cursor-crosshair"
          />
        </div>

        <label className="flex items-center gap-2 text-xs font-semibold text-[#0c0f12]">
          <input
            type="checkbox"
            required
            checked={acceptedTerms}
            onChange={(e) => setAcceptedTerms(e.target.checked)}
          />
          I confirm I am authorized to sign on behalf of this business and accept the Lanka Trip Studio {partnerRole} Agreement.
        </label>

        <button
          type="submit"
          disabled={busy}
          className="rounded-full bg-[#f6ff52] px-6 py-3 text-xs font-extrabold text-[#0c0f12] shadow-sm disabled:opacity-50"
        >
          {busy ? "Signing & Generating PDF..." : "Sign Agreement & Email PDF →"}
        </button>
      </form>
    </div>
  );
}
