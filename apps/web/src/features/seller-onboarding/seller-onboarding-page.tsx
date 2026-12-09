"use client";

import Link from "next/link";
import type { ReactNode } from "react";
import { useQuery } from "@tanstack/react-query";
import { useTranslations } from "next-intl";
import { ArrowLeft, CircleUserRound, TriangleAlert } from "lucide-react";
import { ApiClientError } from "@repo/api-client";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Button, buttonVariants } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { accountApi } from "@/features/account/lib/account-api";
import { authApi } from "@/features/auth/lib/auth-api";
import { PhoneVerification } from "./components/phone-verification";
import { VerificationStatuses } from "./components/verification-statuses";
import { sellerOnboardingApi } from "./lib/seller-onboarding-api";

export function SellerOnboardingPage() {
  const t = useTranslations("SellerOnboarding");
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
  const hasSellerCapability = profileQuery.data?.capabilities.some(
    (capability) => capability === "OWNER" || capability === "DEALER",
  );
  const verificationQuery = useQuery({
    queryKey: ["seller-verifications"],
    queryFn: sellerOnboardingApi.getMyVerifications,
    enabled: Boolean(sessionQuery.data && hasSellerCapability),
    retry: false,
  });

  if (sessionQuery.isPending || (sessionQuery.data && profileQuery.isPending)) {
    return (
      <SellerOnboardingFrame>
        <div role="status" aria-label={t("loading")} className="space-y-5">
          <Skeleton className="h-12 w-2/3" />
          <Skeleton className="h-64 w-full rounded-xl" />
          <Skeleton className="h-56 w-full rounded-xl" />
        </div>
      </SellerOnboardingFrame>
    );
  }

  if (!sessionQuery.data) {
    const needsSignIn = sessionQuery.error instanceof ApiClientError && sessionQuery.error.status === 401;
    return (
      <SellerOnboardingFrame>
        <Card className="mx-auto max-w-xl border-border shadow-none">
          <CardContent className="flex flex-col items-center gap-4 px-6 py-10 text-center sm:px-10">
            <CircleUserRound className="size-6 text-muted-foreground" aria-hidden="true" />
            <div className="space-y-2">
              <h1 className="text-2xl font-semibold tracking-tight">
                {t(needsSignIn ? "signInTitle" : "loadFailedTitle")}
              </h1>
              <p className="text-sm leading-6 text-muted-foreground">
                {t(needsSignIn ? "signInDescription" : "requestFailed")}
              </p>
            </div>
            {needsSignIn ? (
              <Link href="/login" className={buttonVariants({ size: "lg" })}>
                {t("signIn")}
              </Link>
            ) : (
              <Button type="button" size="lg" onClick={() => void sessionQuery.refetch()}>
                {t("retry")}
              </Button>
            )}
          </CardContent>
        </Card>
      </SellerOnboardingFrame>
    );
  }

  if (profileQuery.isError) {
    return (
      <SellerOnboardingFrame>
        <RequestError onRetry={() => void profileQuery.refetch()} message={t("requestFailed")} />
      </SellerOnboardingFrame>
    );
  }

  if (!hasSellerCapability) {
    return (
      <SellerOnboardingFrame>
        <Card className="mx-auto max-w-2xl border-border shadow-none">
          <CardContent className="space-y-4 p-6 sm:p-8">
            <h1 className="text-2xl font-semibold tracking-tight">{t("sellerCapabilityRequiredTitle")}</h1>
            <p className="text-sm leading-6 text-muted-foreground">{t("sellerCapabilityRequiredDescription")}</p>
            <Link href="/account" className={buttonVariants({ size: "lg" })}>
              {t("manageAccount")}
            </Link>
          </CardContent>
        </Card>
      </SellerOnboardingFrame>
    );
  }

  return (
    <SellerOnboardingFrame>
      <header className="space-y-3 border-b border-border pb-7">
        <p className="text-xs font-semibold tracking-[0.12em] text-muted-foreground uppercase">{t("eyebrow")}</p>
        <h1 className="text-3xl font-semibold tracking-tight sm:text-4xl">{t("title")}</h1>
        <p className="max-w-3xl text-sm leading-6 text-muted-foreground">{t("description")}</p>
        <Link href="/seller/listings" className={buttonVariants({ variant: "outline", className: "w-fit" })}>
          {t("manageListings")}
        </Link>
      </header>
      <div className="grid items-start gap-6 xl:grid-cols-[minmax(0,1.1fr)_minmax(20rem,0.9fr)]">
        <PhoneVerification />
        {verificationQuery.isPending ? (
          <div role="status" aria-label={t("loading")} className="space-y-4">
            <Skeleton className="h-10 w-2/3" />
            <Skeleton className="h-40 w-full rounded-xl" />
          </div>
        ) : verificationQuery.isError ? (
          <RequestError onRetry={() => void verificationQuery.refetch()} message={t("requestFailed")} />
        ) : (
          <VerificationStatuses items={verificationQuery.data.items} />
        )}
      </div>
      <Alert>
        <TriangleAlert aria-hidden="true" />
        <AlertDescription>{t("evidenceUnavailable")}</AlertDescription>
      </Alert>
    </SellerOnboardingFrame>
  );
}

function RequestError({ onRetry, message }: { onRetry: () => void; message: string }) {
  const t = useTranslations("SellerOnboarding");
  return (
    <Alert variant="destructive">
      <TriangleAlert aria-hidden="true" />
      <AlertDescription className="flex flex-wrap items-center justify-between gap-3">
        <span>{message}</span>
        <Button type="button" variant="outline" size="sm" onClick={onRetry}>
          {t("retry")}
        </Button>
      </AlertDescription>
    </Alert>
  );
}

function SellerOnboardingFrame({ children }: { children: ReactNode }) {
  const t = useTranslations("SellerOnboarding");
  return (
    <main className="min-h-[calc(100svh-4.5rem)] bg-background">
      <div className="mx-auto flex max-w-7xl flex-col gap-7 px-4 py-8 sm:px-6 sm:py-10 lg:px-8">
        <Link href="/account" className={buttonVariants({ variant: "ghost", className: "w-fit px-2" })}>
          <ArrowLeft aria-hidden="true" />
          {t("backToAccount")}
        </Link>
        {children}
      </div>
    </main>
  );
}
