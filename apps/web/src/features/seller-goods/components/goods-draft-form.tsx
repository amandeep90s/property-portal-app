"use client";

import { useMutation } from "@tanstack/react-query";
import { City, Country, State } from "country-state-city";
import { CircleDollarSign, type LucideIcon, MapPin, Package, SlidersHorizontal } from "lucide-react";
import { useTranslations } from "next-intl";
import { useEffect, useMemo } from "react";
import { useForm, useWatch } from "react-hook-form";

import { ApiClientError } from "@repo/api-client";
import {
  type GoodsCategoryListResponse,
  type GoodsDraftInput,
  goodsDraftInputSchema,
  type GoodsDraftResponse,
} from "@repo/contracts";
import { FormCombobox } from "@/components/form/form-combobox";
import type { FormOption } from "@/components/form/form-field";
import { FormInput } from "@/components/form/form-input";
import { FormSelect } from "@/components/form/form-select";
import { FormTextarea } from "@/components/form/form-textarea";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader } from "@/components/ui/card";
import { FieldGroup } from "@/components/ui/field";
import { isOwnFormFieldName } from "@/lib/is-own-form-field-name";

import { goodsApi } from "../lib/goods-api";
import { goodsFormInput, type GoodsFormValues, goodsFormValues } from "../lib/goods-form";

function withCurrentOption(options: FormOption[], value: string): FormOption[] {
  return value && !options.some((option) => option.value === value) ? [{ value, label: value }, ...options] : options;
}

function issueField(path: PropertyKey[]): string | undefined {
  if (path[0] === "categoryDetails") {
    return path[1] === "attributes" && typeof path[2] === "string" ? path[2] : "category";
  }
  if (path[0] === "offer") {
    if (path[1] === "priceInr" || path[1] === "askingPriceInr") return "price";
    if (path[1] === "depositInr") return "deposit";
    return path[1] === "period" ? "period" : "offerType";
  }
  return typeof path[0] === "string" ? path[0] : undefined;
}

