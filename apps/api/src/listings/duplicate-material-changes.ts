type DecimalValue = string | { toString(): string } | null;

interface DuplicateMaterialFields {
  title: string;
  description: string;
  purpose: string;
  propertyTypeId: string;
  countryCode: string;
  stateCode: string;
  cityName: string;
  localityId: string | null;
  areaValue: DecimalValue;
  areaSqmNormalized: DecimalValue;
  areaUnit: string | null;
  areaBasis: string;
}

const matchingFields = [
  "title",
  "description",
  "purpose",
  "propertyTypeId",
  "countryCode",
  "stateCode",
  "cityName",
  "localityId",
  "areaValue",
  "areaSqmNormalized",
  "areaUnit",
  "areaBasis",
] as const satisfies readonly (keyof DuplicateMaterialFields)[];

export function duplicateMaterialChanges(before: DuplicateMaterialFields, after: DuplicateMaterialFields): string[] {
  return matchingFields.filter((field) => {
    const first = before[field];
    const second = after[field];
    return first === null || second === null ? first !== second : first.toString() !== second.toString();
  });
}
