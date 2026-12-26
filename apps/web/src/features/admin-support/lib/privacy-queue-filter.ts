import { privacyRequestStatusSchema } from "@repo/contracts";

export function parsePrivacyQueueFilter(value: string) {
  const parsed = privacyRequestStatusSchema.safeParse(value);
  return parsed.success ? parsed.data : ("ALL" as const);
}
