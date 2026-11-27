export type BookingStatus = "Confirmed" | "Pending" | "Cancelled" | "Refunded";

interface StatusBadgeProps {
  status: BookingStatus | string;
}

const STATUS_STYLES: Record<string, string> = {
  Confirmed: "bg-[#b6fce1] text-[#0c0f12] border-[#123a4a]/30",
  Pending: "bg-[#f6ff52] text-[#0c0f12] border-[#0c0f12]/25",
  Cancelled: "bg-[#fee2e2] text-[#7f1d1d] border-[#991b1b]/30",
  Refunded: "bg-[#e2e8f0] text-[#123a4a] border-[#46636c]/30",
};

export function StatusBadge({ status }: StatusBadgeProps) {
  const style =
    STATUS_STYLES[status] ?? "bg-white text-[#123a4a] border-[#46636c]/30";

  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1 text-xs font-semibold tracking-wide ${style}`}
    >
      <span className="h-1.5 w-1.5 rounded-full bg-current" aria-hidden="true" />
      {status}
    </span>
  );
}