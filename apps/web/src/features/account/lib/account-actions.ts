"use server";

import { cookies } from "next/headers";
import { activateCapabilitySchema, createProfileSchema, updateProfileSchema } from "@repo/contracts";
import { runApiAction } from "@/lib/api-action-result";
import { localeCookie } from "@/i18n/locales";
import { activateMyCapability, createMyProfile, getMyProfile, updateMyProfile } from "./server-account-api";

export async function getMyProfileAction() {
  return runApiAction(getMyProfile);
}

export async function saveMyProfileAction(input: unknown, isNewProfile: boolean) {
  return runApiAction(async () => {
    const profile = isNewProfile
      ? await createMyProfile(createProfileSchema.parse(input))
      : await updateMyProfile(updateProfileSchema.parse(input));
    const locale = profile.preferredLanguage.toLowerCase();
    (await cookies()).set(localeCookie, locale, {
      path: "/",
      sameSite: "lax",
      maxAge: 60 * 60 * 24 * 365,
    });
    return profile;
  });
}

export async function activateMyCapabilityAction(input: unknown) {
  return runApiAction(() => activateMyCapability(activateCapabilitySchema.parse(input)));
}
