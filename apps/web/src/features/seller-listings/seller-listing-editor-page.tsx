"use client";

import Link from "next/link";
import { useQuery } from "@tanstack/react-query";
import type { ReactNode } from "react";
import { useTranslations } from "next-intl";
import { ApiClientError } from "@repo/api-client";
import { ArrowLeft, TriangleAlert } from "lucide-react";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Button, buttonVariants } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { accountApi } from "@/features/account/lib/account-api";
import { authApi } from "@/features/auth/lib/auth-api";
import { sellerListingsApi } from "./lib/seller-listings-api";
import { SellerListingForm } from "./components/seller-listing-form";

export function SellerListingEditorPage({ draftId }: { draftId?: string }) {
  const t = useTranslations("SellerListings");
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
      <header className="space-y-3 border-b border-border pb-7">
        <p className="text-xs font-semibold tracking-[0.12em] text-muted-foreground uppercase">{t("eyebrow")}</p>
        <h1 className="text-3xl font-semibold tracking-tight sm:text-4xl">
          {draftId ? t("editTitle") : t("createTitle")}
        </h1>
        <p className="max-w-3xl text-sm leading-6 text-muted-foreground">{t("editorDescription")}</p>
      </header>
      <SellerListingForm draft={draftId ? (draftQuery.data ?? null) : null} />
    </EditorFrame>
  );
}

function EditorFrame({ children }: { children: ReactNode }) {
  const t = useTranslations("SellerListings");
  return (
    <main className="min-h-[calc(100svh-4.5rem)] bg-background">
      <div className="flex w-full flex-col gap-7 px-4 py-8 sm:px-6 sm:py-10 lg:px-8">
        <Link href="/seller/listings/drafts" className={buttonVariants({ variant: "ghost", className: "w-fit px-2" })}>
          <ArrowLeft aria-hidden="true" />
          {t("backToDrafts")}
        </Link>
        {children}
      </div>
    </main>
  );
}

function AccessState({ title, description, action }: { title: string; description: string; action: ReactNode }) {
  return (
    <Card className="mx-auto w-full max-w-xl border-border shadow-none">
      <CardContent className="flex flex-col items-center gap-4 px-6 py-10 text-center sm:px-10">
        <h1 className="text-2xl font-semibold tracking-tight">{title}</h1>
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
