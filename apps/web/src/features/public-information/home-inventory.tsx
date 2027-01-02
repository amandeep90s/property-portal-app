"use client";

import { useQuery } from "@tanstack/react-query";
import { ArrowRight, PackageOpen, TriangleAlert, Wrench } from "lucide-react";
import Link from "next/link";
import { useLocale, useTranslations } from "next-intl";

import type { GoodsPublicListResponse, PublicListingListResponse, PublicServiceListResponse } from "@repo/contracts";
import { MarketplaceCardArrowLink, marketplaceCardTitleLinkClassName } from "@/components/marketplace/card-arrow-link";
import { MarketplacePlaceholderImage } from "@/components/marketplace/placeholder-image";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Badge } from "@/components/ui/badge";
import { Button, buttonVariants } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { CarouselItem } from "@/components/ui/carousel";
import { Skeleton } from "@/components/ui/skeleton";
import { listFeaturedGoodsAction } from "@/features/goods-public/lib/goods-search-actions";
import { searchPublicListings } from "@/features/listings/lib/listing-api";
import { listPublicServicesAction } from "@/features/services/lib/service-actions";
import { unwrapApiAction } from "@/lib/api-action-result";
import { formatInrAmount } from "@/lib/format-inr";

import { ContentCarousel } from "./content-carousel";
import { HomeGoodsCard, HomePropertyCard } from "./home-marketplace-cards";

