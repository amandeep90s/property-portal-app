import { redirect } from "next/navigation";

export default function AdminModerationRoute(): never {
  redirect("/admin/moderation/reports");
}
