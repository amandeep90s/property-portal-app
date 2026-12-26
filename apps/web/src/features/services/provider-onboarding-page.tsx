"use client";

import { useQuery } from "@tanstack/react-query";
import { AlertCircle, BriefcaseBusiness } from "lucide-react";
import Link from "next/link";
import { useLocale, useTranslations } from "next-intl";
import type { ReactNode } from "react";

import { ApiClientError } from "@repo/api-client";
import type { VerificationListResponse } from "@repo/contracts";
import { WorkspacePage } from "@/components/layout/workspace-page";
import { WorkspacePageHeader } from "@/components/layout/workspace-page-header";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Button, buttonVariants } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { phoneVerificationApi } from "@/features/account/lib/phone-verification-api";
import { useAccountProfileQuery } from "@/features/account/lib/use-account-profile-query";
import { useAuthSessionQuery } from "@/features/auth/lib/use-auth-session-query";
import { IdentityDocumentPanel } from "@/features/seller-onboarding/components/identity-document-panel";
import { sellerOnboardingApi } from "@/features/seller-onboarding/lib/seller-onboarding-api";

import { hasCurrentVerifiedIdentity } from "./lib/provider-verification";

type Verification = VerificationListResponse["items"][number];

const verificationStatusMessages = {
  NOT_SUBMITTED: "verificationStatuses.NOT_SUBMITTED",
  PENDING: "verificationStatuses.PENDING",
  UNDER_REVIEW: "verificationStatuses.UNDER_REVIEW",
  VERIFIED: "verificationStatuses.VERIFIED",
  REJECTED: "verificationStatuses.REJECTED",
  EXPIRED: "verificationStatuses.EXPIRED",
} as const;

export function ProviderOnboardingPage() {
  const t = useTranslations("ProviderOnboarding");
  const locale = useLocale();
  const sessionQuery = useAuthSessionQuery();
  const profileQuery = useAccountProfileQuery({ enabled: Boolean(sessionQuery.data) });
  const hasProviderCapability = profileQuery.data?.capabilities.includes("SERVICE_PROVIDER") ?? false;
  const verificationQuery = useQuery({
    queryKey: ["provider-onboarding-verifications"],
    queryFn: sellerOnboardingApi.getMyVerifications,
    enabled: Boolean(sessionQuery.data && hasProviderCapability),
    retry: false,
  });
  const phoneVerificationQuery = useQuery({
    queryKey: ["phone-verification-status"],
    queryFn: phoneVerificationApi.getStatus,
    enabled: Boolean(sessionQuery.data && hasProviderCapability),
    retry: false,
  });
  const signedOut = sessionQuery.error instanceof ApiClientError && sessionQuery.error.status === 401;

  if (sessionQuery.isPending || (sessionQuery.data && profileQuery.isPending)) {
    return (
      <ProviderOnboardingFrame>
        <div role="status" aria-label={t("loading")} className="space-y-5">
          <Skeleton className="h-12 w-2/3" />
          <Skeleton className="h-48 w-full rounded-xl" />
          <Skeleton className="h-32 w-full rounded-xl" />
        </div>
      </ProviderOnboardingFrame>
    );
  }

  if (sessionQuery.isError && !signedOut) {
    return (
      <ProviderOnboardingFrame>
        <RequestError onRetry={() => void sessionQuery.refetch()} message={t("requestFailed")} />
      </ProviderOnboardingFrame>
    );
  }

  if (!sessionQuery.data) {
    return (
      <ProviderOnboardingFrame>
        <StateCard
          title={t("signInTitle")}
          description={t("signInDescription")}
          action={
            <Link href="/login" className={buttonVariants({ size: "lg" })}>
              {t("signIn")}
            </Link>
          }
        />
      </ProviderOnboardingFrame>
    );
  }

  if (profileQuery.isError) {
    return (
      <ProviderOnboardingFrame>
        <RequestError onRetry={() => void profileQuery.refetch()} message={t("requestFailed")} />
      </ProviderOnboardingFrame>
    );
  }

  if (!profileQuery.data) {
    return (
      <ProviderOnboardingFrame>
        <StateCard
          title={t("profileRequiredTitle")}
          description={t("profileRequiredDescription")}
          action={
            <Link href="/account" className={buttonVariants({ size: "lg" })}>
              {t("manageAccount")}
            </Link>
          }
        />
      </ProviderOnboardingFrame>
    );
  }

  if (!hasProviderCapability) {
    return (
      <ProviderOnboardingFrame>
        <StateCard
          title={t("providerCapabilityRequiredTitle")}
          description={t("providerCapabilityRequiredDescription")}
          action={
            <Link href="/account" className={buttonVariants({ size: "lg" })}>
              {t("manageAccount")}
            </Link>
          }
        />
      </ProviderOnboardingFrame>
    );
  }

  return (
    <ProviderOnboardingFrame>
      <WorkspacePageHeader
        title={t("title")}
        description={t("description")}
        eyebrow={
          <>
            <BriefcaseBusiness className="size-4 text-primary" aria-hidden="true" />
            {t("eyebrow")}
          </>
        }
      />

      {verificationQuery.isPending ? (
        <div role="status" aria-label={t("loading")} className="space-y-4">
          <Skeleton className="h-10 w-2/3" />
          <Skeleton className="h-40 w-full rounded-xl" />
        </div>
      ) : verificationQuery.isError ? (
        <RequestError onRetry={() => void verificationQuery.refetch()} message={t("requestFailed")} />
      ) : (
        <>
          <IdentityVerificationCard items={verificationQuery.data.items} locale={locale} />
          {phoneVerificationQuery.isPending ? (
            <div role="status" aria-label={t("loading")} className="space-y-4">
              <Skeleton className="h-40 w-full rounded-xl" />
            </div>
          ) : phoneVerificationQuery.isError ? (
            <RequestError onRetry={() => void phoneVerificationQuery.refetch()} message={t("requestFailed")} />
          ) : (
            <IdentityDocumentPanel
              items={verificationQuery.data.items}
              phoneVerified={phoneVerificationQuery.data.status === "VERIFIED"}
            />
          )}
          <ProviderNextStep identityReady={hasCurrentVerifiedIdentity(verificationQuery.data.items)} />
        </>
      )}
    </ProviderOnboardingFrame>
  );
}

