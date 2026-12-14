type DialogChangeDetails = {
  reason: string;
  cancel: () => void;
};

export function handleDialogOpenChange<T extends DialogChangeDetails>(
  open: boolean,
  details: T,
  onOpenChange?: (open: boolean, details: T) => void,
) {
  if (
    !open &&
    (details.reason === "outside-press" || details.reason === "focus-out" || details.reason === "escape-key")
  ) {
    details.cancel();
    return;
  }

  onOpenChange?.(open, details);
}
