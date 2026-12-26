"use client";

import { useId } from "react";
import { Controller, type FieldPathByValue, type FieldValues } from "react-hook-form";

import type { FormFieldProps } from "@/components/form/form-field";
import { RequiredIndicator } from "@/components/form/required-indicator";
import { Checkbox } from "@/components/ui/checkbox";
import { Field, FieldContent, FieldDescription, FieldError, FieldLabel } from "@/components/ui/field";

export function FormCheckbox<T extends FieldValues, N extends FieldPathByValue<T, boolean>>(
  props: FormFieldProps<T, N>,
) {
  const id = useId();
  const { control, name, label, description, requiredIndicator, requiredIndicatorDescription, disabled, formatError } =
    props;

  return (
    <Controller
      control={control}
      name={name}
      disabled={disabled}
      render={({ field, fieldState }) => {
        const descriptionId = description ? `${id}-description` : undefined;
        const message = fieldState.error?.message || fieldState.error?.type;
        const errorId = message ? `${id}-error` : undefined;
        const describedBy = [descriptionId, errorId].filter(Boolean).join(" ") || undefined;

        return (
          <Field data-invalid={fieldState.invalid} data-disabled={field.disabled} orientation="horizontal">
            <Checkbox
              id={id}
              name={field.name}
              checked={field.value}
              onCheckedChange={field.onChange}
              onBlur={field.onBlur}
              inputRef={field.ref}
              disabled={field.disabled}
              aria-invalid={fieldState.invalid}
              aria-describedby={describedBy}
              className="mt-0.5"
            />
            <FieldContent>
              <FieldLabel htmlFor={id}>
                {label}
                {requiredIndicator && <RequiredIndicator />}
                {requiredIndicator && requiredIndicatorDescription && (
                  <span className="sr-only"> {requiredIndicatorDescription}</span>
                )}
              </FieldLabel>
              {description && <FieldDescription id={descriptionId}>{description}</FieldDescription>}
              {message && <FieldError id={errorId}>{formatError ? formatError(message) : message}</FieldError>}
            </FieldContent>
          </Field>
        );
      }}
    />
  );
}
