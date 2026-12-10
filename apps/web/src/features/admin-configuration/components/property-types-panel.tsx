"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import type { AdminPropertyTypeCreate, AdminPropertyTypeResponse } from "@repo/contracts";
import { adminPropertyTypeCreateSchema } from "@repo/contracts";
import { useTranslations } from "next-intl";
import { useId, useState } from "react";
import { useForm, useWatch } from "react-hook-form";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Input } from "@/components/ui/input";
import { ActiveBadge, ActiveCheckbox, CatalogPanel, FormActions, FormFeedback } from "./configuration-primitives";
import { adminConfigurationApi } from "../lib/admin-configuration-api";

const pageSize = 20;
const listingPurposes = ["SALE", "RENT", "LEASE", "PG"] as const;

export function PropertyTypesPanel() {
  const t = useTranslations("AdminConfiguration");
  const [page, setPage] = useState(1);
  const query = useQuery({
    queryKey: ["admin-configuration", "property-types", page],
    queryFn: () => adminConfigurationApi.getPropertyTypes({ page, pageSize }),
    gcTime: 0,
    retry: false,
  });

  return (
    <CatalogPanel
      title={t("propertyTypesTitle")}
      description={t("propertyTypesDescription")}
      query={query}
      page={page}
      onPageChange={setPage}
      emptyMessage={t("propertyTypesEmpty")}
      loadingMessage={t("loadingPropertyTypes")}
      paginationLabel={t("propertyTypesPagination")}
    >
      <PropertyTypeForm title={t("createPropertyType")} onSave={adminConfigurationApi.createPropertyType} />
      {query.data?.items.length ? (
        <ul className="divide-y divide-border rounded-lg border border-border">
          {query.data.items.map((item) => (
            <PropertyTypeRow key={item.id} item={item} />
          ))}
        </ul>
      ) : null}
    </CatalogPanel>
  );
}