export function GoodsDraftForm({
  draft,
  categories,
  onCancel,
  onSaved,
}: {
  draft: GoodsDraftResponse | null;
  categories: GoodsCategoryListResponse;
  onCancel: () => void;
  onSaved: (saved: GoodsDraftResponse) => void;
}) {
  const t = useTranslations("SellerGoods");
  const form = useForm<GoodsFormValues>({ defaultValues: goodsFormValues(draft) });
  const countryCode = useWatch({ control: form.control, name: "countryCode" });
  const stateCode = useWatch({ control: form.control, name: "stateCode" });
  const cityName = useWatch({ control: form.control, name: "cityName" });
  const category = useWatch({ control: form.control, name: "category" });
  const offerType = useWatch({ control: form.control, name: "offerType" });
  const countryOptions = useMemo(
    () => Country.getAllCountries().map((country) => ({ value: country.isoCode, label: country.name })),
    [],
  );
  const stateOptions = useMemo(
    () =>
      State.getStatesOfCountry(countryCode).map((state) => ({
        value: state.isoCode,
        label: state.name,
      })),
    [countryCode],
  );
  const cityOptions = useMemo(
    () =>
      [...new Set(City.getCitiesOfState(countryCode, stateCode).map((city) => city.name))]
        .sort((a, b) => a.localeCompare(b))
        .map((city) => ({ value: city, label: city })),
    [countryCode, stateCode],
  );
  const categoryOptions = categories.map((item) => ({
    value: item.code,
    label: t(`categories.${item.code}`),
    disabled: item.schemaVersion !== 1,
  }));
  const categoryAvailable = categories.some((item) => item.code === category && item.schemaVersion === 1);
  const validationMessages: Partial<Record<keyof GoodsFormValues, string>> = {
    title: t("validation.title"),
    condition: t("validation.condition"),
    year: t("validation.year"),
    mileageKm: t("validation.mileage"),
    price: t("validation.amount"),
    deposit: t("validation.amount"),
    countryCode: t("validation.location"),
    stateCode: t("validation.location"),
    cityName: t("validation.location"),
  };
  const save = useMutation({
    mutationFn: (input: GoodsDraftInput) => (draft ? goodsApi.update(draft.id, input) : goodsApi.create(input)),
    onSuccess: onSaved,
  });
  const { clearErrors, subscribe } = form;
  const resetSave = save.reset;
  useEffect(
    () =>
      subscribe({
        formState: { values: true },
        callback: ({ name, values }) => {
          if (isOwnFormFieldName(name, values)) {
            clearErrors(name);
            resetSave();
          }
        },
      }),
    [clearErrors, resetSave, subscribe],
  );

  function submit(values: GoodsFormValues) {
    form.clearErrors();
    const parsed = goodsDraftInputSchema.safeParse(goodsFormInput(values, draft));
    if (!parsed.success) {
      let first = true;
      for (const issue of parsed.error.issues) {
        const field = issueField(issue.path);
        if (isOwnFormFieldName(field, values)) {
          form.setError(field, { message: validationMessages[field] ?? t("invalidField") }, { shouldFocus: first });
          first = false;
        } else {
          form.setError("root", { message: t("invalidForm") });
        }
      }
      return;
    }
    save.mutate(parsed.data);
  }

  const isVehicle = ["CARS", "MOTORCYCLES_SCOOTERS", "TRACTORS"].includes(category);
  return (
    <Card className="mx-auto w-full max-w-5xl overflow-hidden rounded-xl border-border/80 bg-card shadow-none">
      <CardHeader className="border-b border-border px-5 py-5 sm:px-7">
        <h2 className="font-heading text-2xl font-medium tracking-tight">{t(draft ? "edit" : "create")}</h2>
        <CardDescription>{t("formDescription")}</CardDescription>
      </CardHeader>
      <CardContent className="p-5 sm:p-7">
        <form method="post" noValidate onSubmit={form.handleSubmit(submit)} className="space-y-8">
          <fieldset disabled={save.isPending} className="space-y-8">
            <FieldGroup>
              <GoodsSectionHeading icon={Package} title={t("basics")} />
              <FormInput
                control={form.control}
                name="title"
                label={t("fields.title")}
                requiredIndicator
                required
                maxLength={240}
              />
              <FormTextarea
                control={form.control}
                name="description"
                label={t("fields.description")}
                description={t("optional")}
                maxLength={20000}
                rows={4}
              />
              <div className="grid gap-5 sm:grid-cols-2">
                <FormSelect
                  control={form.control}
                  name="category"
                  label={t("fields.category")}
                  requiredIndicator
                  aria-required
                  placeholder={t("select")}
                  options={categoryOptions}
                />
                <FormInput
                  control={form.control}
                  name="condition"
                  label={t("fields.condition")}
                  requiredIndicator
                  required
                  maxLength={120}
                />
              </div>
              {!categoryAvailable && (
                <Alert variant="destructive">
                  <AlertDescription>{t("categoryUnavailable")}</AlertDescription>
                </Alert>
              )}
            </FieldGroup>

            <div className="space-y-4 border-t border-border pt-6">
              <div className="space-y-2">
                <GoodsSectionHeading icon={SlidersHorizontal} title={t("itemDetails")} />
                <p className="mt-1 text-sm text-muted-foreground">{t("attributesHint")}</p>
              </div>
              <FieldGroup>
                {isVehicle ? (
                  <>
                    <div className="grid gap-5 sm:grid-cols-2">
                      <FormInput control={form.control} name="make" label={t("fields.make")} maxLength={120} />
                      <FormInput control={form.control} name="model" label={t("fields.model")} maxLength={120} />
                      <FormInput control={form.control} name="year" label={t("fields.year")} inputMode="numeric" />
                      <FormInput
                        control={form.control}
                        name="mileageKm"
                        label={t("fields.mileageKm")}
                        inputMode="numeric"
                      />
                    </div>
                    <FormInput control={form.control} name="powerType" label={t("fields.powerType")} maxLength={120} />
                  </>
                ) : (
                  <div className="grid gap-5 sm:grid-cols-2">
                    <FormInput control={form.control} name="brand" label={t("fields.brand")} maxLength={120} />
                    {category === "FURNITURE" ? (
                      <FormInput
                        control={form.control}
                        name="dimensions"
                        label={t("fields.dimensions")}
                        maxLength={120}
                      />
                    ) : (
                      <FormInput
                        control={form.control}
                        name="workingCondition"
                        label={t("fields.workingCondition")}
                        maxLength={120}
                      />
                    )}
                  </div>
                )}
              </FieldGroup>
            </div>

            <div className="space-y-4 border-t border-border pt-6">
              <GoodsSectionHeading icon={CircleDollarSign} title={t("offerDetails")} />
              <FieldGroup>
                <div className="grid gap-5 sm:grid-cols-2">
                  <FormSelect
                    control={form.control}
                    name="offerType"
                    label={t("fields.offerType")}
                    requiredIndicator
                    aria-required
                    placeholder={t("select")}
                    options={[
                      { value: "SALE", label: t("offers.SALE") },
                      { value: "RENT", label: t("offers.RENT") },
                    ]}
                  />
                  <FormInput
                    control={form.control}
                    name="price"
                    label={t(offerType === "RENT" ? "fields.rentalPrice" : "fields.askingPrice")}
                    description={t("priceHint")}
                    requiredIndicator
                    required
                    inputMode="numeric"
                  />
                  {offerType === "RENT" && (
                    <>
                      <FormSelect
                        control={form.control}
                        name="period"
                        label={t("fields.period")}
                        requiredIndicator
                        aria-required
                        placeholder={t("select")}
                        options={["DAY", "WEEK", "MONTH"].map((value) => ({
                          value,
                          label: t(`periods.${value}`),
                        }))}
                      />
                      <FormInput
                        control={form.control}
                        name="deposit"
                        label={t("fields.deposit")}
                        description={t("optional")}
                        inputMode="numeric"
                      />
                    </>
                  )}
                </div>
                <FormInput
                  control={form.control}
                  name="availability"
                  label={t("fields.availability")}
                  description={t("optional")}
                  maxLength={500}
                />
              </FieldGroup>
            </div>

            <div className="space-y-4 border-t border-border pt-6">
              <div className="space-y-2">
                <GoodsSectionHeading icon={MapPin} title={t("location")} />
                <p className="mt-1 text-sm text-muted-foreground">{t("locationHint")}</p>
              </div>
              <div className="grid gap-5 sm:grid-cols-3">
                <FormCombobox
                  control={form.control}
                  name="countryCode"
                  label={t("fields.country")}
                  requiredIndicator
                  aria-required
                  options={withCurrentOption(countryOptions, countryCode)}
                  placeholder={t("select")}
                  emptyMessage={t("noOptions")}
                  onValueChange={() => {
                    form.setValue("stateCode", "");
                    form.setValue("cityName", "");
                  }}
                />
                <FormCombobox
                  control={form.control}
                  name="stateCode"
                  label={t("fields.state")}
                  requiredIndicator
                  aria-required
                  options={withCurrentOption(stateOptions, stateCode)}
                  placeholder={t("select")}
                  emptyMessage={t("noOptions")}
                  readOnly={!countryCode}
                  onValueChange={() => form.setValue("cityName", "")}
                />
                <FormCombobox
                  control={form.control}
                  name="cityName"
                  label={t("fields.city")}
                  requiredIndicator
                  aria-required
                  options={withCurrentOption(cityOptions, cityName)}
                  placeholder={t("select")}
                  emptyMessage={t("noOptions")}
                  readOnly={!stateCode}
                />
              </div>
            </div>
          </fieldset>
          {form.formState.errors.root && (
            <Alert variant="destructive">
              <AlertDescription>{form.formState.errors.root.message}</AlertDescription>
            </Alert>
          )}
          {save.isError && (
            <Alert variant="destructive">
              <AlertDescription>
                {save.error instanceof ApiClientError && save.error.status === 403
                  ? t("permissionFailed")
                  : save.error instanceof ApiClientError && save.error.status === 401
                    ? t("signInRequired")
                    : save.error instanceof ApiClientError && save.error.status === 429
                      ? t("rateLimited")
                      : t("saveFailed")}
              </AlertDescription>
            </Alert>
          )}
          <div className="flex flex-wrap gap-3">
            <Button type="submit" disabled={save.isPending || !categoryAvailable}>
              {save.isPending ? t("saving") : t("save")}
            </Button>
            <Button type="button" variant="outline" disabled={save.isPending} onClick={onCancel}>
              {t("cancel")}
            </Button>
          </div>
        </form>
      </CardContent>
    </Card>
  );
}

function GoodsSectionHeading({ icon: Icon, title }: { icon: LucideIcon; title: string }) {
  return (
    <h3 className="flex items-center gap-2.5 text-base font-semibold tracking-tight">
      <span className="flex size-8 items-center justify-center rounded-lg bg-primary/10 text-primary">
        <Icon className="size-4" aria-hidden="true" />
      </span>
      {title}
    </h3>
  );
}
