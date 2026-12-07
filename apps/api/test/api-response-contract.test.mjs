import "reflect-metadata";
import { jest } from "@jest/globals";
import { BadRequestException } from "@nestjs/common";
import {
  apiErrorResponseSchema,
  apiSuccessResponseSchema,
  messageResponseSchema,
} from "@repo/contracts";
import { firstValueFrom, of } from "rxjs";

const { ApiExceptionFilter } = await import("@/common/filters/api-exception.filter.js");
const { ApiSuccessInterceptor } = await import("@/common/interceptors/api-success.interceptor.js");
const { ApplicationError } = await import("@/common/errors/application-error.js");

const requestId = "01953d32-62b9-7a52-97df-d76a72b6c0d2";

function httpContext(request, response) {
  return {
    getType: () => "http",
    switchToHttp: () => ({
      getRequest: () => request,
      getResponse: () => response,
    }),
  };
}

function responseMock() {
  return {
    statusCode: 200,
    setHeader: jest.fn(),
    type: jest.fn().mockReturnThis(),
    status: jest.fn().mockReturnThis(),
    json: jest.fn(),
  };
}

test("wraps successful responses and matches the shared success contract", async () => {
  const interceptor = new ApiSuccessInterceptor();
  const response = responseMock();
  const request = { id: requestId, method: "POST" };
  const payload = { message: "Accepted" };
  const result = await firstValueFrom(
    interceptor.intercept(httpContext(request, response), { handle: () => of(payload) }),
  );

  expect(result).toEqual({ data: payload, meta: { requestId } });
  expect(apiSuccessResponseSchema(messageResponseSchema).safeParse(result).success).toBe(true);
  expect(response.setHeader).toHaveBeenCalledWith("X-Request-Id", requestId);
});

test("normalizes validation errors to Problem Details", () => {
  const filter = new ApiExceptionFilter();
  const response = responseMock();
  const request = { id: requestId, path: "/api/v1/auth/register", log: { error: jest.fn() } };

  filter.catch(
    new BadRequestException({
      message: "Validation failed",
      issues: [{ path: "email", message: "Invalid email" }],
    }),
    httpContext(request, response),
  );

  const body = response.json.mock.calls[0][0];
  expect(response.status).toHaveBeenCalledWith(400);
  expect(response.type).toHaveBeenCalledWith("application/problem+json");
  expect(apiErrorResponseSchema.safeParse(body).success).toBe(true);
  expect(body).toMatchObject({
    type: "about:blank",
    title: "Bad Request",
    status: 400,
    detail: "Validation failed",
    instance: "/api/v1/auth/register",
    requestId,
    errors: [{ path: "email", message: "Invalid email" }],
  });
});

test("maps typed application errors to Problem Details statuses and validation issues", () => {
  const cases = [
    ["SESSION_INVALID", 401],
    ["CAPABILITY_REQUIRED", 403],
    ["FORBIDDEN", 403],
    ["NOT_FOUND", 404],
    ["INVALID_INPUT", 400],
    ["CONFLICT", 409],
    ["RATE_LIMITED", 429],
    ["SERVICE_UNAVAILABLE", 503],
  ];

  for (const [code, status] of cases) {
    const filter = new ApiExceptionFilter();
    const response = responseMock();
    const request = { id: requestId, path: "/api/v1/test", log: { error: jest.fn() } };
    const issues = code === "INVALID_INPUT" ? [{ path: "price", message: "Invalid amount" }] : undefined;

    filter.catch(
      new ApplicationError(code, "Request failed", issues),
      httpContext(request, response),
    );

    const body = response.json.mock.calls[0][0];
    expect(response.status).toHaveBeenCalledWith(status);
    expect(apiErrorResponseSchema.safeParse(body).success).toBe(true);
    expect(body).toMatchObject({
      status,
      detail: "Request failed",
      ...(issues ? { errors: issues } : {}),
    });
  }
});

test("does not expose unexpected server error details", () => {
  const filter = new ApiExceptionFilter();
  const response = responseMock();
  const request = { id: requestId, path: "/api/v1/private", log: { error: jest.fn() } };

  filter.catch(new Error("sensitive database detail"), httpContext(request, response));

  const body = response.json.mock.calls[0][0];
  expect(apiErrorResponseSchema.safeParse(body).success).toBe(true);
  expect(body).toMatchObject({ status: 500, detail: "An unexpected error occurred.", requestId });
  expect(JSON.stringify(body)).not.toContain("sensitive database detail");
  expect(request.log.error).toHaveBeenCalledWith(
    { errorName: "Error", requestId, status: 500 },
    "Unhandled API exception",
  );
});
