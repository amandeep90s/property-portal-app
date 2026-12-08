import type { ReactNode } from "react";

type AuthMessageProps = {
  children: ReactNode;
  variant?: "error" | "success" | "info";
};

const messageStyles = {
  error: "border-[#efc5bb] bg-[#fff4f1] text-[#9f3825]",
  success: "border-[#cfe4d3] bg-[#f3faf4] text-[#315d3b]",
  info: "border-[#eaded3] bg-[#fbf6f1] text-[#76645a]",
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
