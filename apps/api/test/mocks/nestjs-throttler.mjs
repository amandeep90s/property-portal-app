import { HttpException, HttpStatus } from "@nestjs/common";

const throttleMetadataKey = Symbol("test-throttle-options");
const requestCountsByApp = new WeakMap();

export class ThrottlerGuard {
  canActivate(context) {
    const request = context.switchToHttp().getRequest();
    const handler = context.getHandler();
    const options = handler?.[throttleMetadataKey]?.default ?? { limit: 30, ttl: 60_000 };
    const route = `${context.getClass()?.name}:${handler?.name ?? "unknown"}`;
    const ip = request?.socket?.remoteAddress ?? request?.ip ?? "unknown";
    const key = `${route}:${ip}`;
    const now = Date.now();
    const app = request?.app ?? context;
    let requestCounts = requestCountsByApp.get(app);
    if (!requestCounts) {
      requestCounts = new Map();
      requestCountsByApp.set(app, requestCounts);
    }
    const entry = requestCounts.get(key);

    if (!entry || now >= entry.expiresAt) {
      requestCounts.set(key, { count: 1, expiresAt: now + options.ttl });
      return true;
    }

    if (entry.count >= options.limit) {
      throw new HttpException("ThrottlerException: Too Many Requests", HttpStatus.TOO_MANY_REQUESTS);
    }

    entry.count += 1;
    return true;
  }
}

export function Throttle(options) {
  return (target, propertyKey, descriptor) => {
    const handler = descriptor?.value ?? target?.[propertyKey];
    if (handler) {
      Object.defineProperty(handler, throttleMetadataKey, {
        configurable: true,
        value: options,
      });
    }
  };
}

export class ThrottlerModule {
  static forRoot() {
    return {
      module: ThrottlerModule,
    };
  }

  static forRootAsync() {
    return {
      module: ThrottlerModule,
    };
  }
}
