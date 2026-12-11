"use client";

import Link from "next/link";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { ArrowRight, BriefcaseBusiness, Building2, Check, Store } from "lucide-react";
import { useTranslations } from "next-intl";
import { ApiClientError } from "@repo/api-client";
import type { ProfileResponse } from "@repo/contracts";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Button, buttonVariants } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader } from "@/components/ui/card";
import { accountApi } from "../lib/account-api";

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
    mutationFn: (capability: Capability) => accountApi.activateCapability(capability),
    onSuccess: async ({ capabilities }) => {
      queryClient.setQueryData<ProfileResponse | null>(["account-profile"], (current) =>
        current
          ? {
              ...current,
              capabilities: capabilities.filter((capability) => capability !== "ADMIN"),
            }
          : current,
      );
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: ["account-profile"] }),
        queryClient.invalidateQueries({ queryKey: ["auth-session"] }),
      ]);
    },
  });

  const requestError =
    mutation.error instanceof ApiClientError && mutation.error.status === 400
      ? t("profileRequired")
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
                <Button
                  type="button"
                  variant={isActive ? "secondary" : "outline"}
                  className="w-full sm:w-auto"
                  disabled={!profile || isActive || mutation.isPending}
                  onClick={() => mutation.mutate(capability)}
                >
                  {isActive ? (
                    <>
                      <Check aria-hidden="true" />
                      {t("active")}
                    </>
                  ) : mutation.isPending && mutation.variables === capability ? (
                    t("activating")
                  ) : (
                    t("activate")
                  )}
                </Button>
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
