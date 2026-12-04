import { City, Country, State } from "country-state-city";

export function resolveCatalogLocation(
  countryInput: string,
  stateInput: string,
  cityInput: string,
) {
  const countryCode = countryInput.trim().toUpperCase();
  const stateCode = stateInput.trim().toUpperCase();
  const cityName = cityInput.trim().normalize("NFC").toLowerCase();
  const country = Country.getCountryByCode(countryCode);
  const state = State.getStateByCodeAndCountry(stateCode, countryCode);
  if (!country || !state) return null;
  const city = City.getCitiesOfState(countryCode, stateCode).find(
    (item) => item.name.normalize("NFC").toLowerCase() === cityName,
  );
  if (!city) return null;
  return {
    countryCode,
    countryName: country.name,
    stateCode,
    stateName: state.name,
    cityName: city.name,
  };
}