export function HomeInventory({
  initialListings,
  initialGoods,
  initialServices,
}: {
  initialListings?: PublicListingListResponse;
  initialGoods?: GoodsPublicListResponse;
  initialServices?: PublicServiceListResponse;
} = {}) {
  const t = useTranslations("PublicPages");
  const listingsT = useTranslations("Listings");
  const servicesT = useTranslations("Services");
  const goodsT = useTranslations("GoodsPublic");
  const locale = useLocale();
  const listings = useQuery({
    queryKey: ["home-listings"],
    queryFn: () =>
      searchPublicListings({
        page: 1,
        pageSize: 6,
        countryCode: "IN",
        stateCode: "PB",
        cityName: "Pathankot",
        sort: "newest",
      }),
    ...(initialListings ? { initialData: initialListings } : {}),
  });
  const services = useQuery({
    queryKey: ["home-services"],
    queryFn: async () => unwrapApiAction(await listPublicServicesAction({ page: 1 })),
    ...(initialServices ? { initialData: initialServices } : {}),
  });
  const goods = useQuery({
    queryKey: ["home-goods"],
    queryFn: async () => unwrapApiAction(await listFeaturedGoodsAction()),
    ...(initialGoods ? { initialData: initialGoods } : {}),
  });

  return (
    <div className="space-y-16 sm:space-y-20">
      <section id="home-properties" aria-labelledby="home-properties-title" className="min-w-0 space-y-7 scroll-mt-24">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div className="max-w-2xl space-y-2">
            <p className="editorial-kicker text-primary">{t("propertyEyebrow")}</p>
            <h2 id="home-properties-title" className="text-3xl font-medium tracking-tight sm:text-4xl">
              {t("featuredListings")}
            </h2>
            <p className="text-sm leading-6 text-muted-foreground">{t("listingsDescription")}</p>
          </div>
          <Link href="/listings" className={buttonVariants({ variant: "outline" })}>
            {listingsT("resultsTitle")}
            <ArrowRight aria-hidden="true" />
          </Link>
        </div>
        {listings.isPending && <InventoryLoading label={listingsT("loading")} />}
        {listings.isError && <InventoryError onRetry={() => void listings.refetch()} pending={listings.isFetching} />}
        {listings.isSuccess &&
          (listings.data.items.length === 0 ? (
            <InventoryEmpty label={listingsT("empty")} />
          ) : (
            <ContentCarousel label={t("featuredListings")}>
              {listings.data.items.map((listing) => (
                <CarouselItem
                  key={listing.id}
                  className="basis-[90%] sm:basis-[70%] md:basis-1/2 xl:basis-1/3"
                  aria-roledescription={t("slide")}
                >
                  <HomePropertyCard listing={listing} />
                </CarouselItem>
              ))}
            </ContentCarousel>
          ))}
      </section>
      <section
        id="home-goods"
        aria-labelledby="home-goods-title"
        className="min-w-0 space-y-7 scroll-mt-24 border-y border-border py-8 sm:py-10"
      >
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div className="max-w-2xl space-y-2">
            <p className="editorial-kicker text-primary">{t("goodsEyebrow")}</p>
            <h2 id="home-goods-title" className="text-3xl font-medium tracking-tight sm:text-4xl">
              {t("featuredGoods")}
            </h2>
            <p className="text-sm leading-6 text-muted-foreground">{t("goodsDescription")}</p>
          </div>
          <Link href="/goods" className={buttonVariants({ variant: "outline" })}>
            {goodsT("browse")}
            <ArrowRight aria-hidden="true" />
          </Link>
        </div>
        {goods.isPending && <InventoryLoading label={goodsT("loading")} />}
        {goods.isError && <InventoryError onRetry={() => void goods.refetch()} pending={goods.isFetching} />}
        {goods.isSuccess &&
          (goods.data.items.length === 0 ? (
            <InventoryEmpty label={goodsT("empty")} />
          ) : (
            <ContentCarousel label={t("featuredGoods")}>
              {goods.data.items.slice(0, 6).map((item) => (
                <CarouselItem
                  key={item.id}
                  className="basis-[90%] sm:basis-[70%] md:basis-1/2 xl:basis-1/3"
                  aria-roledescription={t("slide")}
                >
                  <HomeGoodsCard item={item} />
                </CarouselItem>
              ))}
            </ContentCarousel>
          ))}
      </section>
      <section aria-labelledby="home-services-title" className="min-w-0 space-y-7">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div className="max-w-2xl space-y-2">
            <p className="editorial-kicker text-primary">{t("serviceEyebrow")}</p>
            <h2 id="home-services-title" className="text-3xl font-medium tracking-tight sm:text-4xl">
              {t("featuredServices")}
            </h2>
            <p className="text-sm leading-6 text-muted-foreground">{t("servicesDescription")}</p>
          </div>
          <Link href="/services" className={buttonVariants({ variant: "outline" })}>
            {servicesT("browse")}
            <ArrowRight aria-hidden="true" />
          </Link>
        </div>
        {services.isPending && <InventoryLoading label={listingsT("loading")} />}
        {services.isError && <InventoryError onRetry={() => void services.refetch()} pending={services.isFetching} />}
        {services.isSuccess &&
          (services.data.items.length === 0 ? (
            <InventoryEmpty label={servicesT("empty")} />
          ) : (
            <ContentCarousel label={t("featuredServices")}>
              {services.data.items.slice(0, 6).map((service) => (
                <CarouselItem
                  key={service.id}
                  className="basis-[90%] md:basis-1/2 xl:basis-1/3"
                  aria-roledescription={t("slide")}
                >
                  <Card className="group/card h-full gap-0 rounded-2xl border border-border/70 py-0 shadow-none ring-0 transition-colors hover:border-primary/40">
                    <MarketplacePlaceholderImage kind="service" className="aspect-16/11" />
                    <CardContent className="flex flex-col items-start gap-5 p-5">
                      <div className="flex w-full items-start justify-between gap-3">
                        <span className="flex size-12 shrink-0 items-center justify-center rounded-xl bg-primary/10 text-primary">
                          <Wrench className="size-6" aria-hidden="true" />
                        </span>
                        <Badge variant="outline" className="h-auto whitespace-normal py-1 text-right">
                          {service.category.name}
                        </Badge>
                      </div>
                      <h3
                        id={`home-service-${service.id}`}
                        className="text-xl leading-7 font-semibold tracking-tight wrap-anywhere"
                      >
                        <Link href={`/services/${service.id}`} className={marketplaceCardTitleLinkClassName}>
                          {service.title}
                        </Link>
                      </h3>
                      <p className="text-sm text-muted-foreground wrap-anywhere">
                        {service.provider.businessName || service.provider.fullName} · {service.provider.cityName}
                      </p>

                      <div className="mt-auto flex w-full items-center justify-between border-t border-border pt-5">
                        <p className="text-base font-semibold">
                          {service.startingPrice === null
                            ? servicesT("priceOnRequest")
                            : servicesT(`priceTypes.${service.priceType}`, {
                                amount: formatInrAmount(String(service.startingPrice), locale),
                              })}
                        </p>
                        <MarketplaceCardArrowLink
                          href={`/services/${service.id}`}
                          titleId={`home-service-${service.id}`}
                        />
                      </div>
                    </CardContent>
                  </Card>
                </CarouselItem>
              ))}
            </ContentCarousel>
          ))}
      </section>
    </div>
  );
}

function InventoryLoading({ label }: { label: string }) {
  return (
    <div role="status" className="grid gap-4 md:grid-cols-2 xl:grid-cols-3" aria-label={label}>
      <span className="sr-only">{label}</span>
      <Skeleton className="h-96 w-full rounded-xl" />
      <Skeleton className="hidden h-96 w-full rounded-xl md:block" />
      <Skeleton className="hidden h-96 w-full rounded-xl xl:block" />
    </div>
  );
}

function InventoryEmpty({ label }: { label: string }) {
  return (
    <div className="flex flex-col items-center gap-4 rounded-xl border border-dashed border-border bg-muted/30 p-8 text-center sm:p-12">
      <PackageOpen className="size-8 text-muted-foreground" aria-hidden="true" />
      <p className="max-w-md text-sm leading-7 text-muted-foreground">{label}</p>
    </div>
  );
}

function InventoryError({ onRetry, pending }: { onRetry: () => void; pending: boolean }) {
  const t = useTranslations("Listings");
  return (
    <Alert variant="destructive">
      <TriangleAlert aria-hidden="true" />
      <AlertDescription className="flex flex-wrap items-center justify-between gap-3">
        {t("requestFailed")}
        <Button type="button" variant="outline" size="sm" onClick={onRetry} disabled={pending}>
          {t("retry")}
        </Button>
      </AlertDescription>
    </Alert>
  );
}
