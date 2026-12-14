import "server-only";

import {
  capabilitiesResponseSchema,
  profileResponseSchema,
  type CapabilityInput,
  type CapabilitiesResponse,
  type ProfileResponse,
} from "@repo/contracts";
import { apiClient } from "@/lib/server-api-client";

export async function getMyProfile(): Promise<ProfileResponse> {
  return apiClient.request("profiles/me", profileResponseSchema, { cache: "no-store" });
}

export async function createMyProfile(input: unknown): Promise<ProfileResponse> {
  return apiClient.request("profiles/me", profileResponseSchema, {
    method: "PUT",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(input),
  });
}

export async function updateMyProfile(input: unknown): Promise<ProfileResponse> {
  return apiClient.request("profiles/me", profileResponseSchema, {
    method: "PATCH",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(input),
  });
}

export async function activateMyCapability(input: unknown): Promise<CapabilitiesResponse> {
  return apiClient.request("profiles/me/capabilities", capabilitiesResponseSchema, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(input),
  });
}

export async function removeMyCapability(input: CapabilityInput): Promise<CapabilitiesResponse> {
  return apiClient.request("profiles/me/capabilities", capabilitiesResponseSchema, {
    method: "DELETE",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(input),
  });
}

export type { ProfileResponse };
