"use client";

import type { ComponentProps } from "react";
import type { FieldPathByValue, FieldValues } from "react-hook-form";

import { FormField, type FormFieldProps } from "@/components/form/form-field";
import { InputOTP, InputOTPGroup, InputOTPSlot } from "@/components/ui/input-otp";

export function FormInputOTP<T extends FieldValues, N extends FieldPathByValue<T, string>>({
  maxLength,
  inputMode,
  autoComplete,
  required,
  ...props
}: FormFieldProps<T, N> &
  Pick<ComponentProps<typeof InputOTP>, "inputMode" | "autoComplete" | "required"> & {
    maxLength: number;
  }) {
  return (
    <FormField<T, N> {...props}>
      {({ field, fieldState, id, describedBy }) => (
        <InputOTP
          {...field}
          id={id}
          maxLength={maxLength}
          inputMode={inputMode}
          autoComplete={autoComplete}
          required={required}
          aria-invalid={fieldState.invalid}
          aria-describedby={describedBy}
        >
          <InputOTPGroup>
            {Array.from({ length: maxLength }, (_, index) => (
              <InputOTPSlot key={index} index={index} />
            ))}
          </InputOTPGroup>
        </InputOTP>
      )}
    </FormField>
  );
}
