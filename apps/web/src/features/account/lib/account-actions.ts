"use server";

import {
  activateCapabilitySchema,
  createProfileSchema,
  removeCapabilitySchema,
  updateProfileSchema,
} from "@repo/contracts";
import { setLocaleCookie } from "@/i18n/locale-cookie";
import { runApiAction } from "@/lib/api-action-result";

import {
  activateMyCapability,
  createMyProfile,
  getMyProfile,
  removeMyCapability,
  updateMyProfile,
} from "./server-account-api";

export async function getMyProfileAction() {
  return runApiAction(getMyProfile);
}

export async function saveMyProfileAction(input: unknown, isNewProfile: boolean) {
  return runApiAction(async () => {
    const profile = isNewProfile
      ? await createMyProfile(createProfileSchema.parse(input))
      : await updateMyProfile(updateProfileSchema.parse(input));
    await setLocaleCookie(profile.preferredLanguage.toLowerCase());
    return profile;
  });
}

export async function activateMyCapabilityAction(input: unknown) {
  return runApiAction(() => activateMyCapability(activateCapabilitySchema.parse(input)));
}

export async function removeMyCapabilityAction(input: unknown) {
  return runApiAction(() => removeMyCapability(removeCapabilitySchema.parse(input)));
}
