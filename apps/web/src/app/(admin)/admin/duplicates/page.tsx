import { redirect } from "next/navigation";

export default function AdminDuplicatesRoute(): never {
  redirect("/admin/duplicates/candidates");
}
