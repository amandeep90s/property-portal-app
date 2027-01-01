"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useTranslations } from "next-intl";
import { useId, useState } from "react";
import { useForm, useWatch } from "react-hook-form";

import type { AdminPropertyTypeCreate, AdminPropertyTypeResponse } from "@repo/contracts";
import { adminPropertyTypeCreateSchema } from "@repo/contracts";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";

import { adminConfigurationApi } from "../lib/admin-configuration-api";
import { ActiveBadge, ActiveCheckbox, CatalogPanel, FormActions, FormFeedback } from "./configuration-primitives";

const pageSize = 20;
const listingPurposes = ["SALE", "RENT", "LEASE", "PG"] as const;

export function PropertyTypesPanel() {
  const t = useTranslations("AdminConfiguration");
  const [page, setPage] = useState(1);
  const [dialogOpen, setDialogOpen] = useState(false);
  const [catalogSaved, setCatalogSaved] = useState(false);
  const [selectedItem, setSelectedItem] = useState<AdminPropertyTypeResponse | undefined>();
  const query = useQuery({
    queryKey: ["admin-configuration", "property-types", page],
    queryFn: () => adminConfigurationApi.getPropertyTypes({ page, pageSize }),
    gcTime: 0,
    retry: false,
  });

  return (
    <CatalogPanel
      saved={catalogSaved}
      title={t("propertyTypesTitle")}
      description={t("propertyTypesDescription")}
      query={query}
      page={page}
      onPageChange={setPage}
      emptyMessage={t("propertyTypesEmpty")}
      loadingMessage={t("loadingPropertyTypes")}
      paginationLabel={t("propertyTypesPagination")}
    >
      <div className="flex justify-end">
        <Button
          type="button"
          onClick={() => {
            setCatalogSaved(false);
            setSelectedItem(undefined);
            setDialogOpen(true);
          }}
        >
          {t("createPropertyType")}
        </Button>
      </div>
      {query.data?.items.length ? (
        <div className="overflow-hidden rounded-lg border border-border/70">
          <Table aria-label={t("propertyTypesTitle")} className="[&_th]:h-12 [&_th]:px-4 [&_td]:px-4 [&_td]:py-5">
            <TableHeader>
              <TableRow>
                <TableHead>{t("name")}</TableHead>
                <TableHead>{t("slug")}</TableHead>
                <TableHead>{t("purposes")}</TableHead>
                <TableHead>{t("sortOrder")}</TableHead>
                <TableHead>{t("statusLabel")}</TableHead>
                <TableHead>{t("edit")}</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {query.data.items.map((item) => (
                <PropertyTypeRow
                  key={item.id}
                  item={item}
                  onEdit={() => {
                    setCatalogSaved(false);
                    setSelectedItem(item);
                    setDialogOpen(true);
                  }}
                />
              ))}
            </TableBody>
          </Table>
        </div>
      ) : null}
      <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
        <DialogContent className="max-h-[calc(100dvh-2rem)] max-w-4xl overflow-y-auto sm:max-w-4xl">
          <DialogHeader>
            <DialogTitle>{selectedItem ? t("editPropertyType") : t("createPropertyType")}</DialogTitle>
            <DialogDescription>{t("propertyTypesDescription")}</DialogDescription>
          </DialogHeader>
          <PropertyTypeForm
            item={selectedItem}
            title={selectedItem ? t("editPropertyType") : t("createPropertyType")}
            onSave={
              selectedItem
                ? (values) =>
                    adminConfigurationApi.updatePropertyType(selectedItem.id, {
                      name: values.name,
                      sortOrder: values.sortOrder,
                      isActive: values.isActive,
                      purposes: values.purposes,
                    })
                : adminConfigurationApi.createPropertyType
            }
            onSaved={() => {
              setCatalogSaved(true);
              setDialogOpen(false);
            }}
            onCancel={() => setDialogOpen(false)}
          />
        </DialogContent>
      </Dialog>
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
  const [deactivationValues, setDeactivationValues] = useState<AdminPropertyTypeCreate | null>(null);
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
      method="post"
      className="space-y-4"
      onSubmit={form.handleSubmit((values) => {
        setSaved(false);
        if (mutation.isPending) return;
        if (item?.isActive && !values.isActive) {
          setDeactivationValues(values);
        } else {
          mutation.mutate(values);
        }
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
      <AlertDialog
        open={deactivationValues !== null}
        onOpenChange={(open) => {
          if (!open) setDeactivationValues(null);
        }}
      >
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>{t("deactivateConfirmationTitle")}</AlertDialogTitle>
            <AlertDialogDescription>{t("deactivateConfirmationDescription")}</AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>{t("cancel")}</AlertDialogCancel>
            <AlertDialogAction
              type="button"
              variant="destructive"
              onClick={() => {
                if (deactivationValues) mutation.mutate(deactivationValues);
                setDeactivationValues(null);
              }}
            >
              {t("deactivate")}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </form>
  );
}

function PropertyTypeRow({ item, onEdit }: { item: AdminPropertyTypeResponse; onEdit: () => void }) {
  const t = useTranslations("AdminConfiguration");

  return (
    <TableRow>
      <TableCell className="whitespace-normal font-medium">{item.name}</TableCell>
      <TableCell className="max-w-56 break-all whitespace-normal">{item.slug}</TableCell>
      <TableCell className="max-w-64 whitespace-normal">
        {item.purposes.map((purpose) => t(`listingPurposes.${purpose}`)).join(", ")}
      </TableCell>
      <TableCell>{item.sortOrder}</TableCell>
      <TableCell>
        <ActiveBadge isActive={item.isActive} />
      </TableCell>
      <TableCell>
        <Button type="button" variant="outline" size="sm" onClick={onEdit}>
          {t("edit")}
        </Button>
      </TableCell>
    </TableRow>
  );
}
