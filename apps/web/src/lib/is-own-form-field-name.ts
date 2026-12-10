export function isOwnFormFieldName<T extends object>(
  name: string | undefined,
  values: T,
): name is Extract<keyof T, string> {
  return name !== undefined && Object.prototype.hasOwnProperty.call(values, name);
}
