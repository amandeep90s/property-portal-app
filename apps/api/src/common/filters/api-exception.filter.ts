import { type ArgumentsHost, Catch, type ExceptionFilter, HttpException, HttpStatus } from "@nestjs/common";
import type { Request, Response } from "express";
import { v7 as uuidv7 } from "uuid";

import type { ApiErrorIssue, ApiErrorResponse } from "@repo/contracts";
import { ApplicationError } from "@/common/errors/application-error.js";

@Catch()
export class ApiExceptionFilter implements ExceptionFilter {
  catch(exception: unknown, host: ArgumentsHost): void {
    const context = host.switchToHttp();
    const request = context.getRequest<Request>();
    const response = context.getResponse<Response>();
    const status =
      exception instanceof ApplicationError
        ? applicationErrorStatus(exception.code)
        : exception instanceof HttpException
          ? exception.getStatus()
          : HttpStatus.INTERNAL_SERVER_ERROR;
    const requestId = typeof request.id === "string" ? request.id : uuidv7();
    const problem = toApiError(exception, status, request.path, requestId);

    response.setHeader("X-Request-Id", requestId);
    if (status >= HttpStatus.INTERNAL_SERVER_ERROR) {
      request.log?.error(
        {
          errorName: exception instanceof Error ? exception.name : "UnknownError",
          requestId,
          status,
        },
        "Unhandled API exception",
      );
    }
    response.type("application/problem+json").status(status).json(problem);
  }
}

function toApiError(exception: unknown, status: number, path: string, requestId: string): ApiErrorResponse {
  const title = statusTitle(status);
  const result: ApiErrorResponse = {
    type: "about:blank",
    title,
    status,
    requestId,
    ...(path ? { instance: path } : {}),
  };

  if (!(exception instanceof HttpException) && !(exception instanceof ApplicationError)) {
    return { ...result, detail: "An unexpected error occurred." };
  }

  const body =
    exception instanceof ApplicationError
      ? {
          message: exception.message,
          ...(exception.issues ? { issues: exception.issues } : {}),
        }
      : exception.getResponse();
  if (typeof body === "string") {
    return { ...result, detail: body };
  }
  if (!isRecord(body)) {
    return { ...result, detail: title };
  }

  const detail = typeof body.message === "string" ? body.message : undefined;
  const issues = normalizeIssues(body.issues ?? body.message);
  return {
    ...result,
    detail: detail ?? (issues.length > 0 ? "Validation failed" : title),
    ...(issues.length > 0 ? { errors: issues } : {}),
  };
}

function applicationErrorStatus(code: ApplicationError["code"]): number {
  switch (code) {
    case "SESSION_INVALID":
      return HttpStatus.UNAUTHORIZED;
    case "CAPABILITY_REQUIRED":
    case "FORBIDDEN":
      return HttpStatus.FORBIDDEN;
    case "NOT_FOUND":
      return HttpStatus.NOT_FOUND;
    case "INVALID_INPUT":
      return HttpStatus.BAD_REQUEST;
    case "CONFLICT":
      return HttpStatus.CONFLICT;
    case "RATE_LIMITED":
      return HttpStatus.TOO_MANY_REQUESTS;
    case "SERVICE_UNAVAILABLE":
      return HttpStatus.SERVICE_UNAVAILABLE;
    default:
      return HttpStatus.INTERNAL_SERVER_ERROR;
  }
}

function normalizeIssues(value: unknown): ApiErrorIssue[] {
  if (!Array.isArray(value)) return [];

  return value.flatMap((issue): ApiErrorIssue[] => {
    if (typeof issue === "string") return [{ path: "", message: issue }];
    if (!isRecord(issue) || typeof issue.message !== "string") return [];
    const path = Array.isArray(issue.path)
      ? issue.path.map(String).join(".")
      : typeof issue.path === "string"
        ? issue.path
        : "";
    return [{ path, message: issue.message }];
  });
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function statusTitle(status: number): string {
  const statusName = HttpStatus[status];
  if (!statusName || typeof statusName !== "string") return "Error";
  return statusName
    .toLowerCase()
    .split("_")
    .map((word) => word[0]?.toUpperCase() + word.slice(1))
    .join(" ");
}
