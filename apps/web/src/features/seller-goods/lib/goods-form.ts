import type { GoodsDraftResponse } from "@repo/contracts";

export type GoodsFormValues = {
  title: string;
  description: string;
  condition: string;
  category: string;
  offerType: string;
  price: string;
  period: string;
  deposit: string;
  countryCode: string;
  stateCode: string;
  cityName: string;
  availability: string;
  make: string;
  model: string;
  year: string;
  mileageKm: string;
  powerType: string;
  brand: string;
  dimensions: string;
  workingCondition: string;
};

export function goodsFormValues(draft: GoodsDraftResponse | null): GoodsFormValues {
  const attributes = draft?.categoryDetails.attributes;
  return {
    title: draft?.title ?? "",
    description: draft?.description ?? "",
    condition: draft?.condition ?? "",
    category: draft?.categoryDetails.category ?? "CARS",
    offerType: draft?.offer.type ?? "SALE",
    price: draft ? (draft.offer.type === "SALE" ? draft.offer.askingPriceInr : draft.offer.priceInr) : "",
    period: draft?.offer.type === "RENT" ? draft.offer.period : "DAY",
    deposit: draft?.offer.type === "RENT" ? (draft.offer.depositInr ?? "") : "",
    countryCode: draft?.countryCode ?? "IN",
    stateCode: draft?.stateCode ?? "PB",
    cityName: draft?.cityName ?? "Pathankot",
    availability: draft?.availability ?? "",
    make: attributes && "make" in attributes ? (attributes.make ?? "") : "",
    model: attributes && "model" in attributes ? (attributes.model ?? "") : "",
    year: attributes && "year" in attributes && attributes.year !== undefined ? String(attributes.year) : "",
    mileageKm:
      attributes && "mileageKm" in attributes && attributes.mileageKm !== undefined ? String(attributes.mileageKm) : "",
    powerType: attributes && "powerType" in attributes ? (attributes.powerType ?? "") : "",
    brand: attributes && "brand" in attributes ? (attributes.brand ?? "") : "",
    dimensions: attributes && "dimensions" in attributes ? (attributes.dimensions ?? "") : "",
    workingCondition: attributes && "workingCondition" in attributes ? (attributes.workingCondition ?? "") : "",
  };
}

function optionalText(value: string) {
  return value.trim() || undefined;
}

function optionalInteger(value: string) {
  if (!value.trim()) return undefined;
  return /^\d+$/.test(value.trim()) ? Number(value) : Number.NaN;
}

export function goodsFormInput(values: GoodsFormValues, draft: GoodsDraftResponse | null) {
  const isVehicle = ["CARS", "MOTORCYCLES_SCOOTERS", "TRACTORS"].includes(values.category);
  const attributes = isVehicle
    ? {
        make: optionalText(values.make),
        model: optionalText(values.model),
        year: optionalInteger(values.year),
        mileageKm: optionalInteger(values.mileageKm),
        powerType: optionalText(values.powerType),
      }
    : values.category === "FURNITURE"
      ? { brand: optionalText(values.brand), dimensions: optionalText(values.dimensions) }
      : {
          brand: optionalText(values.brand),
          workingCondition: optionalText(values.workingCondition),
        };
  const sameLocation =
    draft &&
    values.countryCode === draft.countryCode &&
    values.stateCode === draft.stateCode &&
    values.cityName === draft.cityName;
  return {
    title: values.title,
    description: values.description,
    condition: values.condition,
    categoryDetails: { category: values.category, schemaVersion: 1, attributes },
    offer:
      values.offerType === "RENT"
        ? {
            type: "RENT",
            priceInr: values.price,
            period: values.period,
            depositInr: optionalText(values.deposit),
          }
        : { type: values.offerType, askingPriceInr: values.price },
    countryCode: values.countryCode,
    stateCode: values.stateCode,
    cityName: values.cityName,
    localityId: sameLocation ? draft.localityId : null,
    availability: optionalText(values.availability) ?? null,
  };
}
