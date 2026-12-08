import { VerifyEmailForm } from "@/features/auth/components/verify-email-form";

type VerifyEmailPageProps = {
  searchParams: Promise<{ token?: string | string[] }>;
};

export default async function VerifyEmailPage({ searchParams }: VerifyEmailPageProps) {
  const { token } = await searchParams;

  return <VerifyEmailForm token={Array.isArray(token) ? token[0] : token} />;
}
