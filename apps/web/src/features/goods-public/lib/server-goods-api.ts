import "server-only";

import { ApiClientError } from "@repo/api-client";
import {
  goodsDraftIdSchema,
  goodsImageListResponseSchema,
  goodsPublicListQuerySchema,
  goodsPublicListResponseSchema,
  goodsPublicResponseSchema,
} from "@repo/contracts";
import { apiClient } from "@/lib/server-api-client";

export async function listPublicGoods(input: unknown) {
  const query = goodsPublicListQuerySchema.parse({
    ...(typeof input === "object" && input ? input : {}),
    pageSize: 20,
  });
  const search = new URLSearchParams({
    page: String(query.page),
    pageSize: String(query.pageSize),
    sort: query.sort,
  });
  if (query.q) search.set("q", query.q);
  if (query.category) search.set("category", query.category);
  if (query.offerType) search.set("offerType", query.offerType);
  if (query.rentalPeriod) search.set("rentalPeriod", query.rentalPeriod);
  if (query.condition) search.set("condition", query.condition);
  if (query.stateCode) search.set("stateCode", query.stateCode);
  if (query.cityName) search.set("cityName", query.cityName);
  if (query.minPriceInr) search.set("minPriceInr", query.minPriceInr);
  if (query.maxPriceInr) search.set("maxPriceInr", query.maxPriceInr);
  if (query.makeOrBrand) search.set("makeOrBrand", query.makeOrBrand);
  if (query.model) search.set("model", query.model);
  if (query.powerType) search.set("powerType", query.powerType);
  if (query.minYear !== undefined) search.set("minYear", String(query.minYear));
  if (query.maxYear !== undefined) search.set("maxYear", String(query.maxYear));
  if (query.maxMileageKm !== undefined) search.set("maxMileageKm", String(query.maxMileageKm));
  return apiClient.request(`goods?${search}`, goodsPublicListResponseSchema, {
    credentials: "omit",
    cache: "no-store",
  });
}

export async function getPublicGoods(id: string) {
  const parsedId = goodsDraftIdSchema.parse({ id }).id;
  return apiClient.request(`goods/${encodeURIComponent(parsedId)}`, goodsPublicResponseSchema, {
    credentials: "omit",
    cache: "no-store",
  });
}

export async function getPublicGoodsImages(id: string) {
  const parsedId = goodsDraftIdSchema.parse({ id }).id;
  try {
    return await apiClient.request(`goods/${encodeURIComponent(parsedId)}/images`, goodsImageListResponseSchema, {
      credentials: "omit",
      cache: "no-store",
    });
  } catch (error) {
    if (error instanceof ApiClientError && error.status >= 500) return { items: [] };
    throw error;
  }
}
