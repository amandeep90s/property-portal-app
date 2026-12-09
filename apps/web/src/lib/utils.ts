export { cn } from "cn";

export function getInitials(value: string | null | undefined) {
  const label = value?.trim().split("@")[0] ?? "";
  const words = label.split(/[\s._-]+/).filter(Boolean);
  if (words.length === 0) return "";
  return (words.length > 1 ? `${words[0][0]}${words[1][0]}` : words[0].slice(0, 2)).toLocaleUpperCase();
}
