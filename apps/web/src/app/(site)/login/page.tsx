import { LoginForm } from "@/features/auth/components/login-form";
import { pageMetadata } from "@/lib/page-metadata";

export function generateMetadata() {
  return pageMetadata("login", true);
}

export default function LoginPage() {
  return <LoginForm />;
}
