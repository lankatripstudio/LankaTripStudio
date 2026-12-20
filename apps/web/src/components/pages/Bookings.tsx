"use client";

import { useEffect, useState } from "react";
import { Search, Ticket } from "lucide-react";
import { fetchBookingByReference, fetchMyBookings, type Booking } from "@/lib/checkoutApi";
import { useAuth } from "@/context/AuthContext";
import { money } from "@/lib/site";
import { Button } from "@/components/ui/Button";
import { Input } from "@/components/ui/Field";
import { Alert, Badge, EmptyState, Spinner } from "@/components/ui/Feedback";
import { useT } from "@/lib/i18n";

export function Bookings() {
  const { t } = useT();
  const { user } = useAuth();
  const [reference, setReference] = useState("");
  const [email, setEmail] = useState("");
  const [found, setFound] = useState<Booking | null>(null);
  const [mine, setMine] = useState<Booking[]>([]);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!user) return;
    fetchMyBookings().then(setMine).catch(() => setMine([]));
  }, [user]);

  const find = async (event: React.FormEvent) => {
    event.preventDefault();
    if (!reference.trim()) return;
    if (!user && !/^\S+@\S+\.\S+$/.test(email.trim())) { setError(t("bk.e1")); return; }
    setBusy(true); setError(null); setFound(null);
    try {
      const booking = await fetchBookingByReference(reference.trim(), email.trim());
      if (!booking) setError(t("bk.e2"));
      setFound(booking);
    } catch (caught) { setError((caught as Error).message); }
    finally { setBusy(false); }
  };

  return (
    <div className="container-page py-12 md:py-16">
      <form onSubmit={find} className="card flex flex-col gap-3 p-4 sm:flex-row">
        <label htmlFor="ref" className="sr-only">{t("bk.ref")}</label>
        <Input id="ref" placeholder={t("bk.refPh")} value={reference} onChange={(event) => setReference(event.target.value)} />
        <label htmlFor="ref-email" className="sr-only">{t("bk.email")}</label>
        <Input id="ref-email" type="email" autoComplete="email" placeholder={t("bk.email")} value={email} onChange={(event) => setEmail(event.target.value)} />
        <Button type="submit" disabled={busy} className="sm:w-44">{busy ? <Spinner /> : <><Search size={16} /> {t("bk.find")}</>}</Button>
      </form>
      {error && <Alert className="mt-6">{error}</Alert>}
      {found && <div className="mt-6"><BookingCard booking={found} /></div>}

      {user && (
        <section className="mt-14">
          <h2 className="text-3xl">{t("bk.yours")}</h2>
          {mine.length ? <div className="mt-6 grid gap-5 md:grid-cols-2">{mine.map((booking) => <BookingCard key={booking.id} booking={booking} />)}</div>
            : <div className="mt-6"><EmptyState title={t("bk.none")} icon={<Ticket size={20} />}>{t("bk.none.x")}</EmptyState></div>}
        </section>
      )}
    </div>
  );
}

function BookingCard({ booking }: { booking: Booking }) {
  const { t } = useT();
  return (
    <article className="card p-6">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <p className="font-mono text-sm font-semibold">{booking.bookingReference}</p>
        <div className="flex gap-2"><Badge tone="lagoon">{booking.operationalStatus}</Badge><Badge tone={booking.balanceDueUsd > 0 ? "warn" : "ok"}>{booking.paymentStatus}</Badge></div>
      </div>
      <h3 className="mt-3 text-2xl">{booking.destinationsCsv.split(",").map((s) => s.trim()).join(" → ")}</h3>
      <p className="mt-1 text-sm text-ink-soft">{t("dd.nights", { n: booking.nights })} · {t("it.adults", { n: booking.adults })} · {booking.leadFullName}</p>
      <dl className="mt-5 grid grid-cols-3 gap-3 border-t border-line pt-4 text-sm">
        <div><dt className="text-ink-faint">{t("bk.total")}</dt><dd className="font-semibold">{money(booking.totalAmountUsd) || "$0"}</dd></div>
        <div><dt className="text-ink-faint">{t("bk.paid")}</dt><dd className="font-semibold">{money(booking.paidAmountUsd) || "$0"}</dd></div>
        <div><dt className="text-ink-faint">{t("bk.balance")}</dt><dd className="font-semibold">{money(booking.balanceDueUsd) || "$0"}</dd></div>
      </dl>
      {booking.vouchers.length > 0 && (
        <ul className="mt-4 space-y-2 text-sm">
          {booking.vouchers.map((voucher) => (
            <li key={voucher.id} className="flex justify-between gap-3 rounded-xl bg-mist px-3 py-2"><span>{voucher.itemTitle}</span><span className="font-mono text-xs">{voucher.voucherCode}</span></li>
          ))}
        </ul>
      )}
    </article>
  );
}
