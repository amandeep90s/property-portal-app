"use server";

import type { GoodsPublicListQuery } from "@repo/contracts";
import { runApiAction } from "@/lib/api-action-result";

import { DEFAULT_GOODS_CITY_NAME, DEFAULT_GOODS_STATE_CODE } from "./goods-search-locations";
import { listPublicGoods } from "./server-goods-api";

export async function listFeaturedGoodsAction() {
  const query = {
    page: 1,
    stateCode: DEFAULT_GOODS_STATE_CODE,
    cityName: DEFAULT_GOODS_CITY_NAME,
  } satisfies Partial<GoodsPublicListQuery>;
  return runApiAction(() => listPublicGoods(query));
}
