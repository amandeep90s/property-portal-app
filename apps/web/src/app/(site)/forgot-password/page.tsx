import { ForgotPasswordForm } from "@/features/auth/components/forgot-password-form";
import { pageMetadata } from "@/lib/page-metadata";

export function generateMetadata() {
  return pageMetadata("forgotPassword", true);
}

export default function ForgotPasswordPage() {
  return <ForgotPasswordForm />;
}