function ProviderNextStep({ identityReady }: { identityReady: boolean }) {
  const t = useTranslations("ProviderOnboarding");

  return (
    <Card className="border-border shadow-none">
      <CardHeader>
        <h2 className="text-lg font-semibold tracking-tight">{t("nextStepTitle")}</h2>
        <CardDescription>
          {t(identityReady ? "identityReadyDescription" : "identityRequiredDescription")}
        </CardDescription>
      </CardHeader>
      <CardContent>
        <Link href="/provider/services" className={buttonVariants({ size: "lg" })}>
          {t("manageServices")}
        </Link>
      </CardContent>
    </Card>
  );
}

function IdentityVerificationCard({ items, locale }: { items: Verification[]; locale: string }) {
  const t = useTranslations("ProviderOnboarding");
  const identityItems = items.filter((item) => item.verificationType === "IDENTITY");

  return (
    <Card className="overflow-hidden rounded-xl border-border shadow-none">
      <CardHeader className="border-b border-border px-5 py-5 sm:px-7">
        <h2 className="text-lg font-semibold tracking-tight">{t("verificationTitle")}</h2>
        <CardDescription>{t("verificationDescription")}</CardDescription>
      </CardHeader>
      <CardContent className="space-y-4 px-5 py-5 sm:px-7 sm:py-6">
        {identityItems.length === 0 ? (
          <p className="text-sm leading-6 text-muted-foreground">{t("noIdentityRecords")}</p>
        ) : (
          identityItems.map((item) => (
            <article key={item.id} className="space-y-2 border-b border-border pb-4 last:border-0 last:pb-0">
              <p className="font-medium">{t("identity")}</p>
              <p className="text-sm text-muted-foreground">{t(verificationStatusMessages[item.status])}</p>
              {item.submittedAt && (
                <p className="text-xs text-muted-foreground">
                  {t("submittedOn", {
                    date: new Intl.DateTimeFormat(locale, { dateStyle: "medium", timeZone: "UTC" }).format(
                      new Date(item.submittedAt),
                    ),
                  })}
                </p>
              )}
              {item.rejectionReason && (
                <p className="text-sm leading-6 text-muted-foreground">
                  {t("rejectionReason", { reason: item.rejectionReason })}
                </p>
              )}
            </article>
          ))
        )}
      </CardContent>
    </Card>
  );
}

function RequestError({ onRetry, message }: { onRetry: () => void; message: string }) {
  const t = useTranslations("ProviderOnboarding");

  return (
    <Alert variant="destructive">
      <AlertCircle aria-hidden="true" />
      <AlertTitle>{t("loadFailedTitle")}</AlertTitle>
      <AlertDescription className="flex flex-wrap items-center justify-between gap-3">
        <span>{message}</span>
        <Button type="button" variant="outline" size="sm" onClick={onRetry}>
          {t("retry")}
        </Button>
      </AlertDescription>
    </Alert>
  );
}

function StateCard({ title, description, action }: { title: string; description: string; action: ReactNode }) {
  return (
    <Card className="w-full border-border shadow-none">
      <CardHeader>
        <h1 className="text-2xl font-semibold tracking-tight">{title}</h1>
        <CardDescription>{description}</CardDescription>
      </CardHeader>
      <CardContent>{action}</CardContent>
    </Card>
  );
}

function ProviderOnboardingFrame({ children }: { children: ReactNode }) {
  return <WorkspacePage>{children}</WorkspacePage>;
}
