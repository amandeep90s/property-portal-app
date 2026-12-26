"use server";

import { runApiAction } from "@/lib/api-action-result";

import { getProfileAvatar, removeProfileAvatar, uploadProfileAvatar } from "./server-profile-avatar-api";

export async function getProfileAvatarAction() {
  return runApiAction(getProfileAvatar);
}

export async function uploadProfileAvatarAction(formData: FormData) {
  return runApiAction(() => uploadProfileAvatar(formData));
}

export async function removeProfileAvatarAction() {
  return runApiAction(removeProfileAvatar);
}
