import type { Request } from "express";

export interface AuthPrincipal {
  userId: string;
}

export interface AccessTokenPayload {
  sub: string;
  tokenUse: "access";
}

export type AuthenticatedRequest = Request & {
  authPrincipal?: AuthPrincipal;
};

export interface SessionUser {
  id: string;
  email: string | null;
  status: string;
  emailVerifiedAt: Date | null;
  roles: Array<{ role: string }>;
  profile: {
    username: string;
    fullName: string;
    preferredLanguage: string;
  } | null;
}

export interface SessionTokens {
  accessToken: string;
  refreshToken: string;
  user: {
    id: string;
    email: string | null;
    roles: string[];
    profile: {
      username: string;
      fullName: string;
      preferredLanguage: string;
    } | null;
  };
}
