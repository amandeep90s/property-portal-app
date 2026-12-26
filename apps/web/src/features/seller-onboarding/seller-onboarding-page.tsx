"use client";

import { useQuery } from "@tanstack/react-query";
import {
  ArrowRight,
  BadgeCheck,
  CircleAlert,
  CircleUserRound,
  ClipboardList,
  Clock3,
  FileText,
  Phone,
  TriangleAlert,
} from "lucide-react";
import Link from "next/link";
import { useTranslations } from "next-intl";
import type { ReactNode } from "react";

import { ApiClientError } from "@repo/api-client";
import { WorkspacePage } from "@/components/layout/workspace-page";
import { WorkspacePageHeader } from "@/components/layout/workspace-page-header";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Button, buttonVariants } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { phoneVerificationApi } from "@/features/account/lib/phone-verification-api";
import { useAccountProfileQuery } from "@/features/account/lib/use-account-profile-query";
import { useAuthSessionQuery } from "@/features/auth/lib/use-auth-session-query";
import { SellerSectionNav } from "@/features/seller-workspace/components/seller-section-nav";

import { IdentityDocumentPanel } from "./components/identity-document-panel";
import { VerificationStatuses } from "./components/verification-statuses";
import { sellerOnboardingApi } from "./lib/seller-onboarding-api";

export function SellerOnboardingPage() {
  const t = useTranslations("SellerOnboarding");
  const navT = useTranslations("ProtectedNav");
  const workspaceT = useTranslations("SellerWorkspace");
  const sessionQuery = useAuthSessionQuery();
  const profileQuery = useAccountProfileQuery({ enabled: Boolean(sessionQuery.data) });
  const hasSellerCapability = profileQuery.data?.capabilities.some(
    (capability) => capability === "OWNER" || capability === "DEALER",
  );
  const verificationQuery = useQuery({
    queryKey: ["seller-verifications"],
    queryFn: sellerOnboardingApi.getMyVerifications,
    enabled: Boolean(sessionQuery.data && hasSellerCapability),
    retry: false,
  });
  const phoneVerificationQuery = useQuery({
    queryKey: ["phone-verification-status"],
    queryFn: phoneVerificationApi.getStatus,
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
        <Card className="mx-auto max-w-xl rounded-xl border-border/80 bg-card shadow-none">
          <CardContent className="flex flex-col items-center gap-4 px-6 py-10 text-center sm:px-10">
            <CircleUserRound className="size-6 text-muted-foreground" aria-hidden="true" />
            <div className="space-y-2">
              <h1 className="font-heading text-3xl font-medium tracking-tight">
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
        <Card className="mx-auto max-w-2xl rounded-xl border-border/80 bg-card shadow-none">
          <CardContent className="space-y-4 p-6 sm:p-8">
            <h1 className="font-heading text-3xl font-medium tracking-tight">{t("sellerCapabilityRequiredTitle")}</h1>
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
      <WorkspacePageHeader title={t("title")} description={t("description")} eyebrow={t("eyebrow")} />
      <SellerSectionNav
        label={workspaceT("navigationLabel")}
        activeKey="ONBOARDING"
        items={[
          { key: "ONBOARDING", href: "/seller/onboarding", label: navT("sellerOnboarding"), icon: ClipboardList },
          { key: "DRAFTS", href: "/seller/listings/drafts", label: workspaceT("propertyDrafts"), icon: FileText },
          { key: "IN_REVIEW", href: "/seller/listings/in-review", label: workspaceT("propertyReview"), icon: Clock3 },
          { key: "ACTIVE", href: "/seller/listings", label: workspaceT("properties"), icon: BadgeCheck },
          { key: "APPEALS", href: "/seller/listings/appeals", label: workspaceT("propertyAppeals"), icon: CircleAlert },
        ]}
      />
      <div className="grid items-start gap-6 xl:grid-cols-[minmax(18rem,0.8fr)_minmax(0,1.2fr)]">
        <Card className="rounded-xl border-border/80 bg-card shadow-none">
          <CardContent className="flex h-full flex-col items-start gap-5 p-6 sm:p-7">
            <span className="flex size-11 items-center justify-center rounded-xl bg-primary/10 text-primary">
              <Phone className="size-4" aria-hidden="true" />
            </span>
            <div className="space-y-2">
              <h2 className="font-heading text-2xl font-medium tracking-tight">{t("phoneTitle")}</h2>
              <p className="text-sm leading-6 text-muted-foreground">{t("phoneDescription")}</p>
            </div>
            <Link
              href="/account/mobile-verification"
              className={buttonVariants({ variant: "outline", className: "mt-auto" })}
            >
              {t("phoneAction")}
              <ArrowRight className="size-4" aria-hidden="true" />
            </Link>
          </CardContent>
        </Card>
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
      {verificationQuery.data &&
        (phoneVerificationQuery.isPending ? (
          <div role="status" aria-label={t("loading")}>
            <Skeleton className="h-40 w-full rounded-xl" />
          </div>
        ) : phoneVerificationQuery.isError ? (
          <RequestError onRetry={() => void phoneVerificationQuery.refetch()} message={t("requestFailed")} />
        ) : (
          <IdentityDocumentPanel
            items={verificationQuery.data.items}
            phoneVerified={phoneVerificationQuery.data.status === "VERIFIED"}
          />
        ))}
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
  return <WorkspacePage>{children}</WorkspacePage>;
}
