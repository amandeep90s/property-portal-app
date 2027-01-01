"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { City, Country, State } from "country-state-city";
import { useTranslations } from "next-intl";
import { useId, useMemo, useState } from "react";
import { useForm, useWatch } from "react-hook-form";
import { z } from "zod";

import type { AdminLocalityResponse } from "@repo/contracts";
import { adminLocalityCreateSchema } from "@repo/contracts";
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
import {
  Combobox,
  ComboboxContent,
  ComboboxEmpty,
  ComboboxInput,
  ComboboxItem,
  ComboboxList,
} from "@/components/ui/combobox";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Textarea } from "@/components/ui/textarea";

import { adminConfigurationApi } from "../lib/admin-configuration-api";
import { type LocalityScope, localityScopeKey } from "../lib/locality-scopes";
import {
  ActiveBadge,
  ActiveCheckbox,
  CatalogPanel,
  FormActions,
  FormFeedback,
  TextField,
} from "./configuration-primitives";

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

export function LocalitiesPanel({ scopes }: { scopes: LocalityScope[] | null }) {
  const t = useTranslations("AdminConfiguration");
  const [page, setPage] = useState(1);
  const [dialogOpen, setDialogOpen] = useState(false);
  const [catalogSaved, setCatalogSaved] = useState(false);
  const [selectedItem, setSelectedItem] = useState<AdminLocalityResponse | undefined>();
  const query = useQuery({
    queryKey: ["admin-configuration", "localities", page],
    queryFn: () => adminConfigurationApi.getLocalities({ page, pageSize }),
    gcTime: 0,
    retry: false,
  });

  return (
    <CatalogPanel
      saved={catalogSaved}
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
          disabled={scopes !== null && scopes.length === 0}
          onClick={() => {
            setCatalogSaved(false);
            setSelectedItem(undefined);
            setDialogOpen(true);
          }}
        >
          {t("createLocality")}
        </Button>
      </div>
      {query.data?.items.length ? (
        <div className="overflow-hidden rounded-lg border border-border/70">
          <Table aria-label={t("localitiesTitle")} className="[&_th]:h-12 [&_th]:px-4 [&_td]:px-4 [&_td]:py-5">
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
            <DialogTitle>{selectedItem ? t("editLocality") : t("createLocality")}</DialogTitle>
            <DialogDescription>{t("localityIdentityNotice")}</DialogDescription>
          </DialogHeader>
          <LocalityForm
            item={selectedItem}
            scopes={scopes}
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

function LocalityForm({
  title,
  item,
  scopes,
  onSave,
  onSaved,
  onCancel,
}: Readonly<{
  title: string;
  item?: AdminLocalityResponse;
  scopes: LocalityScope[] | null;
  onSave: (values: LocalityFormOutput) => Promise<unknown>;
  onSaved?: () => void;
  onCancel?: () => void;
}>) {
  const t = useTranslations("AdminConfiguration");
  const comboT = useTranslations("Combobox");
  const locationT = useTranslations("Account");
  const queryClient = useQueryClient();
  const formId = useId();
  const [saved, setSaved] = useState(false);
  const [deactivationValues, setDeactivationValues] = useState<LocalityFormOutput | null>(null);
  const scopeOptions = (scopes ?? []).map((scope) => ({
    value: localityScopeKey(scope),
    label: [scope.cityName, scope.stateCode, scope.countryCode].join(", "),
    scope,
  }));
  const [selectedScope, setSelectedScope] = useState(scopeOptions[0]?.value ?? "");
  const initialScope = scopeOptions[0]?.scope;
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
          countryCode: initialScope?.countryCode ?? "IN",
          stateCode: initialScope?.stateCode ?? "PB",
          cityName: initialScope?.cityName ?? "",
          name: "",
          slug: "",
          aliases: "",
          postalCode: "",
          isActive: true,
        },
  });
  const isActive = useWatch({ control: form.control, name: "isActive" });
  const countryCode = useWatch({ control: form.control, name: "countryCode" });
  const stateCode = useWatch({ control: form.control, name: "stateCode" });
  const cityName = useWatch({ control: form.control, name: "cityName" });
  const countries = useMemo(
    () => Country.getAllCountries().map((country) => ({ value: country.isoCode, label: country.name })),
    [],
  );
  const states = useMemo(
    () => State.getStatesOfCountry(countryCode).map((state) => ({ value: state.isoCode, label: state.name })),
    [countryCode],
  );
  const cities = useMemo(
    () =>
      [...new Set(City.getCitiesOfState(countryCode, stateCode).map((city) => city.name))].map((city) => ({
        value: city,
        label: city,
      })),
    [countryCode, stateCode],
  );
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
        <p className="text-sm text-muted-foreground">{t("localityIdentityNotice")}</p>
      </div>
      {!item && scopes !== null && (
        <div className="grid gap-1 text-sm font-medium">
          <label htmlFor={`${formId}-scope`}>{t("authorizedCity")}</label>
          <Combobox
            items={scopeOptions}
            value={scopeOptions.find((option) => option.value === selectedScope) ?? null}
            onValueChange={(option) => {
              if (!option) return;
              setSelectedScope(option.value);
              form.setValue("countryCode", option.scope.countryCode);
              form.setValue("stateCode", option.scope.stateCode);
              form.setValue("cityName", option.scope.cityName);
            }}
            itemToStringLabel={(option) => option.label}
            isItemEqualToValue={(left, right) => left.value === right.value}
          >
            <ComboboxInput id={`${formId}-scope`} />
            <ComboboxContent>
              <ComboboxEmpty>{comboT("noOptions")}</ComboboxEmpty>
              <ComboboxList>
                {(option: (typeof scopeOptions)[number]) => (
                  <ComboboxItem key={option.value} value={option}>
                    {option.label}
                  </ComboboxItem>
                )}
              </ComboboxList>
            </ComboboxContent>
          </Combobox>
        </div>
      )}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {!item && scopes === null ? (
          <>
            <LocationCombobox
              id={`${formId}-country`}
              label={t("countryCode")}
              options={countries}
              value={countryCode}
              error={form.formState.errors.countryCode}
              placeholder={locationT("selectCountry")}
              emptyMessage={locationT("noLocationOptions")}
              onChange={(value) => {
                form.setValue("countryCode", value, { shouldDirty: true, shouldValidate: true });
                form.setValue("stateCode", "", { shouldDirty: true });
                form.setValue("cityName", "", { shouldDirty: true });
                form.clearErrors(["stateCode", "cityName"]);
              }}
            />
            <LocationCombobox
              id={`${formId}-state`}
              label={t("stateCode")}
              options={states}
              value={stateCode}
              error={form.formState.errors.stateCode}
              placeholder={locationT("selectState")}
              emptyMessage={locationT("noLocationOptions")}
              disabled={!countryCode}
              onChange={(value) => {
                form.setValue("stateCode", value, { shouldDirty: true, shouldValidate: true });
                form.setValue("cityName", "", { shouldDirty: true });
                form.clearErrors("cityName");
              }}
            />
            <LocationCombobox
              id={`${formId}-city`}
              label={t("cityName")}
              options={cities}
              value={cityName}
              error={form.formState.errors.cityName}
              placeholder={locationT("selectCity")}
              emptyMessage={locationT("noLocationOptions")}
              disabled={!countryCode || !stateCode}
              onChange={(value) => form.setValue("cityName", value, { shouldDirty: true, shouldValidate: true })}
            />
          </>
        ) : (
          <>
            <TextField id={`${formId}-country`} label={t("countryCode")} error={form.formState.errors.countryCode}>
              <Input
                id={`${formId}-country`}
                maxLength={2}
                readOnly={Boolean(item) || scopes !== null}
                {...form.register("countryCode")}
                aria-invalid={Boolean(form.formState.errors.countryCode)}
                aria-describedby={form.formState.errors.countryCode ? `${formId}-country-error` : undefined}
              />
            </TextField>
            <TextField id={`${formId}-state`} label={t("stateCode")} error={form.formState.errors.stateCode}>
              <Input
                id={`${formId}-state`}
                maxLength={12}
                readOnly={Boolean(item) || scopes !== null}
                {...form.register("stateCode")}
                aria-invalid={Boolean(form.formState.errors.stateCode)}
                aria-describedby={form.formState.errors.stateCode ? `${formId}-state-error` : undefined}
              />
            </TextField>
            <TextField id={`${formId}-city`} label={t("cityName")} error={form.formState.errors.cityName}>
              <Input
                id={`${formId}-city`}
                readOnly={Boolean(item) || scopes !== null}
                {...form.register("cityName")}
                aria-invalid={Boolean(form.formState.errors.cityName)}
                aria-describedby={form.formState.errors.cityName ? `${formId}-city-error` : undefined}
              />
            </TextField>
          </>
        )}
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

function LocationCombobox({
  id,
  label,
  options,
  value,
  error,
  placeholder,
  emptyMessage,
  disabled = false,
  onChange,
}: {
  id: string;
  label: string;
  options: { value: string; label: string }[];
  value: string;
  error?: import("react-hook-form").FieldError;
  placeholder: string;
  emptyMessage: string;
  disabled?: boolean;
  onChange: (value: string) => void;
}) {
  return (
    <TextField id={id} label={label} error={error}>
      <Combobox
        items={options}
        value={options.find((option) => option.value === value) ?? null}
        onValueChange={(option) => onChange(option?.value ?? "")}
        itemToStringLabel={(option) => option.label}
        isItemEqualToValue={(left, right) => left.value === right.value}
        disabled={disabled}
      >
        <ComboboxInput
          id={id}
          placeholder={placeholder}
          disabled={disabled}
          aria-invalid={Boolean(error)}
          aria-describedby={error ? `${id}-error` : undefined}
          showClear
        />
        <ComboboxContent>
          <ComboboxEmpty>{emptyMessage}</ComboboxEmpty>
          <ComboboxList>
            {(option: (typeof options)[number]) => (
              <ComboboxItem key={option.value} value={option}>
                {option.label}
              </ComboboxItem>
            )}
          </ComboboxList>
        </ComboboxContent>
      </Combobox>
    </TextField>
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
