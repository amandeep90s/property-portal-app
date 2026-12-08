import type { ReactNode } from "react";

type AuthMessageProps = {
  children: ReactNode;
  variant?: "error" | "success" | "info";
};

const messageStyles = {
  error: "border-auth-error bg-auth-error-surface text-auth-error",
  success: "border-auth-success bg-auth-success-surface text-auth-success",
  info: "border-auth-ink/20 bg-auth-canvas text-auth-muted",
};

export function AuthMessage({ children, variant = "info" }: AuthMessageProps) {
  return (
    <div
      role={variant === "error" ? "alert" : "status"}
      aria-live={variant === "error" ? "assertive" : "polite"}
      className={`rounded-lg border px-3 py-2.5 text-sm leading-5 ${messageStyles[variant]}`}
    >
      {children}
    </div>
  );
}
