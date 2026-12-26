"use client";

import { type ReactNode, useId } from "react";
import {
  type Control,
  Controller,
  type ControllerFieldState,
  type ControllerRenderProps,
  type FieldPath,
  type FieldValues,
} from "react-hook-form";

import { RequiredIndicator } from "@/components/form/required-indicator";
import { Field, FieldDescription, FieldError, FieldLabel, FieldTitle } from "@/components/ui/field";

export type FormOption = { value: string; label: string; disabled?: boolean };

export type FormFieldProps<T extends FieldValues, N extends FieldPath<T>> = {
  control: Control<T>;
  name: N;
  label: string;
  description?: string;
  labelAction?: ReactNode;
  labelSuffix?: ReactNode;
  requiredIndicator?: boolean;
  requiredIndicatorDescription?: string;
  disabled?: boolean;
  formatError?: (message: string) => string;
  group?: boolean;
  orientation?: "vertical" | "horizontal";
};

export type FormFieldRenderProps<T extends FieldValues, N extends FieldPath<T>> = {
  field: ControllerRenderProps<T, N>;
  fieldState: ControllerFieldState;
  id: string;
  describedBy: string | undefined;
};

export function FormField<T extends FieldValues, N extends FieldPath<T>>({
  control,
  name,
  label,
  description,
  labelAction,
  labelSuffix,
  requiredIndicator = false,
  requiredIndicatorDescription,
  disabled,
  formatError,
  group = false,
  orientation = "vertical",
  children,
}: FormFieldProps<T, N> & {
  children: (props: FormFieldRenderProps<T, N>) => ReactNode;
}) {
  const id = useId();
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
          <Field data-invalid={fieldState.invalid} data-disabled={field.disabled} orientation={orientation}>
            <div
              className={
                orientation === "horizontal" ? "flex items-center gap-3" : "flex items-center justify-between gap-3"
              }
            >
              <div className="flex items-center gap-2">
                {group ? (
                  <FieldTitle id={`${id}-label`}>
                    {label}
                    {requiredIndicator && <RequiredIndicator />}
                    {requiredIndicator && requiredIndicatorDescription && (
                      <span className="sr-only"> {requiredIndicatorDescription}</span>
                    )}
                  </FieldTitle>
                ) : (
                  <FieldLabel htmlFor={id} id={`${id}-label`}>
                    {label}
                    {requiredIndicator && <RequiredIndicator />}
                    {requiredIndicator && requiredIndicatorDescription && (
                      <span className="sr-only"> {requiredIndicatorDescription}</span>
                    )}
                  </FieldLabel>
                )}
                {labelSuffix}
              </div>
              {labelAction}
            </div>
            {children({ field, fieldState, id, describedBy })}
            {description && <FieldDescription id={descriptionId}>{description}</FieldDescription>}
            {message && <FieldError id={errorId}>{formatError ? formatError(message) : message}</FieldError>}
          </Field>
        );
      }}
    />
  );
}
