"use client";

import type { ReactNode } from "react";
import { Search } from "lucide-react";
import { cx } from "@/lib/cx";
import { Skeleton } from "@/components/ui/Feedback";

export function AdminHeader({ title, description, actions }: { title: string; description?: string; actions?: ReactNode }) {
  return (
    <div className="mb-8 flex flex-col justify-between gap-4 md:flex-row md:items-end">
      <div>
        <h1 className="text-3xl md:text-4xl">{title}</h1>
        {description && <p className="mt-1.5 text-ink-soft">{description}</p>}
      </div>
      {actions && <div className="flex flex-wrap gap-2">{actions}</div>}
    </div>
  );
}

export function StatCard({ label, value, note, tone = "lagoon" }: { label: string; value: ReactNode; note?: string; tone?: "lagoon" | "clay" | "palm" | "warn" }) {
  const bar = { lagoon: "bg-lagoon", clay: "bg-clay", palm: "bg-palm", warn: "bg-warn" }[tone];
  return (
    <div className="card relative overflow-hidden p-5">
      <span className={cx("absolute inset-y-0 left-0 w-1", bar)} />
      <p className="text-sm font-semibold text-ink-soft">{label}</p>
      <p className="mt-1 font-display text-3xl">{value}</p>
      {note && <p className="mt-1 text-xs text-ink-faint">{note}</p>}
    </div>
  );
}

export function Switch({ checked, onChange, label, disabled }: { checked: boolean; onChange: (value: boolean) => void; label: string; disabled?: boolean }) {
  return (
    <button type="button" role="switch" aria-checked={checked} aria-label={label} disabled={disabled} onClick={() => onChange(!checked)}
      className={cx("relative inline-flex h-6 w-11 shrink-0 items-center rounded-full transition disabled:opacity-50",
        checked ? "bg-lagoon" : "bg-line")}>
      <span className={cx("inline-block size-5 rounded-full bg-white shadow transition", checked ? "translate-x-5.5" : "translate-x-0.5")} />
    </button>
  );
}

export function SearchBox({ value, onChange, placeholder }: { value: string; onChange: (value: string) => void; placeholder: string }) {
  return (
    <label className="relative block w-full md:w-72">
      <span className="sr-only">{placeholder}</span>
      <Search size={16} className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-ink-faint" />
      <input value={value} onChange={(event) => onChange(event.target.value)} placeholder={placeholder}
        className="w-full rounded-full border border-line bg-shell py-2.5 pl-10 pr-4 text-sm focus:border-lagoon focus:outline-none focus:ring-4 focus:ring-lagoon-soft" />
    </label>
  );
}

/** Responsive list: a table on desktop, stacked cards on phones. */
export function DataList<T>({ rows, columns, rowKey, loading, empty }: {
  rows: T[]; rowKey: (row: T) => string; loading?: boolean; empty?: ReactNode;
  columns: { header: string; cell: (row: T) => ReactNode; className?: string; mobileLabel?: boolean }[];
}) {
  if (loading) return <div className="space-y-3">{[0, 1, 2, 3].map((i) => <Skeleton key={i} className="h-16" />)}</div>;
  if (!rows.length) return <div className="card px-6 py-12 text-center text-ink-soft">{empty ?? "Nothing here yet."}</div>;
  return (
    <div className="card overflow-hidden">
      <table className="w-full text-left text-sm">
        <thead className="hidden bg-sand-soft text-xs uppercase tracking-[0.1em] text-ink-faint md:table-header-group">
          <tr>{columns.map((column) => <th key={column.header} scope="col" className={cx("px-5 py-3 font-semibold", column.className)}>{column.header}</th>)}</tr>
        </thead>
        <tbody className="divide-y divide-line">
          {rows.map((row) => (
            <tr key={rowKey(row)} className="flex flex-col gap-1.5 p-4 md:table-row md:p-0 hover:bg-mist/60">
              {columns.map((column) => (
                <td key={column.header} className={cx("md:px-5 md:py-3.5", column.className)}>
                  {column.mobileLabel !== false && <span className="mr-2 text-xs font-semibold uppercase tracking-[0.08em] text-ink-faint md:hidden">{column.header}</span>}
                  {column.cell(row)}
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

export function Tabs<T extends string>({ value, onChange, items }: { value: T; onChange: (value: T) => void; items: { id: T; label: string; count?: number }[] }) {
  return (
    <div className="no-scrollbar mb-6 flex gap-2 overflow-x-auto" role="tablist">
      {items.map((item) => (
        <button key={item.id} role="tab" aria-selected={value === item.id} onClick={() => onChange(item.id)}
          className={cx("shrink-0 rounded-full px-4 py-2 text-sm font-semibold transition",
            value === item.id ? "bg-lagoon text-white" : "bg-shell text-ink-soft ring-1 ring-line hover:text-lagoon")}>
          {item.label}{item.count != null && <span className="ml-1.5 opacity-70">{item.count}</span>}
        </button>
      ))}
    </div>
  );
}

export function Drawer({ open, onClose, title, children }: { open: boolean; onClose: () => void; title: string; children: ReactNode }) {
  if (!open) return null;
  return (
    <div className="fixed inset-0 z-[60] flex justify-end" role="dialog" aria-modal="true" aria-label={title}>
      <button className="absolute inset-0 bg-[#1d3836]/40 backdrop-blur-[2px]" aria-label="Close" onClick={onClose} />
      <div className="relative h-full w-full max-w-lg overflow-y-auto bg-mist p-6 shadow-2xl md:p-8">
        <div className="mb-6 flex items-center justify-between">
          <h2 className="text-2xl">{title}</h2>
          <button onClick={onClose} className="rounded-full px-3 py-1.5 text-sm font-semibold text-ink-soft hover:bg-shell">Close</button>
        </div>
        {children}
      </div>
    </div>
  );
}