function PropertyTypeForm({
  title,
  item,
  onSave,
  onSaved,
  onCancel,
}: Readonly<{
  title: string;
  item?: AdminPropertyTypeResponse;
  onSave: (values: AdminPropertyTypeCreate) => Promise<unknown>;
  onSaved?: () => void;
  onCancel?: () => void;
}>) {
  const t = useTranslations("AdminConfiguration");
  const queryClient = useQueryClient();
  const formId = useId();
  const [saved, setSaved] = useState(false);
  const form = useForm<AdminPropertyTypeCreate>({
    resolver: zodResolver(adminPropertyTypeCreateSchema),
    defaultValues: item
      ? {
          name: item.name,
          slug: item.slug,
          sortOrder: item.sortOrder,
          isActive: item.isActive,
          purposes: item.purposes,
        }
      : { name: "", slug: "", sortOrder: 0, isActive: true, purposes: ["SALE"] },
  });
  const mutation = useMutation({
    mutationFn: onSave,
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: ["admin-configuration", "property-types"] });
      form.reset();
      setSaved(true);
      onSaved?.();
    },
  });
  const selectedPurposes = useWatch({ control: form.control, name: "purposes" });
  const isActive = useWatch({ control: form.control, name: "isActive" });

  return (
    <form
      className="space-y-4 rounded-lg border border-border p-4"
      onSubmit={form.handleSubmit((values) => {
        setSaved(false);
        if (!mutation.isPending) mutation.mutate(values);
      })}
    >
      <div className="space-y-1">
        <h3 className="font-medium">{title}</h3>
        <p className="text-sm text-muted-foreground">{t("immutableSlugNotice")}</p>
      </div>
      <div className="grid gap-4 sm:grid-cols-2">
        <label className="grid gap-1.5 text-sm font-medium" htmlFor={`${formId}-name`}>
          {t("name")}
          <Input
            id={`${formId}-name`}
            autoComplete="off"
            {...form.register("name")}
            aria-invalid={Boolean(form.formState.errors.name)}
            aria-describedby={form.formState.errors.name ? `${formId}-name-error` : undefined}
          />
          {form.formState.errors.name && (
            <span id={`${formId}-name-error`} className="text-xs text-destructive">
              {t("invalidField")}
            </span>
          )}
        </label>
        <label className="grid gap-1.5 text-sm font-medium" htmlFor={`${formId}-slug`}>
          {t("slug")}
          <Input
            id={`${formId}-slug`}
            autoComplete="off"
            readOnly={Boolean(item)}
            pattern="[a-z0-9]+(?:-[a-z0-9]+)*"
            {...form.register("slug")}
            aria-invalid={Boolean(form.formState.errors.slug)}
            aria-describedby={form.formState.errors.slug ? `${formId}-slug-error` : undefined}
          />
          {form.formState.errors.slug && (
            <span id={`${formId}-slug-error`} className="text-xs text-destructive">
              {t("invalidField")}
            </span>
          )}
        </label>
        <label className="grid gap-1.5 text-sm font-medium" htmlFor={`${formId}-sort-order`}>
          {t("sortOrder")}
          <Input
            id={`${formId}-sort-order`}
            type="number"
            min="0"
            step="1"
            {...form.register("sortOrder", { valueAsNumber: true })}
            aria-invalid={Boolean(form.formState.errors.sortOrder)}
            aria-describedby={form.formState.errors.sortOrder ? `${formId}-sort-order-error` : undefined}
          />
          {form.formState.errors.sortOrder && (
            <span id={`${formId}-sort-order-error`} className="text-xs text-destructive">
              {t("invalidField")}
            </span>
          )}
        </label>
      </div>
      <fieldset
        className="space-y-2"
        aria-describedby={form.formState.errors.purposes ? `${formId}-purposes-error` : undefined}
      >
        <legend className="text-sm font-medium">{t("purposes")}</legend>
        <div className="flex flex-wrap gap-x-5 gap-y-3">
          {listingPurposes.map((purpose) => (
            <label key={purpose} className="inline-flex min-h-8 items-center gap-2 text-sm">
              <Checkbox
                checked={selectedPurposes.includes(purpose)}
                onCheckedChange={(checked) => {
                  const purposes = form.getValues("purposes");
                  form.setValue(
                    "purposes",
                    checked ? [...new Set([...purposes, purpose])] : purposes.filter((current) => current !== purpose),
                    { shouldValidate: true },
                  );
                }}
              />
              {t(`listingPurposes.${purpose}`)}
            </label>
          ))}
        </div>
        {form.formState.errors.purposes && (
          <p id={`${formId}-purposes-error`} className="text-xs text-destructive">
            {t("purposesRequired")}
          </p>
        )}
      </fieldset>
      <ActiveCheckbox
        id={`${formId}-active`}
        label={t("active")}
        checked={isActive}
        onChange={(checked) => form.setValue("isActive", checked)}
      />
      <FormFeedback error={mutation.error} saved={saved} />
      <FormActions
        isPending={mutation.isPending}
        submitLabel={item ? t("saveChanges") : t("create")}
        onCancel={onCancel}
      />
    </form>
  );
}

function PropertyTypeRow({ item }: { item: AdminPropertyTypeResponse }) {
  const t = useTranslations("AdminConfiguration");
  const [editing, setEditing] = useState(false);

  if (editing) {
    return (
      <li className="p-4">
        <PropertyTypeForm
          title={item.name}
          item={item}
          onSave={(values) =>
            adminConfigurationApi.updatePropertyType(item.id, {
              name: values.name,
              sortOrder: values.sortOrder,
              isActive: values.isActive,
              purposes: values.purposes,
            })
          }
          onSaved={() => setEditing(false)}
          onCancel={() => setEditing(false)}
        />
      </li>
    );
  }

  return (
    <li className="flex min-w-0 flex-col gap-3 p-4 sm:flex-row sm:items-start sm:justify-between">
      <div className="min-w-0 space-y-1">
        <div className="flex flex-wrap items-center gap-2">
          <h3 className="font-medium">{item.name}</h3>
          <ActiveBadge isActive={item.isActive} />
        </div>
        <p className="break-all text-xs text-muted-foreground">{item.slug}</p>
        <p className="text-sm text-muted-foreground">
          {t("sortOrderValue", { order: item.sortOrder })} ·{" "}
          {item.purposes.map((purpose) => t(`listingPurposes.${purpose}`)).join(", ")}
        </p>
      </div>
      <Button type="button" variant="outline" size="sm" onClick={() => setEditing(true)}>
        {t("edit")}
      </Button>
    </li>
  );
}
