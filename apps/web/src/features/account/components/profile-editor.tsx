"use client";

import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useRouter } from "next/navigation";
import { useTranslations } from "next-intl";
import { useForm } from "react-hook-form";

import { ApiClientError } from "@repo/api-client";
import { createProfileSchema, type ProfileResponse, updateProfileSchema } from "@repo/contracts";
import { FormCombobox } from "@/components/form/form-combobox";
import { FormInput } from "@/components/form/form-input";
import { FormTextarea } from "@/components/form/form-textarea";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader } from "@/components/ui/card";
import { FieldGroup } from "@/components/ui/field";
import { AuthMessage } from "@/features/auth/components/auth-message";
import { authSessionQueryKey } from "@/features/auth/lib/use-auth-session-query";

import { accountApi } from "../lib/account-api";
import { accountProfileQueryKey } from "../lib/use-account-profile-query";
import { ProfileLocationFields } from "./profile-location-fields";

export type ProfileFormValues = {
  username: string;
  fullName: string;
  bio: string;
  countryCode: string;
  countryName: string;
  stateCode: string;
  stateName: string;
  cityName: string;
  businessName: string;
  businessType: string;
  preferredLanguage: "EN" | "HI" | "PA";
};

function toFormValues(profile: ProfileResponse | null): ProfileFormValues {
  return {
    username: profile?.username ?? "",
    fullName: profile?.fullName ?? "",
    bio: profile?.bio ?? "",
    countryCode: profile?.location.countryCode ?? "IN",
    countryName: profile?.location.countryName ?? "India",
    stateCode: profile?.location.stateCode ?? "PB",
    stateName: profile?.location.stateName ?? "Punjab",
    cityName: profile?.location.cityName ?? "",
    businessName: profile?.businessName ?? "",
    businessType: profile?.businessType ?? "",
    preferredLanguage: profile?.preferredLanguage ?? "EN",
  };
}

function getFieldErrors(error: { issues: Array<{ path: PropertyKey[]; message: string }> }) {
  return error.issues.filter((issue) => issue.path.length > 0);
}

function isProfileField(field: PropertyKey, values: ProfileFormValues): field is keyof ProfileFormValues {
  return typeof field === "string" && Object.prototype.hasOwnProperty.call(values, field);
}

export function ProfileEditor({ profile }: { profile: ProfileResponse | null }) {
  const t = useTranslations("Account");
  const comboT = useTranslations("Combobox");
  const validationMessages: Record<keyof ProfileFormValues, string> = {
    username: t("validation.username"),
    fullName: t("validation.fullName"),
    bio: t("validation.bio"),
    countryCode: t("validation.country"),
    countryName: t("validation.country"),
    stateCode: t("validation.state"),
    stateName: t("validation.state"),
    cityName: t("validation.city"),
    businessName: t("validation.businessName"),
    businessType: t("validation.businessType"),
    preferredLanguage: t("validation.preferredLanguage"),
  };
  const queryClient = useQueryClient();
  const router = useRouter();
  const form = useForm<ProfileFormValues>({ defaultValues: toFormValues(profile) });
  const saveMutation = useMutation({
    mutationFn: (values: ProfileFormValues) => accountApi.saveMyProfile(profile, values),
    onSuccess: async (savedProfile) => {
      queryClient.setQueryData(accountProfileQueryKey, savedProfile);
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: accountProfileQueryKey }),
        queryClient.invalidateQueries({ queryKey: authSessionQueryKey }),
      ]);
      router.refresh();
    },
  });

  function submit(values: ProfileFormValues) {
    form.clearErrors();
    saveMutation.reset();
    const parsed = profile ? updateProfileSchema.safeParse(values) : createProfileSchema.safeParse(values);
    if (!parsed.success) {
      for (const issue of getFieldErrors(parsed.error)) {
        const field = issue.path[0];
        if (isProfileField(field, values)) {
          const visibleField = field === "countryName" ? "countryCode" : field === "stateName" ? "stateCode" : field;
          form.setError(visibleField, { message: validationMessages[field] });
        }
      }
      return;
    }
    saveMutation.mutate(parsed.data as ProfileFormValues);
  }

  const requestError =
    saveMutation.error instanceof ApiClientError && saveMutation.error.status === 409
      ? t("usernameTaken")
      : saveMutation.isError
        ? t("requestFailed")
        : undefined;

  return (
    <Card className="overflow-hidden rounded-xl border-border shadow-none">
      <CardHeader className="border-b border-border px-5 py-5 sm:px-7">
        <h2 className="text-lg font-semibold tracking-tight">
          {profile ? t("profileTitle") : t("profileCreateTitle")}
        </h2>
        <CardDescription>{profile ? t("profileDescription") : t("profileCreateDescription")}</CardDescription>
      </CardHeader>
      <CardContent className="px-5 py-5 sm:px-7 sm:py-6">
        <form method="post" noValidate onSubmit={form.handleSubmit(submit)} className="space-y-6">
          <FieldGroup>
            <div className="grid gap-5 sm:grid-cols-2">
              <FormInput
                control={form.control}
                name="fullName"
                label={t("fullName")}
                requiredIndicator
                required
                autoComplete="name"
                maxLength={160}
              />
              <FormInput
                control={form.control}
                name="username"
                label={t("username")}
                requiredIndicator
                required
                autoComplete="username"
                maxLength={80}
                minLength={3}
              />
            </div>
            <FormTextarea control={form.control} name="bio" label={t("bio")} maxLength={2000} rows={4} />
            <div className="grid gap-5 sm:grid-cols-2">
              <ProfileLocationFields form={form} profile={profile} />
              <FormInput control={form.control} name="businessName" label={t("businessName")} maxLength={200} />
              <FormInput control={form.control} name="businessType" label={t("businessType")} maxLength={120} />
              <FormCombobox
                control={form.control}
                name="preferredLanguage"
                label={t("preferredLanguage")}
                options={[
                  { value: "EN", label: t("languages.english") },
                  { value: "HI", label: t("languages.hindi") },
                  { value: "PA", label: t("languages.punjabi") },
                ]}
                placeholder={t("preferredLanguage")}
                emptyMessage={comboT("noOptions")}
              />
            </div>
          </FieldGroup>
          {requestError && <AuthMessage variant="error">{requestError}</AuthMessage>}
          {saveMutation.isSuccess && <AuthMessage variant="success">{t("saved")}</AuthMessage>}
          <div className="flex justify-end">
            <Button type="submit" size="lg" disabled={saveMutation.isPending}>
              {saveMutation.isPending ? t("saving") : profile ? t("saveChanges") : t("createProfile")}
            </Button>
          </div>
        </form>
      </CardContent>
    </Card>
  );
}
