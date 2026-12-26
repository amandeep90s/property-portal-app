import { CircleCheck, Info, TriangleAlert } from "lucide-react";
import type { ReactNode } from "react";

import { Alert, AlertDescription } from "@/components/ui/alert";

type AuthMessageProps = {
  children: ReactNode;
  variant?: "error" | "success" | "info";
};

const messageIcons = {
  error: TriangleAlert,
  success: CircleCheck,
  info: Info,
};

export function AuthMessage({ children, variant = "info" }: AuthMessageProps) {
  const Icon = messageIcons[variant];

  return (
    <Alert
      variant={variant === "error" ? "destructive" : "default"}
      role={variant === "error" ? "alert" : "status"}
      aria-live={variant === "error" ? "assertive" : "polite"}
    >
      <Icon aria-hidden="true" />
      <AlertDescription>{children}</AlertDescription>
    </Alert>
  );
}
