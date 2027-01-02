import { AdminAuditLogsPage } from "@/features/admin-audit-logs/admin-audit-logs-page";
import { pageMetadata } from "@/lib/page-metadata";

export function generateMetadata() {
  return pageMetadata("adminAuditLogs", true);
}

export default function AdminAuditLogsRoute() {
  return <AdminAuditLogsPage />;
}
