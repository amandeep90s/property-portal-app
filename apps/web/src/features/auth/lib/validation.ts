import type { ZodIssue } from "zod";

export function getFieldIssue(issues: readonly ZodIssue[], field: string): ZodIssue | undefined {
  return issues.find((issue) => issue.path[0] === field);
}

export function getEmailError(
  issue: ZodIssue | undefined,
  messages: { invalid: string; tooLong: string },
): string | undefined {
  if (!issue) return undefined;
  return issue.code === "too_big" ? messages.tooLong : messages.invalid;
}

export function getPasswordError(
  issue: ZodIssue | undefined,
  messages: { required: string; tooShort: string; tooLong: string; complexity?: string },
  emptyIsRequired = false,
): string | undefined {
  if (!issue) return undefined;
  if (issue.code === "too_big") return messages.tooLong;
  if (issue.code === "too_small") return emptyIsRequired ? messages.required : messages.tooShort;
  if (issue.code === "invalid_format" && messages.complexity) return messages.complexity;
  return messages.required;
}
