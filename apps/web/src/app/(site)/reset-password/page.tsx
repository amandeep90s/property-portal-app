import { ResetPasswordForm } from "@/features/auth/components/reset-password-form";
import { pageMetadata } from "@/lib/page-metadata";

type ResetPasswordPageProps = {
  searchParams: Promise<{ token?: string | string[] }>;
};

export function generateMetadata() {
  return pageMetadata("resetPassword", true);
}

export default async function ResetPasswordPage({ searchParams }: ResetPasswordPageProps) {
  const { token } = await searchParams;

  return <ResetPasswordForm token={Array.isArray(token) ? token[0] : token} />;
}
