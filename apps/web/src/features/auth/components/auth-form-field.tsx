import type { UseFormRegisterReturn } from "react-hook-form";
import { Input } from "@/components/ui/input";

type AuthFormFieldProps = {
  id: string;
  label?: string;
  type: "email" | "password";
  autoComplete: string;
  registration: UseFormRegisterReturn;
  error?: string;
};

export function AuthFormField({ id, label, type, autoComplete, registration, error }: AuthFormFieldProps) {
  const errorId = `${id}-error`;

  return (
    <div className="space-y-2">
      {label && (
        <label htmlFor={id} className="text-sm font-medium">
          {label}
        </label>
      )}
      <Input
        {...registration}
        id={id}
        type={type}
        autoComplete={autoComplete}
        aria-invalid={Boolean(error)}
        aria-describedby={error ? errorId : undefined}
        required
      />
      {error && (
        <p id={errorId} role="alert" className="text-sm text-destructive">
          {error}
        </p>
      )}
    </div>
  );
}
