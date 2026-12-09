"use client";

import { useLocale, useTranslations } from "next-intl";
import type { VerificationListResponse } from "@repo/contracts";
import { Card, CardContent, CardDescription, CardHeader } from "@/components/ui/card";

type Verification = VerificationListResponse["items"][number];

const verificationTypeMessages = {
  IDENTITY: "verificationTypes.IDENTITY",
  DEALER_BUSINESS: "verificationTypes.DEALER_BUSINESS",
  RERA_AGENT_REGISTRATION: "verificationTypes.RERA_AGENT_REGISTRATION",
} as const;

const verificationStatusMessages = {
  NOT_SUBMITTED: "verificationStatuses.NOT_SUBMITTED",
  PENDING: "verificationStatuses.PENDING",
  UNDER_REVIEW: "verificationStatuses.UNDER_REVIEW",
  VERIFIED: "verificationStatuses.VERIFIED",
  REJECTED: "verificationStatuses.REJECTED",
  EXPIRED: "verificationStatuses.EXPIRED",
} as const;

export function VerificationStatuses({ items }: { items: Verification[] }) {
  const t = useTranslations("SellerOnboarding");
  const locale = useLocale();
  const orderedTypes: Verification["verificationType"][] = ["IDENTITY", "DEALER_BUSINESS", "RERA_AGENT_REGISTRATION"];

  return (
    <Card className="overflow-hidden rounded-xl border-border shadow-none">
      <CardHeader className="border-b border-border px-5 py-5 sm:px-7">
        <h2 className="text-lg font-semibold tracking-tight">{t("verificationTitle")}</h2>
        <CardDescription>{t("verificationDescription")}</CardDescription>
      </CardHeader>
      <CardContent className="space-y-4 px-5 py-5 sm:px-7 sm:py-6">
        {items.length === 0 ? (
          <p className="text-sm leading-6 text-muted-foreground">{t("noVerifications")}</p>
        ) : (
          orderedTypes.map((type) =>
            items
              .filter((item) => item.verificationType === type)
              .map((item) => (
                <article key={item.id} className="space-y-2 border-b border-border pb-4 last:border-0 last:pb-0">
                  <div className="flex flex-wrap items-baseline justify-between gap-2">
                    <h3 className="font-medium">{t(verificationTypeMessages[item.verificationType])}</h3>
                    <span className="text-sm text-muted-foreground">{t(verificationStatusMessages[item.status])}</span>
                  </div>
                  {item.submittedAt && (
                    <p className="text-xs text-muted-foreground">
                      {t("submittedOn", {
                        date: new Date(item.submittedAt).toLocaleDateString(locale),
                      })}
                    </p>
                  )}
                  {item.rejectionReason && (
                    <p className="text-sm leading-6 text-muted-foreground">
                      {t("rejectionReason", { reason: item.rejectionReason })}
                    </p>
                  )}
                </article>
              )),
          )
        )}
      </CardContent>
    </Card>
  );
}
