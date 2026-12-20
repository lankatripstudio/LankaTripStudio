"use client";

import { useState } from "react";
import { fetchAuditLogs } from "@/lib/adminFinanceApi";
import { useLoad } from "@/components/admin/useLoad";
import { AdminHeader, DataList, SearchBox } from "@/components/admin/AdminUI";
import { Alert, Badge } from "@/components/ui/Feedback";

export default function AdminAudit() {
  const logs = useLoad(() => fetchAuditLogs(200));
  const [query, setQuery] = useState("");
  const rows = (logs.data ?? []).filter((item) => `${item.action} ${item.entityName} ${item.actorRole}`.toLowerCase().includes(query.toLowerCase()));
  return (
    <>
      <AdminHeader title="Change history" description="Every important change, who made it and when. This record cannot be edited." actions={<SearchBox value={query} onChange={setQuery} placeholder="Search actions" />} />
      {logs.error && <Alert className="mb-4">{logs.error}</Alert>}
      <DataList loading={logs.loading} rows={rows} rowKey={(row) => row.id} empty="No changes recorded."
        columns={[
          { header: "When", cell: (row) => <span className="text-sm">{new Date(row.timestampUtc).toLocaleString("en-GB")}</span> },
          { header: "Action", mobileLabel: false, cell: (row) => <div><p className="font-semibold">{row.action.replace(/_/g, " ")}</p><p className="text-xs text-ink-faint">{row.entityName} · {row.entityId.slice(0, 8)}</p></div> },
          { header: "By", cell: (row) => <Badge tone="lagoon">{row.actorRole}</Badge> },
          { header: "Source", cell: (row) => <span className="text-sm text-ink-soft">{row.source}</span> },
        ]} />
    </>
  );
}
