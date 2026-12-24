import { AdminVerificationsPage } from "@/features/admin-verifications/admin-verifications-page";

export default async function AdminVerificationsRoute({
  searchParams,
}: {
  searchParams: Promise<{ documentError?: string }>;
}) {
  const params = await searchParams;
  return <AdminVerificationsPage documentError={params.documentError === "1"} />;
}
