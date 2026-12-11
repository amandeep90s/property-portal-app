"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import type { AdminServicesQuery, ServiceCategoryAdminResponse } from "@repo/contracts";
import { serviceCategoryAdminCreateSchema } from "@repo/contracts";
import { useTranslations } from "next-intl";
import { useId, useState } from "react";
import { useForm, useWatch } from "react-hook-form";
import { z } from "zod";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  ActiveBadge,
  ActiveCheckbox,
  CatalogPanel,
  FormActions,
  FormFeedback,
  TextField,
} from "./configuration-primitives";
import { adminConfigurationApi } from "../lib/admin-configuration-api";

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
  const query = useQuery({
    queryKey: ["admin-configuration", "service-categories", page],
    queryFn: () => adminConfigurationApi.getServiceCategories({ page, pageSize } satisfies AdminServicesQuery),
    gcTime: 0,
    retry: false,
  });

  return (
    <CatalogPanel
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
      <ServiceCategoryForm title={t("createServiceCategory")} onSave={adminConfigurationApi.createServiceCategory} />
      {query.data?.items.length ? (
        <ul className="divide-y divide-border rounded-lg border border-border">
          {query.data.items.map((item) => (
            <ServiceCategoryRow key={item.id} item={item} />
          ))}
        </ul>
      ) : null}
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
    </form>
  );
}

function ServiceCategoryRow({ item }: { item: ServiceCategoryAdminResponse }) {
  const t = useTranslations("AdminConfiguration");
  const [editing, setEditing] = useState(false);

  if (editing) {
    return (
      <li className="p-4">
        <ServiceCategoryForm
          title={item.name}
          item={item}
          onSave={(values) =>
            adminConfigurationApi.updateServiceCategory(item.id, {
              name: values.name,
              icon: values.icon,
              isActive: values.isActive,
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
        <p className="break-all text-xs text-muted-foreground">
          {item.slug}
          {item.icon ? ` · ${item.icon}` : ""}
        </p>
      </div>
      <Button type="button" variant="outline" size="sm" onClick={() => setEditing(true)}>
        {t("edit")}
      </Button>
    </li>
  );
}
