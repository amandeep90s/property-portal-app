"use client";

import { ChangePasswordPage } from "@/features/account/change-password-page";
import { adminAuthApi } from "@/features/admin-auth/lib/admin-auth-api";

export function AdminChangePasswordPage() {
  return <ChangePasswordPage changePassword={adminAuthApi.changePassword} backHref="/admin/profile" admin />;
}
