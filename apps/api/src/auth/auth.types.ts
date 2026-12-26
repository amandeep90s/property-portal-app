import type { Request } from "express";

import type { SessionResponse } from "@repo/contracts";
import type { PrismaAuthRepository } from "@/auth/repositories/prisma-auth.repository.js";

export interface AuthPrincipal {
  userId: string;
  sessionId?: string;
  adminSessionId?: string;
}

export interface AccessTokenPayload {
  sub: string;
  tokenUse: "access";
  sessionId?: string;
  sessionVersion?: number;
}

export type AuthenticatedRequest = Request & {
  authPrincipal?: AuthPrincipal;
};

export type SessionUser = NonNullable<Awaited<ReturnType<PrismaAuthRepository["findRefreshToken"]>>>["user"];

export interface SessionTokens {
  accessToken: string;
  refreshToken: string;
  refreshTtlMs: number;
  user: SessionResponse["user"];
}
