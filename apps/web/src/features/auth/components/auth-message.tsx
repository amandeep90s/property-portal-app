import type { ReactNode } from "react";

type AuthMessageProps = {
  children: ReactNode;
  variant?: "error" | "success" | "info";
};

const messageStyles = {
  error: "border-destructive/30 bg-destructive/5 text-destructive",
  success: "border-primary/20 bg-primary/5 text-foreground",
  info: "border-border bg-muted/50 text-muted-foreground",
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
