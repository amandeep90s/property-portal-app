import type { GoodsCategoryDetails } from "@repo/contracts";

type AttributeName =
  "make" | "model" | "year" | "mileageKm" | "powerType" | "brand" | "dimensions" | "workingCondition";

export function goodsDisplayDetails(details: GoodsCategoryDetails, locale: string) {
  const result: Array<{ name: AttributeName; value: string }> = [];
  function add(name: AttributeName, value: string | number | undefined) {
    if (value !== undefined) {
      result.push({
        name,
        value:
          typeof value === "number" && name === "mileageKm"
            ? new Intl.NumberFormat(locale).format(value)
            : String(value),
      });
    }
  }

  switch (details.category) {
    case "CARS":
    case "MOTORCYCLES_SCOOTERS":
    case "TRACTORS":
      add("make", details.attributes.make);
      add("model", details.attributes.model);
      add("year", details.attributes.year);
      add("mileageKm", details.attributes.mileageKm);
      add("powerType", details.attributes.powerType);
      break;
    case "FURNITURE":
      add("brand", details.attributes.brand);
      add("dimensions", details.attributes.dimensions);
      break;
    case "APPLIANCES":
    case "ELECTRONICS":
    case "TOOLS":
      add("brand", details.attributes.brand);
      add("workingCondition", details.attributes.workingCondition);
      break;
  }
  return result;
}
