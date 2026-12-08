"use client";

import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useRouter } from "next/navigation";
import { useTranslations } from "next-intl";
import { useForm } from "react-hook-form";
import { ApiClientError } from "@repo/api-client";
import { createProfileSchema, updateProfileSchema, type ProfileResponse } from "@repo/contracts";
import { FormInput } from "@/components/form/form-input";
import { FormField } from "@/components/form/form-field";
import { FormTextarea } from "@/components/form/form-textarea";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader } from "@/components/ui/card";
import { FieldGroup } from "@/components/ui/field";
import { NativeSelect, NativeSelectOption } from "@/components/ui/native-select";
import { AuthMessage } from "@/features/auth/components/auth-message";
import { accountApi } from "../lib/account-api";

type ProfileFormValues = {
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

export function ProfileEditor({ profile }: { profile: ProfileResponse | null }) {
  const t = useTranslations("Account");
  const queryClient = useQueryClient();
  const router = useRouter();
  const form = useForm<ProfileFormValues>({ defaultValues: toFormValues(profile) });
  const saveMutation = useMutation({
    mutationFn: (values: ProfileFormValues) => accountApi.saveMyProfile(profile, values),
    onSuccess: async (savedProfile) => {
      queryClient.setQueryData(["account-profile"], savedProfile);
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: ["account-profile"] }),
        queryClient.invalidateQueries({ queryKey: ["auth-session"] }),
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
        if (typeof field === "string" && field in values) {
          form.setError(field as keyof ProfileFormValues, { message: t("validation.invalidField") });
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
    <Card className="overflow-hidden rounded-2xl border-border/70 shadow-sm">
      <CardHeader className="border-b border-border/70 bg-muted/20 px-5 py-5 sm:px-7">
        <h2 className="text-lg font-semibold tracking-tight">
          {profile ? t("profileTitle") : t("profileCreateTitle")}
        </h2>
        <CardDescription>{profile ? t("profileDescription") : t("profileCreateDescription")}</CardDescription>
      </CardHeader>
      <CardContent className="px-5 py-6 sm:px-7 sm:py-7">
        <form noValidate onSubmit={form.handleSubmit(submit)} className="space-y-6">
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
              <FormInput
                control={form.control}
                name="cityName"
                label={t("city")}
                required
                requiredIndicator
                maxLength={120}
              />
              <FormInput
                control={form.control}
                name="stateName"
                label={t("state")}
                required
                requiredIndicator
                maxLength={120}
              />
              <FormInput
                control={form.control}
                name="stateCode"
                label={t("stateCode")}
                required
                requiredIndicator
                maxLength={12}
              />
              <FormInput
                control={form.control}
                name="countryName"
                label={t("country")}
                required
                requiredIndicator
                maxLength={120}
              />
              <FormInput
                control={form.control}
                name="countryCode"
                label={t("countryCode")}
                required
                requiredIndicator
                maxLength={2}
                minLength={2}
                autoCapitalize="characters"
              />
              <FormInput control={form.control} name="businessName" label={t("businessName")} maxLength={200} />
              <FormInput control={form.control} name="businessType" label={t("businessType")} maxLength={120} />
            </div>
            <FormField control={form.control} name="preferredLanguage" label={t("preferredLanguage")}>
              {({ field, fieldState, id, describedBy }) => (
                <NativeSelect
                  id={id}
                  className="w-full"
                  name={field.name}
                  ref={field.ref}
                  value={field.value}
                  onBlur={field.onBlur}
                  onChange={field.onChange}
                  aria-invalid={fieldState.invalid}
                  aria-describedby={describedBy}
                >
                  <NativeSelectOption value="EN">{t("languages.english")}</NativeSelectOption>
                  <NativeSelectOption value="HI">{t("languages.hindi")}</NativeSelectOption>
                  <NativeSelectOption value="PA">{t("languages.punjabi")}</NativeSelectOption>
                </NativeSelect>
              )}
            </FormField>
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
