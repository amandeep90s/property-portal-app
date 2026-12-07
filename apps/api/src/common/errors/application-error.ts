export type ApplicationErrorCode =
  | "SESSION_INVALID"
  | "CAPABILITY_REQUIRED"
  | "FORBIDDEN"
  | "NOT_FOUND"
  | "INVALID_INPUT"
  | "CONFLICT"
  | "RATE_LIMITED"
  | "SERVICE_UNAVAILABLE";

export type ApplicationErrorIssue = {
  path: string;
  message: string;
};

export class ApplicationError extends Error {
  constructor(
    readonly code: ApplicationErrorCode,
    message: string,
    readonly issues?: ApplicationErrorIssue[],
  ) {
    super(message);
    this.name = "ApplicationError";
  }
}
