import "server-only";

import { notFound } from "next/navigation";

import { ApiClientError } from "@repo/api-client";
import { goodsDraftIdSchema } from "@repo/contracts";

import { getPublicGoods } from "./server-goods-api";

export async function loadPublicGoods(id: string) {
  if (!goodsDraftIdSchema.safeParse({ id }).success) notFound();
  try {
    return await getPublicGoods(id);
  } catch (error) {
    if (error instanceof ApiClientError && error.status === 404) notFound();
    throw error;
  }
}
