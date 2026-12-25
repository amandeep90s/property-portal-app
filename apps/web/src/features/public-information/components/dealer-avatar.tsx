import { cn } from "@/lib/utils";

function getInitials(name: string) {
  return name
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((part) => part.charAt(0))
    .join("")
    .toLocaleUpperCase();
}

export function DealerAvatar({
  name,
  fullyVerified,
  verifiedLabel,
  className,
}: {
  name: string;
  fullyVerified: boolean;
  verifiedLabel: string;
  className?: string;
}) {
  return (
    <div
      aria-label={fullyVerified ? `${name}, ${verifiedLabel}` : name}
      role="img"
      className={cn("dealer-directory-avatar flex items-center justify-center overflow-hidden text-brand", className)}
    >
      <span
        aria-hidden="true"
        className="select-none font-heading text-[clamp(6rem,12vw,10rem)] leading-none font-medium tracking-[-0.08em] text-brand/10"
      >
        {getInitials(name) || "G"}
      </span>
    </div>
  );
}
