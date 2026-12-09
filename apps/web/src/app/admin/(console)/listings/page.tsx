"use client";

import { useState } from "react";
import { useCatalog } from "@/components/admin/useCatalog";
import { AdminHeader, DataList, SearchBox, Switch, Tabs } from "@/components/admin/AdminUI";
import { DomainSelect } from "@/components/admin/DomainSelect";
import { Alert } from "@/components/ui/Feedback";

export default function AdminListings() {
  const catalog = useCatalog();
  const [tab, setTab] = useState<"listings" | "packages">("listings");
  const [query, setQuery] = useState("");
  const domains = catalog.data?.domains ?? [];
  const source = catalog.data?.[tab] ?? [];
  const rows = source.filter((item) => `${item.title} ${item.supplierName}`.toLowerCase().includes(query.toLowerCase()));

  return (
    <>
      <AdminHeader title="Listings & packages" description="Stays, food, tours and transport from suppliers, and packages from agencies."
        actions={<SearchBox value={query} onChange={setQuery} placeholder="Search by title or partner" />} />
      <Tabs value={tab} onChange={setTab} items={[
        { id: "listings", label: "Supplier listings", count: catalog.data?.listings.length },
        { id: "packages", label: "Agency packages", count: catalog.data?.packages.length },
      ]} />
      {catalog.error && <Alert className="mb-4">{catalog.error}</Alert>}
      {catalog.notice && <Alert tone={catalog.notice.tone} className="mb-4">{catalog.notice.text}</Alert>}
      <DataList loading={catalog.loading} rows={rows} rowKey={(row) => row.id} empty="Nothing matches."
        columns={[
          { header: tab === "listings" ? "Listing" : "Package", mobileLabel: false, cell: (row) => (
            <div><p className="font-semibold">{row.title}</p>
              <p className="text-xs text-ink-faint">{row.supplierName} · {tab === "listings" ? `${row.category} in ${row.destination}` : row.destinationsCsv}</p></div>) },
          { header: "Category", cell: (row) => <DomainSelect value={row.domainKey} domains={domains} onChange={(value) => catalog.setDomain(tab, row.id, value, row.domainKey)} /> },
          { header: "On website", className: "md:w-32", cell: (row) => <Switch checked={row.isVisible} label={`Show ${row.title}`} onChange={(value) => catalog.setVisible(tab, row.id, value)} /> },
        ]} />
    </>
  );
}
