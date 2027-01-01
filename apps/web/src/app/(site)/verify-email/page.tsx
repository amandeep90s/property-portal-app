import { VerifyEmailForm } from "@/features/auth/components/verify-email-form";
import { pageMetadata } from "@/lib/page-metadata";

type VerifyEmailPageProps = {
  searchParams: Promise<{ token?: string | string[] }>;
};

export function generateMetadata() {
  return pageMetadata("verifyEmail", true);
}

export default async function VerifyEmailPage({ searchParams }: VerifyEmailPageProps) {
  const { token } = await searchParams;

  return <VerifyEmailForm token={Array.isArray(token) ? token[0] : token} />;
}
