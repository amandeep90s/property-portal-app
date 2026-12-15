import Link from "next/link";
import { getLocale, getTranslations } from "next-intl/server";
import { ArrowLeft } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { buttonVariants } from "@/components/ui/button";
import { Card, CardContent, CardHeader } from "@/components/ui/card";
import { formatInrAmount } from "@/lib/format-inr";
import { getPublicGoods } from "./lib/server-goods-api";
import { goodsDisplayDetails } from "./lib/goods-display-details";
import { GoodsEnquiryDialog } from "./components/goods-enquiry-dialog";

export async function GoodsDetailPage({ id }: { id: string }) {
  const [item, t, fields, locale] = await Promise.all([
    getPublicGoods(id),
    getTranslations("GoodsPublic"),
    getTranslations("SellerGoods"),
    getLocale(),
  ]);
  const attributes = goodsDisplayDetails(item.categoryDetails, locale);
  return (
    <main className="mx-auto flex w-full max-w-4xl flex-col gap-6 px-4 py-8 sm:px-6 sm:py-10 lg:px-8">
      <Link href="/goods" className={buttonVariants({ variant: "ghost", className: "-ml-2 w-fit px-2" })}>
        <ArrowLeft aria-hidden="true" />
        {t("back")}
      </Link>
      <Card className="rounded-xl shadow-none">
        <CardHeader className="space-y-3 border-b border-border">
          <div className="flex flex-wrap gap-2">
            <Badge variant="outline">{t(`categories.${item.categoryDetails.category}`)}</Badge>
            <Badge variant="secondary">{t(item.offer.type === "SALE" ? "forSale" : "forRent")}</Badge>
          </div>
          <h1 className="text-3xl font-semibold tracking-tight">{item.title}</h1>
          <div className="space-y-1">
            <p className="text-sm text-muted-foreground">
              {t(item.offer.type === "SALE" ? "askingPrice" : "rentalRate")}
            </p>
            <p className="text-xl font-semibold">
              {formatInrAmount(item.offer.type === "SALE" ? item.offer.askingPriceInr : item.offer.priceInr, locale)}
              {item.offer.type === "RENT" && ` / ${t(`periods.${item.offer.period}`)}`}
            </p>
            {item.offer.type === "RENT" && item.offer.depositInr !== undefined && (
              <p className="text-sm">
                {t("deposit")}: {formatInrAmount(item.offer.depositInr, locale)}
              </p>
            )}
          </div>
        </CardHeader>
        <CardContent className="grid gap-6 p-5 sm:grid-cols-2 sm:p-6">
          <div className="space-y-4">
            <h2 className="font-semibold">{t("details")}</h2>
            <p className="break-words text-sm leading-6 text-muted-foreground whitespace-pre-wrap">
              {item.description}
            </p>
            <p className="text-sm">
              <span className="font-medium">{t("condition")}:</span> {item.condition}
            </p>
            {item.availability && (
              <p className="text-sm">
                <span className="font-medium">{t("availability")}:</span> {item.availability}
              </p>
            )}
            {attributes.length > 0 && (
              <section className="space-y-3">
                <h3 className="font-medium">{t("categoryAttributes")}</h3>
                <dl className="grid gap-3 text-sm sm:grid-cols-2">
                  {attributes.map(({ name, value }) => (
                    <div key={name} className="min-w-0">
                      <dt className="text-muted-foreground">{fields(`fields.${name}`)}</dt>
                      <dd className="break-words">{value}</dd>
                    </div>
                  ))}
                </dl>
              </section>
            )}
          </div>
          <div className="space-y-3 rounded-lg border border-border p-4">
            <h2 className="font-semibold">{t("locationAndSeller")}</h2>
            <p className="text-sm text-muted-foreground">
              {item.cityName}, {item.stateName}
            </p>
            <p className="text-sm">
              {item.seller.fullName} · {t(item.seller.role === "DEALER" ? "dealer" : "owner")}
            </p>
            <GoodsEnquiryDialog id={item.id} />
          </div>
        </CardContent>
      </Card>
    </main>
  );
}
