"use client";

import { ChangePasswordPage } from "@/features/account/change-password-page";
import { adminAuthApi } from "@/features/admin-auth/lib/admin-auth-api";

export default function AdminChangePasswordRoute() {
  return <ChangePasswordPage changePassword={adminAuthApi.changePassword} backHref="/admin/profile" admin />;
}
