import {
  type CallHandler,
  type ExecutionContext,
  Injectable,
  type NestInterceptor,
} from "@nestjs/common";
import type { Request, Response } from "express";
import { map, type Observable } from "rxjs";
import { v7 as uuidv7 } from "uuid";

@Injectable()
export class ApiSuccessInterceptor implements NestInterceptor<unknown, unknown> {
  intercept(context: ExecutionContext, next: CallHandler<unknown>): Observable<unknown> {
    if (context.getType() !== "http") return next.handle();

    const http = context.switchToHttp();
    const request = http.getRequest<Request>();
    const response = http.getResponse<Response>();

    return next.handle().pipe(
      map((data: unknown): unknown => {
        if (response.statusCode === 204 || request.method === "HEAD") return data;

        const requestId = typeof request.id === "string" ? request.id : uuidv7();
        response.setHeader("X-Request-Id", requestId);
        return { data: data === undefined ? null : data, meta: { requestId } };
      }),
    );
  }
}
