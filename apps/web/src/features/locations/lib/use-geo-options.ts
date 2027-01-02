"use client";

import { useQuery } from "@tanstack/react-query";

import { type GeoOption, listCitiesAction, listCountriesAction, listStatesAction } from "./geo-actions";

const EMPTY_OPTIONS: GeoOption[] = [];

export function useGeoCountries(enabled = true) {
  const query = useQuery({
    queryKey: ["geo-countries"],
    queryFn: () => listCountriesAction(),
    enabled,
    staleTime: Infinity,
    gcTime: Infinity,
  });
  return {
    ...query,
    options: query.data ?? EMPTY_OPTIONS,
  };
}

export function useGeoStates(countryCode: string, enabled = true) {
  const normalizedCountry = countryCode.trim().toUpperCase();
  const query = useQuery({
    queryKey: ["geo-states", normalizedCountry],
    queryFn: () => listStatesAction(normalizedCountry),
    enabled: enabled && normalizedCountry.length === 2,
    staleTime: Infinity,
    gcTime: Infinity,
  });
  return {
    ...query,
    options: query.data ?? EMPTY_OPTIONS,
  };
}

export function useGeoCities(countryCode: string, stateCode: string, enabled = true) {
  const normalizedCountry = countryCode.trim().toUpperCase();
  const normalizedState = stateCode.trim().toUpperCase();
  const query = useQuery({
    queryKey: ["geo-cities", normalizedCountry, normalizedState],
    queryFn: () => listCitiesAction(normalizedCountry, normalizedState),
    enabled: enabled && normalizedCountry.length === 2 && normalizedState.length > 0,
    staleTime: Infinity,
    gcTime: Infinity,
  });
  return {
    ...query,
    options: query.data ?? EMPTY_OPTIONS,
  };
}
