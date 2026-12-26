import Link from "next/link";
import { notFound } from "next/navigation";
import { getLocale, getTranslations } from "next-intl/server";

import { ApiClientError } from "@repo/api-client";
import { serviceIdSchema } from "@repo/contracts";
import { MarketplacePlaceholderImage } from "@/components/marketplace/placeholder-image";
import { Badge } from "@/components/ui/badge";
import { buttonVariants } from "@/components/ui/button";
import { PublicPageLayout } from "@/features/listings/components/public-page-layout";
import { PublicReviewList } from "@/features/reviews/components/public-review-list";
import { ServiceReviewForm } from "@/features/reviews/components/service-review-form";
import { formatInrAmount } from "@/lib/format-inr";

import { ServiceEnquiryDialog } from "./components/service-enquiry-dialog";
import { getPublicService } from "./lib/server-services-api";

export async function ServiceDetailPage({ id }: { id: string }) {
  if (!serviceIdSchema.safeParse({ id }).success) notFound();
  let service;
  try {
    service = await getPublicService(id);
  } catch (error) {
    if (error instanceof ApiClientError && error.status === 404) notFound();
    throw error;
  }
  const [t, locale] = await Promise.all([getTranslations("Services"), getLocale()]);
  return (
    <PublicPageLayout>
      <Link href="/services" className={buttonVariants({ variant: "ghost", className: "-ml-2 w-fit px-2" })}>
        {t("browse")}
      </Link>
      <header className="space-y-5 border-b border-border pb-8">
        <Badge variant="outline">{service.category.name}</Badge>
        <h1 className="max-w-4xl text-4xl font-medium tracking-tight wrap-anywhere sm:text-5xl">{service.title}</h1>
        <p className="text-sm text-muted-foreground wrap-anywhere">
          {service.provider.businessName || service.provider.fullName} · {service.provider.cityName}
        </p>
        <p className="text-xl font-medium">
          {service.startingPrice === null
            ? t("priceOnRequest")
            : t(`priceTypes.${service.priceType}`, {
                amount: formatInrAmount(String(service.startingPrice), locale),
              })}
        </p>
        <ServiceEnquiryDialog serviceId={service.id} />
      </header>
      <div className="grid items-start gap-8 lg:grid-cols-2 lg:gap-12">
        <MarketplacePlaceholderImage
          kind="service"
          className="aspect-[16/10] w-full rounded-2xl border border-border/70"
        />
        <section className="space-y-4">
          <h2 className="text-xl font-medium">{t("about")}</h2>
          <p className="text-base leading-7 whitespace-pre-wrap wrap-anywhere">{service.description}</p>
        </section>
      </div>
      <div className="space-y-8">
        <PublicReviewList target={{ type: "service", serviceId: service.id }} />
        <ServiceReviewForm serviceId={service.id} />
      </div>
    </PublicPageLayout>
  );
}
