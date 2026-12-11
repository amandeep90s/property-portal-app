"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useLocale, useTranslations } from "next-intl";
import { ApiClientError } from "@repo/api-client";
import { serviceCreateSchema, type ServiceCreateInput } from "@repo/contracts";
import { Archive, ArrowRight, BriefcaseBusiness, CalendarDays, MapPin, Plus, Search, Tag } from "lucide-react";
import { useForm, useWatch } from "react-hook-form";
import { FormCombobox } from "@/components/form/form-combobox";
import { FormField } from "@/components/form/form-field";
import { FormInput } from "@/components/form/form-input";
import { FormSelect } from "@/components/form/form-select";
import { FormTextarea } from "@/components/form/form-textarea";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Badge } from "@/components/ui/badge";
import { Button, buttonVariants } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Checkbox } from "@/components/ui/checkbox";
import { Input } from "@/components/ui/input";
import { getLocalities } from "@/features/listings/lib/listing-api";
import { formatInrAmount } from "@/lib/format-inr";
import { serviceApi } from "./lib/service-api";

const priceTypes = ["FIXED", "STARTING_AT", "QUOTE", "HOURLY", "DAILY"] as const;

type ProviderServiceFormValues = {
  categoryId: string;
  title: string;
  description: string;
  priceType: (typeof priceTypes)[number];
  startingPrice: string;
  localityIds: string[];
};

const defaultValues: ProviderServiceFormValues = {
  categoryId: "",
  title: "",
  description: "",
  priceType: "FIXED",
  startingPrice: "",
  localityIds: [],
};

