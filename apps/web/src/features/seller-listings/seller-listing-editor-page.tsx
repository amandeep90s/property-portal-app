"use client";

import { useQuery } from "@tanstack/react-query";
import { BadgeCheck, CircleAlert, ClipboardList, Clock3, FileText, TriangleAlert } from "lucide-react";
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
import { useAccountProfileQuery } from "@/features/account/lib/use-account-profile-query";
import { useAuthSessionQuery } from "@/features/auth/lib/use-auth-session-query";
import { SellerSectionNav } from "@/features/seller-workspace/components/seller-section-nav";

import { SellerListingForm } from "./components/seller-listing-form";
import { sellerListingsApi } from "./lib/seller-listings-api";

export function SellerListingEditorPage({ draftId }: { draftId?: string }) {
  const t = useTranslations("SellerListings");
  const workspaceT = useTranslations("SellerWorkspace");
  const navT = useTranslations("ProtectedNav");
  const sessionQuery = useAuthSessionQuery();
  const profileQuery = useAccountProfileQuery({ enabled: Boolean(sessionQuery.data) });
  const canManageListings = profileQuery.data?.capabilities.some(
    (capability) => capability === "OWNER" || capability === "DEALER",
  );
  const draftQuery = useQuery({
    queryKey: ["seller-listing-draft", draftId],
    queryFn: () => {
      if (!draftId) throw new Error("A draft ID is required.");
      return sellerListingsApi.getDraft(draftId);
    },
    enabled: Boolean(sessionQuery.data && canManageListings && draftId),
    retry: false,
  });

  if (sessionQuery.isPending || (sessionQuery.data && profileQuery.isPending)) {
    return (
      <EditorFrame>
        <EditorLoading label={t("loading")} />
      </EditorFrame>
    );
  }
  if (!sessionQuery.data) {
    const needsSignIn = sessionQuery.error instanceof ApiClientError && sessionQuery.error.status === 401;
    return (
      <EditorFrame>
        <AccessState
          title={t(needsSignIn ? "signInTitle" : "loadFailedTitle")}
          description={t(needsSignIn ? "signInDescription" : "requestFailed")}
          action={
            needsSignIn ? (
              <Link href="/login" className={buttonVariants({ size: "lg" })}>
                {t("signIn")}
              </Link>
            ) : (
              <Button type="button" onClick={() => void sessionQuery.refetch()}>
                {t("retry")}
              </Button>
            )
          }
        />
      </EditorFrame>
    );
  }
  if (profileQuery.isError) {
    return (
      <EditorFrame>
        <RequestError message={t("requestFailed")} onRetry={() => void profileQuery.refetch()} />
      </EditorFrame>
    );
  }
  if (!canManageListings) {
    return (
      <EditorFrame>
        <AccessState
          title={t("sellerCapabilityRequiredTitle")}
          description={t("sellerCapabilityRequiredDescription")}
          action={
            <Link href="/account" className={buttonVariants({ size: "lg" })}>
              {t("manageAccount")}
            </Link>
          }
        />
      </EditorFrame>
    );
  }
  if (draftId && draftQuery.isPending) {
    return (
      <EditorFrame>
        <EditorLoading label={t("loading")} />
      </EditorFrame>
    );
  }
  if (draftId && draftQuery.isError) {
    return (
      <EditorFrame>
        <RequestError message={t("draftUnavailable")} onRetry={() => void draftQuery.refetch()} />
      </EditorFrame>
    );
  }

  return (
    <EditorFrame>
      <WorkspacePageHeader
        title={draftId ? t("editTitle") : t("createTitle")}
        description={t("editorDescription")}
        eyebrow={t("eyebrow")}
      />
      <SellerSectionNav
        label={workspaceT("navigationLabel")}
        activeKey="DRAFTS"
        items={[
          {
            key: "ONBOARDING",
            href: "/seller/onboarding",
            label: navT("sellerOnboarding"),
            icon: ClipboardList,
          },
          { key: "DRAFTS", href: "/seller/listings/drafts", label: workspaceT("propertyDrafts"), icon: FileText },
          {
            key: "IN_REVIEW",
            href: "/seller/listings/in-review",
            label: workspaceT("propertyReview"),
            icon: Clock3,
          },
          { key: "ACTIVE", href: "/seller/listings", label: workspaceT("properties"), icon: BadgeCheck },
          {
            key: "APPEALS",
            href: "/seller/listings/appeals",
            label: workspaceT("propertyAppeals"),
            icon: CircleAlert,
          },
        ]}
      />
      <SellerListingForm draft={draftId ? (draftQuery.data ?? null) : null} />
    </EditorFrame>
  );
}

function EditorFrame({ children }: { children: ReactNode }) {
  return <WorkspacePage>{children}</WorkspacePage>;
}

function AccessState({ title, description, action }: { title: string; description: string; action: ReactNode }) {
  return (
    <Card className="mx-auto w-full max-w-xl rounded-xl border-border/80 bg-card shadow-none">
      <CardContent className="flex flex-col items-center gap-4 px-6 py-10 text-center sm:px-10">
        <h1 className="font-heading text-3xl font-medium tracking-tight">{title}</h1>
        <p className="text-sm leading-6 text-muted-foreground">{description}</p>
        {action}
      </CardContent>
    </Card>
  );
}

function RequestError({ message, onRetry }: { message: string; onRetry?: () => void }) {
  const t = useTranslations("SellerListings");
  return (
    <Alert variant="destructive">
      <TriangleAlert aria-hidden="true" />
      <AlertDescription className="flex flex-wrap items-center justify-between gap-3">
        <span>{message}</span>
        {onRetry && (
          <Button type="button" variant="outline" size="sm" onClick={onRetry}>
            {t("retry")}
          </Button>
        )}
      </AlertDescription>
    </Alert>
  );
}

function EditorLoading({ label }: { label: string }) {
  return (
    <div role="status" aria-label={label} className="space-y-5">
      <Skeleton className="h-12 w-2/3" />
      <Skeleton className="h-80 w-full rounded-xl" />
    </div>
  );
}
