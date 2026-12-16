import { DEFAULT_GOODS_CITY_NAME, DEFAULT_GOODS_STATE_CODE } from "./goods-search-locations";

export const goodsFilterKeys = [
  "q",
  "category",
  "offerType",
  "rentalPeriod",
  "condition",
  "stateCode",
  "cityName",
  "minPriceInr",
  "maxPriceInr",
  "makeOrBrand",
  "model",
  "powerType",
  "minYear",
  "maxYear",
  "maxMileageKm",
  "sort",
] as const;

export type GoodsSearchValues = Record<(typeof goodsFilterKeys)[number], string>;
type SearchParams = Record<string, string | string[] | null | undefined>;

export const defaultGoodsSearchValues: GoodsSearchValues = {
  q: "",
  category: "",
  offerType: "",
  rentalPeriod: "",
  condition: "",
  stateCode: DEFAULT_GOODS_STATE_CODE,
  cityName: DEFAULT_GOODS_CITY_NAME,
  minPriceInr: "",
  maxPriceInr: "",
  makeOrBrand: "",
  model: "",
  powerType: "",
  minYear: "",
  maxYear: "",
  maxMileageKm: "",
  sort: "NEWEST",
};

export function goodsSearchValues(params: SearchParams): GoodsSearchValues {
  const values = { ...defaultGoodsSearchValues };
  for (const key of goodsFilterKeys) {
    const value = params[key];
    if (typeof value === "string") values[key] = value;
  }
  if (params.stateCode != null && params.cityName == null) values.cityName = "";
  return values;
}

export function goodsSearchInput(params: SearchParams) {
  const input: Record<string, string | string[]> = {};
  for (const key of [...goodsFilterKeys, "page"]) {
    const value = params[key];
    if (value != null && !(typeof value === "string" && !value.trim())) input[key] = value;
  }
  if (params.stateCode == null) input.stateCode = DEFAULT_GOODS_STATE_CODE;
  if (params.cityName == null && params.stateCode == null) input.cityName = DEFAULT_GOODS_CITY_NAME;
  return input;
}