export function ProviderServicesPage() {
  const t = useTranslations("Services");
  const locale = useLocale();
  const queryClient = useQueryClient();
  const [saved, setSaved] = useState(false);
  const [formError, setFormError] = useState("");
  const [localitySearch, setLocalitySearch] = useState("");
  const form = useForm<ProviderServiceFormValues>({ defaultValues });
  const priceType = useWatch({ control: form.control, name: "priceType" });
  const selectedLocalities = useWatch({ control: form.control, name: "localityIds" });

  const categories = useQuery({
    queryKey: ["public-service-categories"],
    queryFn: () => serviceApi.listCategories(),
    retry: false,
  });
  const localities = useQuery({
    queryKey: ["provider-service-localities"],
    queryFn: () => getLocalities({ countryCode: "IN", stateCode: "PB", cityName: "Pathankot" }),
    retry: false,
  });
  const services = useQuery({
    queryKey: ["provider-services", 1],
    queryFn: () => serviceApi.listProviderServices({ page: 1, pageSize: 20 }),
    retry: false,
  });

  const create = useMutation({
    mutationFn: (input: ServiceCreateInput) => serviceApi.createProviderService(input),
    onSuccess: async () => {
      setSaved(true);
      setFormError("");
      form.reset(defaultValues);
      setLocalitySearch("");
      await queryClient.invalidateQueries({ queryKey: ["provider-services"] });
    },
  });

  const submit = useMutation({
    mutationFn: (id: string) => serviceApi.submitProviderService(id),
    onSuccess: () => void queryClient.invalidateQueries({ queryKey: ["provider-services"] }),
  });
  const archive = useMutation({
    mutationFn: (id: string) => serviceApi.archiveProviderService(id),
    onSuccess: () => void queryClient.invalidateQueries({ queryKey: ["provider-services"] }),
  });

  const filteredLocalities = useMemo(() => {
    const query = localitySearch.trim().toLocaleLowerCase(locale);
    return (localities.data ?? []).filter((locality) => locality.name.toLocaleLowerCase(locale).includes(query));
  }, [localities.data, localitySearch, locale]);

  function createService(values: ProviderServiceFormValues) {
    setSaved(false);
    setFormError("");
    create.reset();
    form.clearErrors();

    const parsed = serviceCreateSchema.safeParse({
      categoryId: values.categoryId,
      title: values.title,
      description: values.description,
      priceType: values.priceType,
      startingPrice: values.priceType === "QUOTE" || values.startingPrice === "" ? null : Number(values.startingPrice),
      serviceArea: { localityIds: values.localityIds },
    });

    if (!parsed.success) {
      for (const issue of parsed.error.issues) {
        const field = issue.path[0];
        if (field === "categoryId") form.setError("categoryId", { message: t("providerFieldRequired") });
        if (field === "title") form.setError("title", { message: t("providerFieldRequired") });
        if (field === "description") form.setError("description", { message: t("providerFieldRequired") });
        if (field === "startingPrice") form.setError("startingPrice", { message: t("providerPriceInvalid") });
        if (field === "serviceArea") form.setError("localityIds", { message: t("providerAreasRequired") });
      }
      setFormError(t("providerDraftRequired"));
      return;
    }

    create.mutate(parsed.data);
  }

  const forbidden = services.error instanceof ApiClientError && services.error.status === 403;
  const unauthorized = services.error instanceof ApiClientError && services.error.status === 401;
  const serviceItems = services.data?.items ?? [];

  return (
    <main className="mx-auto flex w-full flex-col gap-7 px-4 py-6 sm:px-6 sm:py-8 lg:px-8">
      <header className="flex flex-col justify-between gap-5 rounded-xl border border-border bg-muted/30 p-5 sm:flex-row sm:items-end sm:p-7">
        <div className="space-y-3">
          <div className="flex items-center gap-2 text-sm font-medium text-muted-foreground">
            <BriefcaseBusiness className="size-4 text-primary" aria-hidden="true" />
            <span>{t("providerTools")}</span>
          </div>
          <div className="space-y-2">
            <h1 className="text-2xl font-semibold tracking-tight sm:text-3xl">{t("providerServicesTitle")}</h1>
            <p className="max-w-2xl text-sm leading-6 text-muted-foreground">{t("providerServicesDescription")}</p>
          </div>
        </div>
        <Link href="#create-service" className={buttonVariants({ className: "w-fit shrink-0" })}>
          <Plus aria-hidden="true" />
          {t("createProviderService")}
        </Link>
      </header>

      {unauthorized ? (
        <section className="max-w-xl space-y-3" role="alert">
          <p className="text-sm leading-6 text-muted-foreground">{t("signInRequired")}</p>
          <Link href="/login" className={buttonVariants({ variant: "outline" })}>
            {t("signIn")}
          </Link>
        </section>
      ) : forbidden ? (
        <section className="max-w-xl space-y-3" role="alert">
          <p className="text-sm leading-6 text-muted-foreground">{t("providerRequired")}</p>
          <Link href="/account" className={buttonVariants({ variant: "outline" })}>
            {t("manageAccount")}
          </Link>
        </section>
      ) : (
        <div className="grid min-w-0 items-start gap-6 xl:grid-cols-[minmax(19rem,0.85fr)_minmax(0,1.45fr)]">
          <Card id="create-service" className="scroll-mt-6">
            <CardHeader className="border-b border-border">
              <div className="flex items-start gap-3">
                <span className="grid size-10 shrink-0 place-items-center rounded-lg bg-primary/10 text-primary">
                  <Plus className="size-5" aria-hidden="true" />
                </span>
                <div className="space-y-1">
                  <CardTitle>{t("createProviderService")}</CardTitle>
                  <CardDescription>{t("providerCreateDescription")}</CardDescription>
                </div>
              </div>
            </CardHeader>
            <CardContent className="pt-5">
              <form noValidate onSubmit={form.handleSubmit(createService)} className="space-y-5">
                {saved && (
                  <Alert role="status">
                    <AlertDescription>{t("providerDraftSaved")}</AlertDescription>
                  </Alert>
                )}
                {(formError || create.isError) && (
                  <Alert variant="destructive">
                    <AlertDescription>{formError || t("providerDraftFailed")}</AlertDescription>
                  </Alert>
                )}

                <div className="space-y-4">
                  <p className="text-xs font-semibold tracking-wide text-muted-foreground">{t("providerBasics")}</p>
                  <FormCombobox
                    control={form.control}
                    name="categoryId"
                    label={t("categoryFilter")}
                    placeholder={t("selectCategory")}
                    emptyMessage={t("providerCategoryNoMatches")}
                    requiredIndicator
                    aria-required
                    disabled={create.isPending || categories.isPending || categories.isError}
                    options={(categories.data ?? []).map((category) => ({
                      value: category.id,
                      label: category.name,
                    }))}
                  />
                  {categories.isPending && (
                    <p role="status" className="text-xs text-muted-foreground">
                      {t("loading")}
                    </p>
                  )}
                  {categories.isError && (
                    <div className="space-y-2 text-sm text-destructive" role="alert">
                      <p>{t("providerCategoriesFailed")}</p>
                      <Button type="button" size="sm" variant="outline" onClick={() => void categories.refetch()}>
                        {t("retry")}
                      </Button>
                    </div>
                  )}
                  {categories.isSuccess && categories.data.length === 0 && (
                    <p className="text-sm text-muted-foreground">{t("providerCategoriesEmpty")}</p>
                  )}
                  <FormInput
                    control={form.control}
                    name="title"
                    label={t("providerServiceTitle")}
                    placeholder={t("providerTitlePlaceholder")}
                    maxLength={200}
                    requiredIndicator
                    disabled={create.isPending}
                  />
                  <FormTextarea
                    control={form.control}
                    name="description"
                    label={t("providerServiceDescription")}
                    placeholder={t("providerDescriptionPlaceholder")}
                    description={t("providerDescriptionHint")}
                    maxLength={5000}
                    rows={4}
                    requiredIndicator
                    disabled={create.isPending}
                  />
                </div>

                <div className="space-y-4 border-t border-border pt-5">
                  <p className="text-xs font-semibold tracking-wide text-muted-foreground">{t("providerPricing")}</p>
                  <FormSelect
                    control={form.control}
                    name="priceType"
                    label={t("providerPriceType")}
                    placeholder={t("providerPriceType")}
                    disabled={create.isPending}
                    onValueChange={(value) => {
                      if (value === "QUOTE") form.setValue("startingPrice", "");
                    }}
                    options={priceTypes.map((value) => ({
                      value,
                      label: t(`providerPriceTypes.${value}`),
                    }))}
                  />
                  {priceType !== "QUOTE" && (
                    <FormInput
                      control={form.control}
                      name="startingPrice"
                      label={t("providerStartingPrice")}
                      description={t("providerPriceHint")}
                      placeholder={t("providerPricePlaceholder")}
                      type="number"
                      min="0"
                      step="1"
                      inputMode="numeric"
                      disabled={create.isPending}
                    />
                  )}
                </div>

                <FormField
                  control={form.control}
                  name="localityIds"
                  label={t("providerServiceAreas")}
                  description={t("providerAreasSelected", { count: selectedLocalities.length })}
                  requiredIndicator
                  disabled={create.isPending || localities.isPending || localities.isError}
                  group
                >
                  {({ field, fieldState, id, describedBy }) => (
                    <div className="space-y-3">
                      {localities.isPending && (
                        <p role="status" className="text-sm text-muted-foreground">
                          {t("loading")}
                        </p>
                      )}
                      {localities.isError && (
                        <div className="space-y-2 text-sm text-destructive" role="alert">
                          <p>{t("providerLocalitiesFailed")}</p>
                          <Button type="button" size="sm" variant="outline" onClick={() => void localities.refetch()}>
                            {t("retry")}
                          </Button>
                        </div>
                      )}
                      {localities.isSuccess && (
                        <>
                          <div className="relative">
                            <Search
                              className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground"
                              aria-hidden="true"
                            />
                            <Input
                              value={localitySearch}
                              onChange={(event) => setLocalitySearch(event.target.value)}
                              placeholder={t("searchLocalities")}
                              aria-label={t("searchLocalities")}
                              className="pl-9"
                              disabled={create.isPending}
                            />
                          </div>
                          <fieldset
                            id={id}
                            aria-labelledby={`${id}-label`}
                            aria-describedby={describedBy}
                            aria-invalid={fieldState.invalid}
                            className="max-h-64 overflow-y-auto rounded-lg border border-border p-2"
                          >
                            <legend className="sr-only">{t("providerServiceAreas")}</legend>
                            {filteredLocalities.length === 0 ? (
                              <p className="px-2 py-3 text-sm text-muted-foreground">{t("noLocalitiesFound")}</p>
                            ) : (
                              <div className="grid gap-1 sm:grid-cols-2">
                                {filteredLocalities.map((locality) => {
                                  const checked = field.value.includes(locality.id);
                                  const atLimit = field.value.length >= 50 && !checked;
                                  return (
                                    <label
                                      key={locality.id}
                                      className="flex min-h-10 items-center gap-2 rounded-md px-2 text-sm hover:bg-muted/60 has-[:focus-visible]:ring-2 has-[:focus-visible]:ring-ring"
                                    >
                                      <Checkbox
                                        checked={checked}
                                        disabled={create.isPending || atLimit}
                                        onCheckedChange={(isChecked) => {
                                          const next = isChecked
                                            ? [...field.value, locality.id]
                                            : field.value.filter((id) => id !== locality.id);
                                          field.onChange(next);
                                          setFormError("");
                                        }}
                                        aria-label={locality.name}
                                      />
                                      <span className="min-w-0 truncate">{locality.name}</span>
                                    </label>
                                  );
                                })}
                              </div>
                            )}
                          </fieldset>
                        </>
                      )}
                    </div>
                  )}
                </FormField>

                <Button type="submit" className="w-full sm:w-auto" disabled={create.isPending}>
                  {create.isPending ? t("providerSaving") : t("createProviderService")}
                  {!create.isPending && <ArrowRight aria-hidden="true" />}
                </Button>
              </form>
            </CardContent>
          </Card>

          <section className="min-w-0 space-y-4" aria-labelledby="provider-services-heading">
            <div className="flex flex-wrap items-end justify-between gap-3">
              <div className="space-y-1">
                <h2 id="provider-services-heading" className="text-xl font-semibold tracking-tight">
                  {t("providerYourServices")}
                </h2>
                <p className="text-sm text-muted-foreground">{t("providerServicesListDescription")}</p>
              </div>
              {services.isSuccess && (
                <Badge variant="secondary">{t("providerServicesCount", { count: serviceItems.length })}</Badge>
              )}
            </div>

            {services.isPending && (
              <div className="grid gap-3 sm:grid-cols-2" role="status" aria-label={t("loading")}>
                {[0, 1].map((item) => (
                  <div key={item} className="h-40 animate-pulse rounded-xl border border-border bg-muted/30" />
                ))}
              </div>
            )}
            {services.isError && (
              <Alert variant="destructive">
                <AlertDescription className="flex flex-wrap items-center justify-between gap-3">
                  <span>{t("requestFailed")}</span>
                  <Button type="button" size="sm" variant="outline" onClick={() => void services.refetch()}>
                    {t("retry")}
                  </Button>
                </AlertDescription>
              </Alert>
            )}
            {services.isSuccess && serviceItems.length === 0 && (
              <div className="flex min-h-64 flex-col items-center justify-center rounded-xl border border-dashed border-border bg-muted/20 px-6 py-10 text-center">
                <span className="mb-4 grid size-12 place-items-center rounded-full bg-background text-muted-foreground ring-1 ring-border">
                  <BriefcaseBusiness className="size-5" aria-hidden="true" />
                </span>
                <h3 className="font-medium">{t("providerServicesEmpty")}</h3>
                <p className="mt-2 max-w-sm text-sm leading-6 text-muted-foreground">
                  {t("providerServicesEmptyHint")}
                </p>
                <Link href="#create-service" className={buttonVariants({ variant: "outline", className: "mt-5" })}>
                  <Plus aria-hidden="true" />
                  {t("createProviderService")}
                </Link>
              </div>
            )}
            {serviceItems.length > 0 && (
              <ul className="grid min-w-0 gap-3 md:grid-cols-2">
                {serviceItems.map((service) => (
                  <li key={service.id} className="min-w-0">
                    <Card className="h-full gap-0 py-0 transition-colors hover:border-primary/30">
                      <CardContent className="flex h-full flex-col gap-4 p-5">
                        <div className="flex flex-wrap items-start justify-between gap-3">
                          <div className="min-w-0 space-y-2">
                            <Badge variant="outline" className="max-w-full truncate">
                              {service.category.name}
                            </Badge>
                            <h3 className="text-base font-semibold leading-snug wrap-anywhere">{service.title}</h3>
                          </div>
                          <Badge variant="secondary" className="shrink-0">
                            {t(`providerStatuses.${service.status}`)}
                          </Badge>
                        </div>
                        <p className="line-clamp-3 min-h-12 text-sm leading-6 text-muted-foreground wrap-anywhere">
                          {service.description}
                        </p>
                        <div className="flex flex-wrap items-center gap-x-4 gap-y-2 border-t border-border pt-3 text-xs text-muted-foreground">
                          <span className="inline-flex items-center gap-1.5">
                            <Tag className="size-3.5" aria-hidden="true" />
                            {service.startingPrice === null
                              ? t("priceOnRequest")
                              : formatInrAmount(String(service.startingPrice), locale)}
                          </span>
                          <span className="inline-flex items-center gap-1.5">
                            <MapPin className="size-3.5" aria-hidden="true" />
                            {t("providerAreaCount", {
                              count: service.serviceArea.localityIds.length,
                            })}
                          </span>
                        </div>
                        <p className="inline-flex items-center gap-1.5 text-xs text-muted-foreground">
                          <CalendarDays className="size-3.5" aria-hidden="true" />
                          {t("providerUpdatedAt", {
                            date: new Date(service.updatedAt).toLocaleDateString(locale),
                          })}
                        </p>
                        {service.moderationReason && (
                          <Alert variant="destructive">
                            <AlertDescription>
                              <span className="font-medium">{t("providerModerationReason")}: </span>
                              {service.moderationReason}
                            </AlertDescription>
                          </Alert>
                        )}
                        {submit.isError && (service.status === "DRAFT" || service.status === "REJECTED") && (
                          <Alert variant="destructive">
                            <AlertDescription>{t("providerSubmitFailed")}</AlertDescription>
                          </Alert>
                        )}
                        {archive.isError && service.status !== "PENDING_REVIEW" && service.status !== "ARCHIVED" && (
                          <Alert variant="destructive">
                            <AlertDescription>{t("providerArchiveFailed")}</AlertDescription>
                          </Alert>
                        )}
                        <div className="mt-auto flex flex-wrap gap-2 border-t border-border pt-3">
                          {(service.status === "DRAFT" || service.status === "REJECTED") && (
                            <Button size="sm" disabled={submit.isPending} onClick={() => submit.mutate(service.id)}>
                              {t("providerSubmit")}
                            </Button>
                          )}
                          {service.status !== "PENDING_REVIEW" && service.status !== "ARCHIVED" && (
                            <Button
                              size="sm"
                              variant="outline"
                              disabled={archive.isPending}
                              onClick={() => archive.mutate(service.id)}
                            >
                              <Archive aria-hidden="true" />
                              {t("providerArchive")}
                            </Button>
                          )}
                        </div>
                      </CardContent>
                    </Card>
                  </li>
                ))}
              </ul>
            )}
          </section>
        </div>
      )}
    </main>
  );
}
