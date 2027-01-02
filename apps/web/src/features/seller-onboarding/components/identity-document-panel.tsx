"use client";

import { useQueryClient } from "@tanstack/react-query";
import { AlertCircle, ShieldCheck } from "lucide-react";
import Link from "next/link";
import { useTranslations } from "next-intl";
import { type SubmitEvent, useRef, useState } from "react";

import type { VerificationListResponse } from "@repo/contracts";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Button, buttonVariants } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { sellerOnboardingApi } from "@/features/seller-onboarding/lib/seller-onboarding-api";
import { hasCurrentVerifiedIdentity } from "@/features/services/lib/provider-verification";

type Verification = VerificationListResponse["items"][number];

const identityDocumentTypes = ["PAN", "VOTER_ID", "DRIVING_LICENCE", "PASSPORT"] as const;

export function IdentityDocumentPanel({ items, phoneVerified }: { items: Verification[]; phoneVerified: boolean }) {
  const t = useTranslations("ProviderOnboarding");
  const queryClient = useQueryClient();
  const formRef = useRef<HTMLFormElement>(null);
  const [consent, setConsent] = useState(false);
  const [pending, setPending] = useState(false);
  const [error, setError] = useState(false);
  const [uploadedWithoutPhone, setUploadedWithoutPhone] = useState(false);
  const identityItems = items.filter((item) => item.verificationType === "IDENTITY");
  const activeReview = identityItems.find((item) => item.status === "PENDING" || item.status === "UNDER_REVIEW");
  const activeDraft = identityItems.find((item) => item.status === "NOT_SUBMITTED");
  const verified = hasCurrentVerifiedIdentity(identityItems);

  async function submitDocument(event: SubmitEvent<HTMLFormElement>) {
    event.preventDefault();
    setError(false);
    const formData = new FormData(event.currentTarget);
    const file = formData.get("file");
    const documentType = formData.get("documentType");
    if (!(file instanceof File) || file.size === 0 || !documentType || !consent) {
      setError(true);
      return;
    }

    setPending(true);
    try {
      const draft = activeDraft ?? (await sellerOnboardingApi.createIdentityDraft({ verificationType: "IDENTITY" }));
      formData.set("documentType", documentType);
      await sellerOnboardingApi.uploadIdentityDocument(draft.id, formData);
      if (phoneVerified) {
        await sellerOnboardingApi.submitIdentityDraft(draft.id);
      } else {
        setUploadedWithoutPhone(true);
      }
      formRef.current?.reset();
      setConsent(false);
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: ["provider-onboarding-verifications"] }),
        queryClient.invalidateQueries({ queryKey: ["seller-verifications"] }),
      ]);
    } catch {
      setError(true);
    } finally {
      setPending(false);
    }
  }

  return (
    <Card className="rounded-xl border-border/80 bg-card shadow-none">
      <CardHeader>
        <CardTitle className="flex items-center gap-2 font-heading text-xl font-medium">
          <ShieldCheck className="size-4 text-primary" aria-hidden="true" />
          {t("identityDocumentsTitle")}
        </CardTitle>
        <CardDescription>{t("identityDocumentsDescription")}</CardDescription>
      </CardHeader>
      <CardContent className="space-y-4">
        {verified ? (
          <p className="text-sm leading-6 text-muted-foreground">{t("identityAlreadyVerified")}</p>
        ) : activeReview ? (
          <p className="text-sm leading-6 text-muted-foreground">{t("identityReviewPending")}</p>
        ) : uploadedWithoutPhone ? (
          <Alert>
            <AlertCircle aria-hidden="true" />
            <AlertTitle>{t("identityPhoneRequiredTitle")}</AlertTitle>
            <AlertDescription className="flex flex-wrap items-center justify-between gap-3">
              <span>{t("identityDocumentUploadedNeedsPhone")}</span>
              <Link href="/account/mobile-verification" className={buttonVariants({ variant: "outline", size: "sm" })}>
                {t("verifyPhone")}
              </Link>
            </AlertDescription>
          </Alert>
        ) : (
          <>
            {error && (
              <Alert variant="destructive" role="alert">
                <AlertCircle aria-hidden="true" />
                <AlertTitle>{t("identityUploadFailedTitle")}</AlertTitle>
                <AlertDescription>{t("identityUploadFailedDescription")}</AlertDescription>
              </Alert>
            )}
            <form method="post" ref={formRef} onSubmit={submitDocument} className="space-y-4">
              <div className="space-y-2">
                <Label htmlFor="identity-document-type">{t("identityDocumentType")}</Label>
                <select
                  id="identity-document-type"
                  name="documentType"
                  required
                  disabled={pending}
                  className="flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm outline-none focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50 disabled:cursor-not-allowed disabled:opacity-50"
                  defaultValue="PAN"
                >
                  {identityDocumentTypes.map((documentType) => (
                    <option key={documentType} value={documentType}>
                      {t(`identityDocumentTypes.${documentType}`)}
                    </option>
                  ))}
                </select>
              </div>
              <div className="space-y-2">
                <Label htmlFor="identity-document-file">{t("identityDocumentFile")}</Label>
                <Input
                  id="identity-document-file"
                  name="file"
                  type="file"
                  accept="application/pdf,image/jpeg,image/png"
                  required
                  disabled={pending}
                  aria-describedby="identity-document-hint"
                />
                <p id="identity-document-hint" className="text-xs leading-5 text-muted-foreground">
                  {t("identityDocumentHint")}
                </p>
              </div>
              <label className="flex items-start gap-3 text-sm leading-6">
                <input
                  type="checkbox"
                  checked={consent}
                  onChange={(event) => setConsent(event.currentTarget.checked)}
                  disabled={pending}
                  className="mt-1 size-4 accent-primary"
                />
                <span>{t("identityDocumentConsent")}</span>
              </label>
              <Button type="submit" disabled={pending || !consent}>
                {pending
                  ? t("identityDocumentSubmitting")
                  : t(phoneVerified ? "identityDocumentSubmit" : "identityDocumentUpload")}
              </Button>
            </form>
          </>
        )}
      </CardContent>
    </Card>
  );
}
