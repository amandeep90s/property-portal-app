import { RegisterForm } from "@/features/auth/components/register-form";
import { pageMetadata } from "@/lib/page-metadata";

export function generateMetadata() {
  return pageMetadata("register", true);
}

export default function RegisterPage() {
  return <RegisterForm />;
}
