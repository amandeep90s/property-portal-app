"use client";

import { ApiClientError } from "@repo/api-client";
import type { VerificationListResponse } from "@repo/contracts";
import { useQuery } from "@tanstack/react-query";
import { AlertCircle, ArrowLeft, BriefcaseBusiness, TriangleAlert } from "lucide-react";
import { useLocale, useTranslations } from "next-intl";
import Link from "next/link";
import type { ReactNode } from "react";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Button, buttonVariants } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { accountApi } from "@/features/account/lib/account-api";
import { authApi } from "@/features/auth/lib/auth-api";
import { sellerOnboardingApi } from "@/features/seller-onboarding/lib/seller-onboarding-api";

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
  const sessionQuery = useQuery({
    queryKey: ["auth-session"],
    queryFn: authApi.getSession,
    retry: false,
  });
  const profileQuery = useQuery({
    queryKey: ["account-profile"],
    queryFn: async () => {
      try {
        return await accountApi.getMyProfile();
      } catch (error) {
        if (error instanceof ApiClientError && error.status === 404) return null;
        throw error;
      }
    },
    enabled: Boolean(sessionQuery.data),
    retry: false,
  });
  const hasProviderCapability = profileQuery.data?.capabilities.includes("SERVICE_PROVIDER") ?? false;
  const verificationQuery = useQuery({
    queryKey: ["provider-onboarding-verifications"],
    queryFn: sellerOnboardingApi.getMyVerifications,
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
      <header className="space-y-3 border-b border-border pb-7">
        <p className="text-xs font-semibold tracking-[0.12em] text-muted-foreground uppercase">{t("eyebrow")}</p>
        <h1 className="flex items-center gap-3 text-3xl font-semibold tracking-tight sm:text-4xl">
          <BriefcaseBusiness className="size-7 text-primary" aria-hidden="true" />
          {t("title")}
        </h1>
        <p className="max-w-3xl text-sm leading-6 text-muted-foreground">{t("description")}</p>
        <Link href="/provider/services" className={buttonVariants({ variant: "outline", className: "w-fit" })}>
          {t("manageServices")}
        </Link>
      </header>

      {verificationQuery.isPending ? (
        <div role="status" aria-label={t("loading")} className="space-y-4">
          <Skeleton className="h-10 w-2/3" />
          <Skeleton className="h-40 w-full rounded-xl" />
        </div>
      ) : verificationQuery.isError ? (
        <RequestError onRetry={() => void verificationQuery.refetch()} message={t("requestFailed")} />
      ) : (
        <IdentityVerificationCard items={verificationQuery.data.items} locale={locale} />
      )}

      <Alert>
        <TriangleAlert aria-hidden="true" />
        <AlertTitle>{t("evidenceUnavailableTitle")}</AlertTitle>
        <AlertDescription>{t("evidenceUnavailableDescription")}</AlertDescription>
      </Alert>
    </ProviderOnboardingFrame>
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
    <Card className="mx-auto max-w-2xl border-border shadow-none">
      <CardHeader>
        <h1 className="text-2xl font-semibold tracking-tight">{title}</h1>
        <CardDescription>{description}</CardDescription>
      </CardHeader>
      <CardContent>{action}</CardContent>
    </Card>
  );
}

function ProviderOnboardingFrame({ children }: { children: ReactNode }) {
  const t = useTranslations("ProviderOnboarding");

  return (
    <main className="min-h-[calc(100svh-4.5rem)] bg-background">
      <div className="flex w-full flex-col gap-7 px-4 py-8 sm:px-6 sm:py-10 lg:px-8">
        <Link href="/dashboard" className={buttonVariants({ variant: "ghost", className: "w-fit px-2" })}>
          <ArrowLeft aria-hidden="true" />
          {t("backToDashboard")}
        </Link>
        {children}
      </div>
    </main>
  );
}
