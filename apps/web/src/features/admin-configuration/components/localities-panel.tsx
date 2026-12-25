"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import type { AdminLocalityResponse } from "@repo/contracts";
import { adminLocalityCreateSchema } from "@repo/contracts";
import { useTranslations } from "next-intl";
import { useId, useState } from "react";
import { useForm, useWatch } from "react-hook-form";
import { z } from "zod";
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
import { Textarea } from "@/components/ui/textarea";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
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

const localityFormSchema = adminLocalityCreateSchema.extend({
  countryCode: z
    .string()
    .trim()
    .length(2)
    .transform((value) => value.toUpperCase()),
  stateCode: z
    .string()
    .trim()
    .min(1)
    .max(12)
    .transform((value) => value.toUpperCase()),
  aliases: z
    .string()
    .transform((value) =>
      value
        .split("\n")
        .map((alias) => alias.trim())
        .filter(Boolean),
    )
    .pipe(adminLocalityCreateSchema.shape.aliases),
  postalCode: z
    .string()
    .trim()
    .max(20)
    .transform((value) => value || null),
});

type LocalityFormInput = z.input<typeof localityFormSchema>;
type LocalityFormOutput = z.output<typeof localityFormSchema>;

export function LocalitiesPanel() {
  const t = useTranslations("AdminConfiguration");
  const [page, setPage] = useState(1);
  const [dialogOpen, setDialogOpen] = useState(false);
  const [selectedItem, setSelectedItem] = useState<AdminLocalityResponse | undefined>();
  const query = useQuery({
    queryKey: ["admin-configuration", "localities", page],
    queryFn: () => adminConfigurationApi.getLocalities({ page, pageSize }),
    gcTime: 0,
    retry: false,
  });

  return (
    <CatalogPanel
      title={t("localitiesTitle")}
      description={t("localitiesDescription")}
      query={query}
      page={page}
      onPageChange={setPage}
      emptyMessage={t("localitiesEmpty")}
      loadingMessage={t("loadingLocalities")}
      paginationLabel={t("localitiesPagination")}
    >
      <Alert>
        <AlertDescription>{t("localityScopeNotice")}</AlertDescription>
      </Alert>
      <div className="flex justify-end">
        <Button
          type="button"
          onClick={() => {
            setSelectedItem(undefined);
            setDialogOpen(true);
          }}
        >
          {t("createLocality")}
        </Button>
      </div>
      {query.data?.items.length ? (
        <div className="overflow-hidden rounded-lg border border-border/70">
          <Table aria-label={t("localitiesTitle")}>
            <TableHeader>
              <TableRow>
                <TableHead>{t("name")}</TableHead>
                <TableHead>{t("cityName")}</TableHead>
                <TableHead>{t("slug")}</TableHead>
                <TableHead>{t("postalCode")}</TableHead>
                <TableHead>{t("statusLabel")}</TableHead>
                <TableHead>{t("edit")}</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {query.data.items.map((item) => (
                <LocalityRow
                  key={item.id}
                  item={item}
                  onEdit={() => {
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
            <DialogTitle>{selectedItem ? t("editLocality") : t("createLocality")}</DialogTitle>
            <DialogDescription>{t("localityIdentityNotice")}</DialogDescription>
          </DialogHeader>
          <LocalityForm
            item={selectedItem}
            title={selectedItem ? t("editLocality") : t("createLocality")}
            onSave={
              selectedItem
                ? (values) =>
                    adminConfigurationApi.updateLocality(selectedItem.id, {
                      name: values.name,
                      aliases: values.aliases,
                      postalCode: values.postalCode,
                      isActive: values.isActive,
                    })
                : adminConfigurationApi.createLocality
            }
            onSaved={() => setDialogOpen(false)}
            onCancel={() => setDialogOpen(false)}
          />
        </DialogContent>
      </Dialog>
    </CatalogPanel>
  );
}

function LocalityForm({
  title,
  item,
  onSave,
  onSaved,
  onCancel,
}: Readonly<{
  title: string;
  item?: AdminLocalityResponse;
  onSave: (values: LocalityFormOutput) => Promise<unknown>;
  onSaved?: () => void;
  onCancel?: () => void;
}>) {
  const t = useTranslations("AdminConfiguration");
  const queryClient = useQueryClient();
  const formId = useId();
  const [saved, setSaved] = useState(false);
  const [deactivationValues, setDeactivationValues] = useState<LocalityFormOutput | null>(null);
  const form = useForm<LocalityFormInput, unknown, LocalityFormOutput>({
    resolver: zodResolver(localityFormSchema),
    defaultValues: item
      ? {
          countryCode: item.countryCode,
          stateCode: item.stateCode,
          cityName: item.cityName,
          name: item.name,
          slug: item.slug,
          aliases: item.aliases.join("\n"),
          postalCode: item.postalCode ?? "",
          isActive: item.isActive,
        }
      : {
          countryCode: "IN",
          stateCode: "PB",
          cityName: "",
          name: "",
          slug: "",
          aliases: "",
          postalCode: "",
          isActive: true,
        },
  });
  const isActive = useWatch({ control: form.control, name: "isActive" });
  const mutation = useMutation({
    mutationFn: onSave,
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: ["admin-configuration", "localities"] });
      form.reset();
      setSaved(true);
      onSaved?.();
    },
  });

  return (
    <form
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
        <p className="text-sm text-muted-foreground">{t("localityIdentityNotice")}</p>
      </div>
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        <TextField id={`${formId}-country`} label={t("countryCode")} error={form.formState.errors.countryCode}>
          <Input
            id={`${formId}-country`}
            maxLength={2}
            readOnly={Boolean(item)}
            {...form.register("countryCode")}
            aria-invalid={Boolean(form.formState.errors.countryCode)}
            aria-describedby={form.formState.errors.countryCode ? `${formId}-country-error` : undefined}
          />
        </TextField>
        <TextField id={`${formId}-state`} label={t("stateCode")} error={form.formState.errors.stateCode}>
          <Input
            id={`${formId}-state`}
            maxLength={12}
            readOnly={Boolean(item)}
            {...form.register("stateCode")}
            aria-invalid={Boolean(form.formState.errors.stateCode)}
            aria-describedby={form.formState.errors.stateCode ? `${formId}-state-error` : undefined}
          />
        </TextField>
        <TextField id={`${formId}-city`} label={t("cityName")} error={form.formState.errors.cityName}>
          <Input
            id={`${formId}-city`}
            readOnly={Boolean(item)}
            {...form.register("cityName")}
            aria-invalid={Boolean(form.formState.errors.cityName)}
            aria-describedby={form.formState.errors.cityName ? `${formId}-city-error` : undefined}
          />
        </TextField>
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
        <TextField id={`${formId}-postal-code`} label={t("postalCode")} error={form.formState.errors.postalCode}>
          <Input
            id={`${formId}-postal-code`}
            maxLength={20}
            {...form.register("postalCode")}
            aria-invalid={Boolean(form.formState.errors.postalCode)}
            aria-describedby={form.formState.errors.postalCode ? `${formId}-postal-code-error` : undefined}
          />
        </TextField>
        <TextField id={`${formId}-aliases`} label={t("aliases")} error={form.formState.errors.aliases}>
          <Textarea
            id={`${formId}-aliases`}
            {...form.register("aliases")}
            aria-invalid={Boolean(form.formState.errors.aliases)}
            aria-describedby={form.formState.errors.aliases ? `${formId}-aliases-error` : undefined}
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

function LocalityRow({ item, onEdit }: { item: AdminLocalityResponse; onEdit: () => void }) {
  const t = useTranslations("AdminConfiguration");

  return (
    <TableRow>
      <TableCell className="whitespace-normal font-medium">
        {item.name}
        {item.aliases.length > 0 && (
          <p className="mt-1 wrap-break-word text-xs font-normal text-muted-foreground">{item.aliases.join(", ")}</p>
        )}
      </TableCell>
      <TableCell className="whitespace-normal">
        {[item.cityName, item.stateCode, item.countryCode].join(", ")}
      </TableCell>
      <TableCell className="max-w-56 break-all whitespace-normal">{item.slug}</TableCell>
      <TableCell>{item.postalCode || "—"}</TableCell>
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
