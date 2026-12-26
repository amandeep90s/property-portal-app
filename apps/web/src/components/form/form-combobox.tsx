"use client";

import { useMemo, useState } from "react";
import type { FieldPathByValue, FieldValues } from "react-hook-form";

import { FormField, type FormFieldProps, type FormOption } from "@/components/form/form-field";
import {
  Combobox,
  ComboboxContent,
  ComboboxEmpty,
  ComboboxInput,
  ComboboxItem,
  ComboboxList,
} from "@/components/ui/combobox";

export function FormCombobox<T extends FieldValues, N extends FieldPathByValue<T, string>>({
  options,
  placeholder,
  emptyMessage,
  onValueChange,
  readOnly = false,
  emptyValueAsPlaceholder = false,
  autoHighlight = false,
  prioritizeExactMatches = false,
  "aria-required": ariaRequired,
  ...props
}: FormFieldProps<T, N> & {
  options: FormOption[];
  placeholder: string;
  emptyMessage: string;
  onValueChange?: (value: string) => void;
  readOnly?: boolean;
  emptyValueAsPlaceholder?: boolean;
  autoHighlight?: boolean;
  prioritizeExactMatches?: boolean;
  "aria-required"?: boolean;
}) {
  const [isOpen, setIsOpen] = useState(false);
  const filter = useMemo(() => {
    if (!prioritizeExactMatches) return undefined;

    const normalize = (value: string) => value.normalize("NFC").toLocaleLowerCase();
    const exactLabels = new Set(options.map((option) => normalize(option.label)));

    return (option: FormOption, query: string) => {
      const normalizedQuery = normalize(query);
      return exactLabels.has(normalizedQuery)
        ? normalize(option.label) === normalizedQuery
        : normalize(option.label).includes(normalizedQuery);
    };
  }, [options, prioritizeExactMatches]);

  return (
    <FormField<T, N> {...props}>
      {({ field, fieldState, id, describedBy }) => (
        <Combobox<FormOption>
          key={emptyValueAsPlaceholder ? `${String(props.name)}:${field.value}` : undefined}
          items={options}
          open={autoHighlight ? isOpen : undefined}
          onOpenChange={autoHighlight ? (open) => setIsOpen(open) : undefined}
          value={
            emptyValueAsPlaceholder && !field.value
              ? null
              : (options.find((option) => option.value === field.value) ?? null)
          }
          onValueChange={(option) => {
            const nextValue = option?.value ?? "";
            if (autoHighlight) setIsOpen(false);
            field.onChange(nextValue);
            if (nextValue !== field.value) onValueChange?.(nextValue);
          }}
          itemToStringLabel={(option) => option.label}
          isItemEqualToValue={(left, right) => left.value === right.value}
          autoHighlight={autoHighlight}
          filter={filter}
          disabled={field.disabled || readOnly}
        >
          <ComboboxInput
            className="w-full"
            id={id}
            ref={field.ref}
            onBlur={field.onBlur}
            placeholder={placeholder}
            disabled={field.disabled || readOnly}
            aria-invalid={fieldState.invalid}
            aria-required={ariaRequired}
            aria-describedby={describedBy}
            onKeyDown={(event) => {
              if (autoHighlight && event.key === "Enter" && isOpen) event.preventDefault();
            }}
            showClear
          />
          <ComboboxContent>
            <ComboboxEmpty>{emptyMessage}</ComboboxEmpty>
            <ComboboxList>
              {(option: FormOption) => (
                <ComboboxItem key={option.value} value={option} disabled={option.disabled}>
                  {option.label}
                </ComboboxItem>
              )}
            </ComboboxList>
          </ComboboxContent>
        </Combobox>
      )}
    </FormField>
  );
}
