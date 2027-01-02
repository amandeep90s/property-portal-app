"use server";

import { City, Country, State } from "country-state-city";
import { z } from "zod";

export type GeoOption = {
  value: string;
  label: string;
};

const countryCodeSchema = z
  .string()
  .trim()
  .toUpperCase()
  .regex(/^[A-Z]{2}$/);

const stateCodeSchema = z
  .string()
  .trim()
  .toUpperCase()
  .regex(/^[A-Z0-9-]{1,10}$/);

let cachedCountries: GeoOption[] | null = null;
const cachedStates = new Map<string, GeoOption[]>();
const cachedCities = new Map<string, GeoOption[]>();

export async function listCountriesAction(): Promise<GeoOption[]> {
  if (cachedCountries) return cachedCountries;
  cachedCountries = Country.getAllCountries()
    .map((country) => ({ value: country.isoCode, label: country.name }))
    .sort((left, right) => left.label.localeCompare(right.label));
  return cachedCountries;
}

export async function listStatesAction(countryCode: string): Promise<GeoOption[]> {
  const parsed = countryCodeSchema.safeParse(countryCode);
  if (!parsed.success) return [];
  const code = parsed.data;
  const cached = cachedStates.get(code);
  if (cached) return cached;
  const states = State.getStatesOfCountry(code)
    .map((state) => ({ value: state.isoCode, label: state.name }))
    .sort((left, right) => left.label.localeCompare(right.label));
  cachedStates.set(code, states);
  return states;
}

export async function listCitiesAction(countryCode: string, stateCode: string): Promise<GeoOption[]> {
  const parsedCountry = countryCodeSchema.safeParse(countryCode);
  const parsedState = stateCodeSchema.safeParse(stateCode);
  if (!parsedCountry.success || !parsedState.success) return [];
  const key = `${parsedCountry.data}:${parsedState.data}`;
  const cached = cachedCities.get(key);
  if (cached) return cached;
  const uniqueNames = [
    ...new Set(City.getCitiesOfState(parsedCountry.data, parsedState.data).map((city) => city.name)),
  ].sort((left, right) => left.localeCompare(right));
  const cities = uniqueNames.map((name) => ({ value: name, label: name }));
  cachedCities.set(key, cities);
  return cities;
}
