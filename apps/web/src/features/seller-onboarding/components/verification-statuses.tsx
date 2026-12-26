"use client";

import { BadgeCheck, Building2, CalendarDays, CircleX, Clock3, FileBadge2, UserRound } from "lucide-react";
import { useLocale, useTranslations } from "next-intl";

import type { VerificationListResponse } from "@repo/contracts";
import { Badge } from "@/components/ui/badge";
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
    <Card className="overflow-hidden rounded-xl border-border/80 bg-card shadow-none">
      <CardHeader className="border-b border-border px-5 py-5 sm:px-7">
        <h2 className="flex items-center gap-2 font-heading text-xl font-medium tracking-tight">
          <span className="flex size-9 items-center justify-center rounded-xl bg-primary/10 text-primary">
            <FileBadge2 className="size-4" aria-hidden="true" />
          </span>
          {t("verificationTitle")}
        </h2>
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
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <h3 className="flex items-center gap-2 font-medium">
                      {item.verificationType === "IDENTITY" ? (
                        <UserRound className="size-4 text-muted-foreground" aria-hidden="true" />
                      ) : item.verificationType === "DEALER_BUSINESS" ? (
                        <Building2 className="size-4 text-muted-foreground" aria-hidden="true" />
                      ) : (
                        <BadgeCheck className="size-4 text-muted-foreground" aria-hidden="true" />
                      )}
                      {t(verificationTypeMessages[item.verificationType])}
                    </h3>
                    <Badge
                      variant={
                        item.status === "REJECTED"
                          ? "destructive"
                          : item.status === "VERIFIED"
                            ? "default"
                            : "secondary"
                      }
                      className="gap-1.5"
                    >
                      {item.status === "REJECTED" ? (
                        <CircleX className="size-3.5" aria-hidden="true" />
                      ) : item.status === "VERIFIED" ? (
                        <BadgeCheck className="size-3.5" aria-hidden="true" />
                      ) : (
                        <Clock3 className="size-3.5" aria-hidden="true" />
                      )}
                      {t(verificationStatusMessages[item.status])}
                    </Badge>
                  </div>
                  {item.submittedAt && (
                    <p className="flex items-center gap-1.5 text-xs text-muted-foreground">
                      <CalendarDays className="size-3.5" aria-hidden="true" />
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
