import { Body, Query } from "@nestjs/common";
import {
  ApiBearerAuth,
  ApiBody,
  ApiConsumes,
  ApiCookieAuth,
  ApiQuery,
  ApiResponse,
  type SchemaObject,
} from "@nestjs/swagger";
import { z } from "zod";
import { apiSuccessResponseSchema } from "@repo/contracts";
import { ZodValidationPipe } from "@/common/pipes/zod-validation.pipe.js";

type JsonSchemaDirection = "input" | "output";

export function ApiAccessAuth(): MethodDecorator {
  const cookieAuth = ApiCookieAuth("access-token");
  const bearerAuth = ApiBearerAuth("access-bearer");

  return (target, propertyKey, descriptor) => {
    cookieAuth(target, propertyKey, descriptor);
    bearerAuth(target, propertyKey, descriptor);
  };
}

function toOpenApiSchema(schema: z.ZodType, direction: JsonSchemaDirection): SchemaObject {
  const openApiSchema = z.toJSONSchema(schema, {
    io: direction,
    reused: "inline",
    target: "openapi-3.0",
    unrepresentable: "any",
  });
  delete openApiSchema.$schema;
  return openApiSchema as SchemaObject;
}

function applyMethodDecorator(
  target: object,
  propertyKey: string | symbol,
  decorator: MethodDecorator,
): void {
  const descriptor = Object.getOwnPropertyDescriptor(target, propertyKey);
  if (!descriptor) {
    throw new Error(`Could not document API method ${String(propertyKey)}`);
  }
  decorator(target, propertyKey, descriptor);
}

export function ApiValidatedBody(schema: z.ZodType): ParameterDecorator {
  const bodyDecorator = Body(new ZodValidationPipe(schema));
  const swaggerDecorator = ApiBody({ schema: toOpenApiSchema(schema, "input") });

  return (target, propertyKey, parameterIndex) => {
    if (propertyKey === undefined) {
      throw new Error("Validated body schemas can only be used on API methods");
    }
    bodyDecorator(target, propertyKey, parameterIndex);
    applyMethodDecorator(target, propertyKey, swaggerDecorator);
  };
}

export function ApiValidatedMultipartBody(
  schema: z.ZodType,
  fileField = "file",
): ParameterDecorator {
  const bodyDecorator = Body(new ZodValidationPipe(schema));
  const bodySchema = toOpenApiSchema(schema, "input");
  bodySchema.properties = {
    ...bodySchema.properties,
    [fileField]: { type: "string", format: "binary" },
  };
  bodySchema.required = [...new Set([...(bodySchema.required ?? []), fileField])];
  const swaggerDecorator = ApiBody({
    schema: bodySchema,
    description: "Multipart form data. Uploaded files are limited to PDF, JPEG, or PNG and 5 MiB.",
  });
  const consumesDecorator = ApiConsumes("multipart/form-data");

  return (target, propertyKey, parameterIndex) => {
    if (propertyKey === undefined) {
      throw new Error("Validated multipart schemas can only be used on API methods");
    }
    bodyDecorator(target, propertyKey, parameterIndex);
    applyMethodDecorator(target, propertyKey, swaggerDecorator);
    applyMethodDecorator(target, propertyKey, consumesDecorator);
  };
}

export function ApiValidatedQuery(schema: z.ZodType): ParameterDecorator {
  const queryDecorator = Query(new ZodValidationPipe(schema));
  const querySchema = toOpenApiSchema(schema, "output");
  const queryInputSchema = toOpenApiSchema(schema, "input");
  if (!querySchema.properties || !queryInputSchema.properties) {
    throw new TypeError("Validated query schemas must be object schemas");
  }
  const requiredProperties = new Set(queryInputSchema.required ?? []);

  return (target, propertyKey, parameterIndex) => {
    if (propertyKey === undefined) {
      throw new Error("Validated query schemas can only be used on API methods");
    }
    queryDecorator(target, propertyKey, parameterIndex);
    for (const [name, propertySchema] of Object.entries(querySchema.properties ?? {})) {
      applyMethodDecorator(
        target,
        propertyKey,
        ApiQuery({
          name,
          required: requiredProperties.has(name),
          schema: propertySchema as SchemaObject,
          style: "form",
          explode: true,
        }),
      );
    }
  };
}

export function ApiZodResponse(
  schema: z.ZodType,
  status = 200,
  description = "Successful response",
): MethodDecorator {
  return ApiResponse({
    status,
    description,
    schema: toOpenApiSchema(apiSuccessResponseSchema(schema), "output"),
  });
}
