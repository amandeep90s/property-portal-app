import type { ProfileResponse } from "@repo/contracts";
import { unwrapApiAction } from "@/lib/api-action-result";

import {
  activateMyCapabilityAction,
  getMyProfileAction,
  removeMyCapabilityAction,
  saveMyProfileAction,
} from "./account-actions";

export const accountApi = {
  getMyProfile: async () => unwrapApiAction(await getMyProfileAction()),
  saveMyProfile: async (profile: ProfileResponse | null, input: unknown) =>
    unwrapApiAction(await saveMyProfileAction(input, profile === null)),
  activateCapability: async (capability: "OWNER" | "DEALER" | "SERVICE_PROVIDER") =>
    unwrapApiAction(await activateMyCapabilityAction({ capability })),
  removeCapability: async (capability: "OWNER" | "DEALER" | "SERVICE_PROVIDER") =>
    unwrapApiAction(await removeMyCapabilityAction({ capability })),
};
