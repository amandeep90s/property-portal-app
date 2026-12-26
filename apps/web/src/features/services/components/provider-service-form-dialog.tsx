"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { ArrowRight, Search } from "lucide-react";
import { useLocale, useTranslations } from "next-intl";
import { useEffect, useMemo, useState } from "react";
import { useForm, useWatch } from "react-hook-form";

import {
  type ProviderServiceResponse,
  type ServiceCreateInput,
  serviceCreateSchema,
  type ServiceUpdateInput,
} from "@repo/contracts";
import { FormCombobox } from "@/components/form/form-combobox";
import { FormField } from "@/components/form/form-field";
import { FormInput } from "@/components/form/form-input";
import { FormSelect } from "@/components/form/form-select";
import { FormTextarea } from "@/components/form/form-textarea";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { getLocalities } from "@/features/listings/lib/listing-api";

import { serviceApi } from "../lib/service-api";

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

type ProviderServiceFormDialogProps = {
  open: boolean;
  service: ProviderServiceResponse | null;
  onOpenChange: (open: boolean) => void;
  onSaved: (updated: boolean) => void;
};

export function ProviderServiceFormDialog({ open, service, onOpenChange, onSaved }: ProviderServiceFormDialogProps) {
  const t = useTranslations("Services");
  const locale = useLocale();
  const queryClient = useQueryClient();
  const [formError, setFormError] = useState("");
  const [localitySearch, setLocalitySearch] = useState("");
  const form = useForm<ProviderServiceFormValues>({ defaultValues });
  const { reset } = form;
  const priceType = useWatch({ control: form.control, name: "priceType" });
  const selectedLocalities = useWatch({ control: form.control, name: "localityIds" });

  const categories = useQuery({
    queryKey: ["public-service-categories"],
    queryFn: () => serviceApi.listCategories(),
    enabled: open,
    retry: false,
  });
  const localities = useQuery({
    queryKey: ["provider-service-localities"],
    queryFn: () => getLocalities({ countryCode: "IN", stateCode: "PB", cityName: "Pathankot" }),
    enabled: open,
    retry: false,
  });
  const save = useMutation({
    mutationFn: ({ id, input }: { id: string | null; input: ServiceCreateInput | ServiceUpdateInput }) =>
      id ? serviceApi.updateProviderService(id, input) : serviceApi.createProviderService(input),
    onSuccess: async (_result, variables) => {
      setFormError("");
      onOpenChange(false);
      onSaved(Boolean(variables.id));
      form.reset(defaultValues);
      setLocalitySearch("");
      await queryClient.invalidateQueries({ queryKey: ["provider-services"] });
    },
  });

  useEffect(() => {
    if (!open) return;

    reset(
      service
        ? {
            categoryId: service.category.id,
            title: service.title,
            description: service.description,
            priceType: service.priceType,
            startingPrice: service.startingPrice === null ? "" : String(service.startingPrice),
            localityIds: service.serviceArea.localityIds,
          }
        : defaultValues,
    );
  }, [reset, open, service]);

  const filteredLocalities = useMemo(() => {
    const query = localitySearch.trim().toLocaleLowerCase(locale);
    return (localities.data ?? []).filter((locality) => locality.name.toLocaleLowerCase(locale).includes(query));
  }, [localities.data, localitySearch, locale]);

  function saveService(values: ProviderServiceFormValues) {
    setFormError("");
    save.reset();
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

    if (service) {
      const patch: ServiceUpdateInput = {};
      if (parsed.data.categoryId !== service.category.id) patch.categoryId = parsed.data.categoryId;
      if (parsed.data.title !== service.title) patch.title = parsed.data.title;
      if (parsed.data.description !== service.description) patch.description = parsed.data.description;
      if (parsed.data.priceType !== service.priceType) patch.priceType = parsed.data.priceType;
      if (parsed.data.startingPrice !== service.startingPrice) patch.startingPrice = parsed.data.startingPrice;
      const existingAreas = service.serviceArea.localityIds;
      if (
        parsed.data.serviceArea.localityIds.length !== existingAreas.length ||
        parsed.data.serviceArea.localityIds.some((id) => !existingAreas.includes(id))
      ) {
        patch.serviceArea = parsed.data.serviceArea;
      }
      if (Object.keys(patch).length === 0) {
        setFormError(t("providerNoChanges"));
        return;
      }
      save.mutate({ id: service.id, input: patch });
      return;
    }

    save.mutate({ id: null, input: parsed.data });
  }

  const categoryOptions = (categories.data ?? []).map((category) => ({
    value: category.id,
    label: category.name,
  }));
  if (service && !categoryOptions.some((category) => category.value === service.category.id)) {
    categoryOptions.push({ value: service.category.id, label: service.category.name });
  }

  return (
    <Dialog
      open={open}
      onOpenChange={(nextOpen) => {
        if (!nextOpen && save.isPending) return;
        if (!nextOpen) {
          save.reset();
          setFormError("");
          setLocalitySearch("");
        }
        onOpenChange(nextOpen);
      }}
    >
      <DialogContent
        className="max-h-[calc(100dvh-2rem)] max-w-4xl overflow-y-auto sm:max-w-4xl"
        showCloseButton={!save.isPending}
      >
        <DialogHeader>
          <DialogTitle>{t(service ? "editProviderService" : "createProviderService")}</DialogTitle>
          <DialogDescription>{t(service ? "providerEditDescription" : "providerCreateDescription")}</DialogDescription>
        </DialogHeader>
        <form method="post" noValidate onSubmit={form.handleSubmit(saveService)} className="space-y-5">
          {(formError || save.isError) && (
            <Alert variant="destructive">
              <AlertDescription>
                {formError || t(service ? "providerUpdateFailed" : "providerDraftFailed")}
              </AlertDescription>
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
              disabled={save.isPending || categories.isPending || categories.isError}
              options={categoryOptions}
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
              disabled={save.isPending}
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
              disabled={save.isPending}
            />
          </div>

          <div className="space-y-4 border-t border-border pt-5">
            <p className="text-xs font-semibold tracking-wide text-muted-foreground">{t("providerPricing")}</p>
            <FormSelect
              control={form.control}
              name="priceType"
              label={t("providerPriceType")}
              placeholder={t("providerPriceType")}
              disabled={save.isPending}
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
                disabled={save.isPending}
              />
            )}
          </div>

          <FormField
            control={form.control}
            name="localityIds"
            label={t("providerServiceAreas")}
            description={t("providerAreasSelected", { count: selectedLocalities.length })}
            requiredIndicator
            disabled={save.isPending || localities.isPending || localities.isError}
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
                        disabled={save.isPending}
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
                                  disabled={save.isPending || atLimit}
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

          <Button type="submit" className="w-full sm:w-auto" disabled={save.isPending}>
            {save.isPending ? t("providerSaving") : t(service ? "providerSaveChanges" : "createProviderService")}
            {!save.isPending && <ArrowRight aria-hidden="true" />}
          </Button>
        </form>
      </DialogContent>
    </Dialog>
  );
}
