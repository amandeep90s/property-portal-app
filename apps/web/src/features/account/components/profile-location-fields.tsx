"use client";

import { City, Country, State } from "country-state-city";
import { useTranslations } from "next-intl";
import { useMemo } from "react";
import { type UseFormReturn, useWatch } from "react-hook-form";

import type { ProfileResponse } from "@repo/contracts";
import { FormCombobox } from "@/components/form/form-combobox";
import type { FormOption } from "@/components/form/form-field";

import type { ProfileFormValues } from "./profile-editor";

function withSavedOption(options: FormOption[], value: string, label: string): FormOption[] {
  if (!value || options.some((option) => option.value === value)) return options;
  return [{ value, label }, ...options];
}

export function ProfileLocationFields({
  form,
  profile,
}: {
  form: UseFormReturn<ProfileFormValues>;
  profile: ProfileResponse | null;
}) {
  const t = useTranslations("Account");
  const countryCode = useWatch({ control: form.control, name: "countryCode" });
  const stateCode = useWatch({ control: form.control, name: "stateCode" });
  const savedLocation = profile?.location;
  const countries = useMemo(() => Country.getAllCountries(), []);
  const states = useMemo(() => State.getStatesOfCountry(countryCode), [countryCode]);
  const cities = useMemo(() => City.getCitiesOfState(countryCode, stateCode), [countryCode, stateCode]);

  let countryOptions = countries.map((country) => ({
    value: country.isoCode,
    label: country.name,
  }));
  let stateOptions = states.map((state) => ({ value: state.isoCode, label: state.name }));
  let cityOptions = [...new Set(cities.map((city) => city.name))].map((city) => ({
    value: city,
    label: city,
  }));

  if (savedLocation) {
    countryOptions = withSavedOption(
      countryOptions,
      savedLocation.countryCode,
      t("savedLocation", { name: savedLocation.countryName }),
    );
    if (savedLocation.countryCode === countryCode) {
      stateOptions = withSavedOption(
        stateOptions,
        savedLocation.stateCode,
        t("savedLocation", { name: savedLocation.stateName }),
      );
      if (savedLocation.stateCode === stateCode) {
        cityOptions = withSavedOption(
          cityOptions,
          savedLocation.cityName,
          t("savedLocation", { name: savedLocation.cityName }),
        );
      }
    }
  }

  function changeCountry(value: string) {
    const country = countries.find((item) => item.isoCode === value);
    const savedCountry = savedLocation && value === savedLocation.countryCode ? savedLocation.countryName : "";
    form.setValue("countryName", country?.name ?? savedCountry, { shouldDirty: true });
    form.setValue("stateCode", "", { shouldDirty: true });
    form.setValue("stateName", "", { shouldDirty: true });
    form.setValue("cityName", "", { shouldDirty: true });
    form.clearErrors(["countryCode", "stateCode", "cityName"]);
  }

  function changeState(value: string) {
    const state = states.find((item) => item.isoCode === value);
    const savedState = savedLocation && value === savedLocation.stateCode ? savedLocation.stateName : "";
    form.setValue("stateName", state?.name ?? savedState, { shouldDirty: true });
    form.setValue("cityName", "", { shouldDirty: true });
    form.clearErrors(["stateCode", "cityName"]);
  }

  return (
    <>
      <FormCombobox
        control={form.control}
        name="countryCode"
        label={t("country")}
        requiredIndicator
        aria-required
        options={countryOptions}
        placeholder={t("selectCountry")}
        emptyMessage={t("noLocationOptions")}
        onValueChange={changeCountry}
      />
      <FormCombobox
        control={form.control}
        name="stateCode"
        label={t("state")}
        requiredIndicator
        aria-required
        options={stateOptions}
        placeholder={t("selectState")}
        emptyMessage={t("noLocationOptions")}
        description={countryCode && stateOptions.length === 0 ? t("noStatesAvailable") : undefined}
        readOnly={!countryCode}
        onValueChange={changeState}
      />
      <FormCombobox
        control={form.control}
        name="cityName"
        label={t("city")}
        requiredIndicator
        aria-required
        options={cityOptions}
        placeholder={t("selectCity")}
        emptyMessage={t("noLocationOptions")}
        description={stateCode && cityOptions.length === 0 ? t("noCitiesAvailable") : undefined}
        readOnly={!countryCode || !stateCode}
        onValueChange={() => form.clearErrors("cityName")}
      />
    </>
  );
}
