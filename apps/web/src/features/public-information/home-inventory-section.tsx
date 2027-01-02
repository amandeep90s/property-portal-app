import { listPublicGoods } from "@/features/goods-public/lib/server-goods-api";
import { searchPublicListings } from "@/features/listings/lib/server-listing-api";
import { listPublicServices } from "@/features/services/lib/server-services-api";

import { HomeInventory } from "./home-inventory";

export async function HomeInventorySection() {
  const [listingsResult, goodsResult, servicesResult] = await Promise.allSettled([
    searchPublicListings({
      page: 1,
      pageSize: 6,
      countryCode: "IN",
      stateCode: "PB",
      cityName: "Pathankot",
      sort: "newest",
    }),
    listPublicGoods({ page: 1 }),
    listPublicServices({ page: 1 }),
  ]);

  return (
    <HomeInventory
      initialListings={listingsResult.status === "fulfilled" ? listingsResult.value : undefined}
      initialGoods={goodsResult.status === "fulfilled" ? goodsResult.value : undefined}
      initialServices={servicesResult.status === "fulfilled" ? servicesResult.value : undefined}
    />
  );
}
