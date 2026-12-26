import "server-only";

import { MAX_AVATAR_BYTES, profileAvatarResponseSchema } from "@repo/contracts";
import { apiClient } from "@/lib/server-api-client";

export function getProfileAvatar() {
  return apiClient.request("profiles/me/avatar", profileAvatarResponseSchema, { cache: "no-store" });
}

export function uploadProfileAvatar(formData: FormData) {
  const file = formData.get("file");
  if (
    !(file instanceof File) ||
    file.size < 1 ||
    file.size > MAX_AVATAR_BYTES ||
    !["image/jpeg", "image/png", "image/webp"].includes(file.type)
  ) {
    throw new Error("Choose a JPEG, PNG or WebP image no larger than 1 MB.");
  }
  const body = new FormData();
  body.set("file", file);
  return apiClient.request("profiles/me/avatar", profileAvatarResponseSchema, { method: "POST", body });
}

export function removeProfileAvatar() {
  return apiClient.request("profiles/me/avatar", profileAvatarResponseSchema, { method: "DELETE" });
}
