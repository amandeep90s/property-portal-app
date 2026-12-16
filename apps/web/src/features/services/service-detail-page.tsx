import Link from "next/link";
import { notFound } from "next/navigation";
import { getLocale, getTranslations } from "next-intl/server";
import { ApiClientError } from "@repo/api-client";
import { serviceIdSchema } from "@repo/contracts";
import { MarketplacePlaceholderImage } from "@/components/marketplace/placeholder-image";
import { Badge } from "@/components/ui/badge";
import { buttonVariants } from "@/components/ui/button";
import { formatInrAmount } from "@/lib/format-inr";
import { getPublicService } from "./lib/server-services-api";
import { ServiceEnquiryDialog } from "./components/service-enquiry-dialog";
import { PublicReviewList } from "@/features/reviews/components/public-review-list";
import { ServiceReviewForm } from "@/features/reviews/components/service-review-form";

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
    <main className="mx-auto flex w-full container flex-col gap-8 px-4 py-8 sm:px-6 sm:py-10 lg:px-8">
      <Link href="/services" className={buttonVariants({ variant: "ghost", className: "-ml-2 w-fit px-2" })}>
        {t("browse")}
      </Link>
      <header className="space-y-4 border-b border-border pb-7">
        <Badge variant="outline">{service.category.name}</Badge>
        <h1 className="text-3xl font-semibold tracking-tight wrap-anywhere sm:text-4xl">{service.title}</h1>
        <p className="text-sm text-muted-foreground wrap-anywhere">
          {service.provider.businessName || service.provider.fullName} · {service.provider.cityName}
        </p>
        <p className="font-medium">
          {service.startingPrice === null
            ? t("priceOnRequest")
            : t(`priceTypes.${service.priceType}`, {
                amount: formatInrAmount(String(service.startingPrice), locale),
              })}
        </p>
        <ServiceEnquiryDialog serviceId={service.id} />
      </header>
      <MarketplacePlaceholderImage
        kind="service"
        className="aspect-[16/10] w-full max-w-3xl rounded-xl border border-border"
      />
      <section className="max-w-3xl space-y-3">
        <h2 className="text-lg font-semibold">{t("about")}</h2>
        <p className="text-sm leading-7 whitespace-pre-wrap wrap-anywhere">{service.description}</p>
      </section>
      <div className="max-w-3xl space-y-7">
        <PublicReviewList target={{ type: "service", serviceId: service.id }} />
        <ServiceReviewForm serviceId={service.id} />
      </div>
    </main>
  );
}
