"use client";

import { useMutation, useQueryClient } from "@tanstack/react-query";
import { ArrowRight, BriefcaseBusiness, Building2, Check, Store, X } from "lucide-react";
import Link from "next/link";
import { useTranslations } from "next-intl";

import { ApiClientError } from "@repo/api-client";
import type { ProfileResponse } from "@repo/contracts";
import { Alert, AlertDescription } from "@/components/ui/alert";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "@/components/ui/alert-dialog";
import { Button, buttonVariants } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader } from "@/components/ui/card";
import { authSessionQueryKey } from "@/features/auth/lib/use-auth-session-query";

import { accountApi } from "../lib/account-api";
import { accountProfileQueryKey } from "../lib/use-account-profile-query";

const capabilityOptions = [
  { capability: "OWNER", title: "ownerTitle", description: "ownerDescription", Icon: Building2 },
  { capability: "DEALER", title: "dealerTitle", description: "dealerDescription", Icon: Store },
  {
    capability: "SERVICE_PROVIDER",
    title: "providerTitle",
    description: "providerDescription",
    Icon: BriefcaseBusiness,
  },
] as const;

type Capability = (typeof capabilityOptions)[number]["capability"];

export function CapabilityOptions({ profile }: { profile: ProfileResponse | null }) {
  const t = useTranslations("Account");
  const onboardingT = useTranslations("SellerOnboarding");
  const queryClient = useQueryClient();
  const mutation = useMutation({
    mutationFn: ({ capability, active }: { capability: Capability; active: boolean }) =>
      active ? accountApi.removeCapability(capability) : accountApi.activateCapability(capability),
    onSuccess: async ({ capabilities }) => {
      queryClient.setQueryData<ProfileResponse | null>(accountProfileQueryKey, (current) =>
        current
          ? {
              ...current,
              capabilities: capabilities.filter((capability) => capability !== "ADMIN"),
            }
          : current,
      );
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: accountProfileQueryKey }),
        queryClient.invalidateQueries({ queryKey: authSessionQueryKey }),
      ]);
    },
  });

  const requestError =
    mutation.error instanceof ApiClientError && mutation.error.status === 400
      ? t("profileRequired")
      : mutation.error instanceof ApiClientError && mutation.error.status === 409
        ? t("capabilityInUse")
        : mutation.isError
          ? t("requestFailed")
          : undefined;

  return (
    <Card className="overflow-hidden rounded-xl border-border shadow-none">
      <CardHeader className="border-b border-border px-5 py-5 sm:px-7">
        <h2 className="text-lg font-semibold tracking-tight">{t("capabilitiesTitle")}</h2>
        <CardDescription>{t("capabilitiesDescription")}</CardDescription>
      </CardHeader>
      <CardContent className="space-y-4 px-5 py-5 sm:px-7 sm:py-6">
        {requestError && (
          <Alert variant="destructive">
            <AlertDescription>{requestError}</AlertDescription>
          </Alert>
        )}
        <div className="grid gap-4">
          {capabilityOptions.map(({ capability, title, description, Icon }) => {
            const isActive = profile?.capabilities.includes(capability) ?? false;
            return (
              <div
                key={capability}
                className="flex flex-col gap-4 rounded-lg border border-border p-4 sm:flex-row sm:items-center sm:justify-between sm:p-5"
              >
                <div className="flex items-start gap-3">
                  <span className="flex size-10 shrink-0 items-center justify-center rounded-md border border-border bg-muted/50">
                    <Icon className="size-4" aria-hidden="true" />
                  </span>
                  <div className="space-y-1">
                    <h3 className="font-medium">{t(title)}</h3>
                    <p className="text-sm leading-6 text-muted-foreground">{t(description)}</p>
                  </div>
                </div>
                {isActive ? (
                  <div className="flex w-full items-center justify-between gap-3 sm:w-auto sm:justify-end">
                    <span className="flex items-center gap-1 text-sm text-muted-foreground">
                      <Check className="size-4" aria-hidden="true" />
                      {t("active")}
                    </span>
                    <AlertDialog>
                      <AlertDialogTrigger
                        render={<Button type="button" variant="outline" disabled={!profile || mutation.isPending} />}
                      >
                        <X aria-hidden="true" />
                        {mutation.isPending &&
                        mutation.variables?.capability === capability &&
                        mutation.variables?.active
                          ? t("removing")
                          : t("remove")}
                      </AlertDialogTrigger>
                      <AlertDialogContent>
                        <AlertDialogHeader>
                          <AlertDialogTitle>{t("removeCapabilityTitle")}</AlertDialogTitle>
                          <AlertDialogDescription>{t("removeCapabilityDescription")}</AlertDialogDescription>
                        </AlertDialogHeader>
                        <AlertDialogFooter>
                          <AlertDialogCancel>{t("cancelRemoval")}</AlertDialogCancel>
                          <AlertDialogAction onClick={() => mutation.mutate({ capability, active: true })}>
                            {t("remove")}
                          </AlertDialogAction>
                        </AlertDialogFooter>
                      </AlertDialogContent>
                    </AlertDialog>
                  </div>
                ) : (
                  <Button
                    type="button"
                    variant="outline"
                    className="w-full sm:w-auto"
                    disabled={!profile || mutation.isPending}
                    onClick={() => mutation.mutate({ capability, active: false })}
                  >
                    {mutation.isPending && mutation.variables?.capability === capability && !mutation.variables?.active
                      ? t("activating")
                      : t("activate")}
                  </Button>
                )}
              </div>
            );
          })}
        </div>
        {profile?.capabilities.some((capability) => capability === "OWNER" || capability === "DEALER") && (
          <Link
            href="/seller/onboarding"
            className={buttonVariants({
              variant: "link",
              className:
                "h-auto min-h-10 w-full justify-between rounded-md border border-primary/30 bg-primary/5 px-3 py-2 font-semibold underline decoration-primary/50 underline-offset-4",
            })}
          >
            {onboardingT("sellerOnboarding")}
            <ArrowRight aria-hidden="true" />
          </Link>
        )}
        <p className="text-xs leading-5 text-muted-foreground">{t("capabilityNote")}</p>
      </CardContent>
    </Card>
  );
}
