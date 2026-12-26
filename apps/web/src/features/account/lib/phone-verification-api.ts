import type { PhoneVerificationHistoryQuery, SubmitManualPhoneVerification } from "@repo/contracts";
import { unwrapApiAction } from "@/lib/api-action-result";

import {
  cancelPhoneVerificationAction,
  getPhoneVerificationHistoryAction,
  getPhoneVerificationStatusAction,
  submitPhoneVerificationAction,
} from "./phone-verification-actions";

export const phoneVerificationApi = {
  getStatus: async () => unwrapApiAction(await getPhoneVerificationStatusAction()),
  getHistory: async (query: PhoneVerificationHistoryQuery) =>
    unwrapApiAction(await getPhoneVerificationHistoryAction(query)),
  submit: async (input: SubmitManualPhoneVerification) => unwrapApiAction(await submitPhoneVerificationAction(input)),
  cancel: async () => unwrapApiAction(await cancelPhoneVerificationAction()),
};
