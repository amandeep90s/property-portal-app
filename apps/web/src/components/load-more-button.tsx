"use client";

import { LoaderCircle } from "lucide-react";

import { Button } from "@/components/ui/button";

export function LoadMoreButton({
  label,
  loadingLabel,
  isLoading,
  onClick,
  size = "default",
}: {
  label: string;
  loadingLabel: string;
  isLoading: boolean;
  onClick: () => void;
  size?: "default" | "sm" | "lg";
}) {
  return (
    <Button
      type="button"
      variant="outline"
      size={size}
      disabled={isLoading}
      aria-busy={isLoading}
      onClick={onClick}
      className="min-w-36 justify-center"
    >
      <span className="inline-flex items-center gap-2">
        {isLoading && <LoaderCircle aria-hidden="true" className="size-4 animate-spin" />}
        <span>{label}</span>
      </span>
      <span className="sr-only" aria-live="polite">
        {isLoading ? loadingLabel : ""}
      </span>
    </Button>
  );
}
