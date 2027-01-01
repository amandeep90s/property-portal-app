"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useTranslations } from "next-intl";
import { useId, useState } from "react";
import { useForm, useWatch } from "react-hook-form";
import { z } from "zod";

import type { AdminServicesQuery, ServiceCategoryAdminResponse } from "@repo/contracts";
import { serviceCategoryAdminCreateSchema } from "@repo/contracts";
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
} from "@/components/ui/alert-dialog";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";

import { adminConfigurationApi } from "../lib/admin-configuration-api";
import {
  ActiveBadge,
  ActiveCheckbox,
  CatalogPanel,
  FormActions,
  FormFeedback,
  TextField,
} from "./configuration-primitives";

const pageSize = 20;

const serviceCategoryFormSchema = serviceCategoryAdminCreateSchema.extend({
  icon: z
    .string()
    .transform((value) => value.trim() || null)
    .pipe(serviceCategoryAdminCreateSchema.shape.icon),
});

type ServiceCategoryFormInput = z.input<typeof serviceCategoryFormSchema>;
type ServiceCategoryFormOutput = z.output<typeof serviceCategoryFormSchema>;

export function ServiceCategoriesPanel() {
  const t = useTranslations("AdminConfiguration");
  const [page, setPage] = useState(1);
  const [dialogOpen, setDialogOpen] = useState(false);
  const [catalogSaved, setCatalogSaved] = useState(false);
  const [selectedItem, setSelectedItem] = useState<ServiceCategoryAdminResponse | undefined>();
  const query = useQuery({
    queryKey: ["admin-configuration", "service-categories", page],
    queryFn: () => adminConfigurationApi.getServiceCategories({ page, pageSize } satisfies AdminServicesQuery),
    gcTime: 0,
    retry: false,
  });

  return (
    <CatalogPanel
      saved={catalogSaved}
      title={t("serviceCategoriesTitle")}
      description={t("serviceCategoriesDescription")}
      query={query}
      page={page}
      onPageChange={setPage}
      emptyMessage={t("serviceCategoriesEmpty")}
      loadingMessage={t("loadingServiceCategories")}
      paginationLabel={t("serviceCategoriesPagination")}
    >
      <Alert>
        <AlertDescription>{t("serviceCategoriesP1Notice")}</AlertDescription>
      </Alert>
      <div className="flex justify-end">
        <Button
          type="button"
          onClick={() => {
            setCatalogSaved(false);
            setSelectedItem(undefined);
            setDialogOpen(true);
          }}
        >
          {t("createServiceCategory")}
        </Button>
      </div>
      {query.data?.items.length ? (
        <div className="overflow-hidden rounded-lg border border-border/70">
          <Table aria-label={t("serviceCategoriesTitle")} className="[&_th]:h-12 [&_th]:px-4 [&_td]:px-4 [&_td]:py-5">
            <TableHeader>
              <TableRow>
                <TableHead>{t("name")}</TableHead>
                <TableHead>{t("slug")}</TableHead>
                <TableHead>{t("icon")}</TableHead>
                <TableHead>{t("statusLabel")}</TableHead>
                <TableHead>{t("edit")}</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {query.data.items.map((item) => (
                <ServiceCategoryRow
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
            <DialogTitle>{selectedItem ? t("editServiceCategory") : t("createServiceCategory")}</DialogTitle>
            <DialogDescription>{t("serviceCategoriesDescription")}</DialogDescription>
          </DialogHeader>
          <ServiceCategoryForm
            item={selectedItem}
            title={selectedItem ? t("editServiceCategory") : t("createServiceCategory")}
            onSave={
              selectedItem
                ? (values) =>
                    adminConfigurationApi.updateServiceCategory(selectedItem.id, {
                      name: values.name,
                      icon: values.icon,
                      isActive: values.isActive,
                    })
                : adminConfigurationApi.createServiceCategory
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

function ServiceCategoryForm({
  title,
  item,
  onSave,
  onSaved,
  onCancel,
}: Readonly<{
  title: string;
  item?: ServiceCategoryAdminResponse;
  onSave: (values: ServiceCategoryFormOutput) => Promise<unknown>;
  onSaved?: () => void;
  onCancel?: () => void;
}>) {
  const t = useTranslations("AdminConfiguration");
  const queryClient = useQueryClient();
  const formId = useId();
  const [saved, setSaved] = useState(false);
  const [deactivationValues, setDeactivationValues] = useState<ServiceCategoryFormOutput | null>(null);
  const form = useForm<ServiceCategoryFormInput, unknown, ServiceCategoryFormOutput>({
    resolver: zodResolver(serviceCategoryFormSchema),
    defaultValues: item
      ? { name: item.name, slug: item.slug, icon: item.icon ?? "", isActive: item.isActive }
      : { name: "", slug: "", icon: "", isActive: true },
  });
  const isActive = useWatch({ control: form.control, name: "isActive" });
  const mutation = useMutation({
    mutationFn: onSave,
    onSuccess: async () => {
      await queryClient.invalidateQueries({
        queryKey: ["admin-configuration", "service-categories"],
      });
      form.reset();
      setSaved(true);
      onSaved?.();
    },
  });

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
        <TextField id={`${formId}-name`} label={t("name")} error={form.formState.errors.name}>
          <Input
            id={`${formId}-name`}
            {...form.register("name")}
            aria-invalid={Boolean(form.formState.errors.name)}
            aria-describedby={form.formState.errors.name ? `${formId}-name-error` : undefined}
          />
        </TextField>
        <TextField id={`${formId}-slug`} label={t("slug")} error={form.formState.errors.slug}>
          <Input
            id={`${formId}-slug`}
            readOnly={Boolean(item)}
            pattern="[a-z0-9]+(?:-[a-z0-9]+)*"
            {...form.register("slug")}
            aria-invalid={Boolean(form.formState.errors.slug)}
            aria-describedby={form.formState.errors.slug ? `${formId}-slug-error` : undefined}
          />
        </TextField>
        <TextField id={`${formId}-icon`} label={t("icon")} error={form.formState.errors.icon}>
          <Input
            id={`${formId}-icon`}
            {...form.register("icon")}
            aria-invalid={Boolean(form.formState.errors.icon)}
            aria-describedby={form.formState.errors.icon ? `${formId}-icon-error` : undefined}
          />
        </TextField>
      </div>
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

function ServiceCategoryRow({ item, onEdit }: { item: ServiceCategoryAdminResponse; onEdit: () => void }) {
  const t = useTranslations("AdminConfiguration");

  return (
    <TableRow>
      <TableCell className="whitespace-normal font-medium">{item.name}</TableCell>
      <TableCell className="max-w-56 break-all whitespace-normal">{item.slug}</TableCell>
      <TableCell className="max-w-48 break-all whitespace-normal">{item.icon || "—"}</TableCell>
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
