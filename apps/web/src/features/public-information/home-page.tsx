import {
  ArrowDown,
  ArrowRight,
  Handshake,
  House,
  MapPin,
  MessageSquare,
  Package,
  Quote,
  Search,
  Wrench,
} from "lucide-react";
import Link from "next/link";
import { getTranslations } from "next-intl/server";
import { Suspense } from "react";

import { MarketplacePlaceholderImage } from "@/components/marketplace/placeholder-image";
import { Badge } from "@/components/ui/badge";
import { buttonVariants } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { CarouselItem } from "@/components/ui/carousel";
import { Skeleton } from "@/components/ui/skeleton";

import { ContentCarousel } from "./content-carousel";
import { HomeInventorySection } from "./home-inventory-section";
import { HomeSearchForm } from "./home-search-form";

const steps = [
  { key: "discover", icon: Search },
  { key: "compare", icon: MessageSquare },
  { key: "connect", icon: Handshake },
] as const;
const destinations = [
  { href: "/listings", label: "heroProperties", description: "exploreProperties", icon: House },
  { href: "/goods", label: "heroGoods", description: "exploreGoods", icon: Package },
  { href: "/services", label: "featuredServices", description: "exploreServices", icon: Wrench },
] as const;
const examples = ["first", "second", "third"] as const;

export async function HomePage() {
  const t = await getTranslations("PublicPages");
  return (
    <main className="min-w-0 flex-1 bg-background">
      <div className="mx-auto container space-y-20 px-4 pb-16 pt-10 sm:space-y-24 sm:px-6 sm:pb-20 sm:pt-14 lg:px-8">
        <section aria-labelledby="home-title" className="grid items-center gap-10 lg:grid-cols-2 lg:gap-16">
          <div className="space-y-7">
            <p className="editorial-kicker flex items-center gap-2 text-primary">
              <MapPin className="size-4 shrink-0" aria-hidden="true" />
              {t("eyebrow")}
            </p>
            <h1 id="home-title" className="max-w-2xl text-5xl leading-[1.02] font-medium sm:text-6xl xl:text-7xl">
              {t("heroTitle")}
              <span className="mt-2 block text-primary">{t("heroHighlight")}</span>
            </h1>
            <p className="max-w-xl text-base leading-7 text-muted-foreground sm:text-lg sm:leading-8">
              {t("heroDescription")}
            </p>
            <div className="flex flex-wrap gap-3 pt-1">
              <Link
                href="#home-search"
                className={buttonVariants({ className: "h-auto min-h-11 whitespace-normal px-5" })}
              >
                {t("heroProperties")}
                <ArrowDown aria-hidden="true" />
              </Link>
              <Link
                href="/goods"
                className={buttonVariants({
                  variant: "outline",
                  className: "h-auto min-h-11 whitespace-normal px-5",
                })}
              >
                {t("heroGoods")}
                <ArrowRight aria-hidden="true" />
              </Link>
            </div>
          </div>
          <div className="min-w-0">
            <MarketplacePlaceholderImage
              kind="property"
              className="aspect-[4/3] rounded-2xl border border-border sm:aspect-[16/11]"
            />
            <p className="mt-4 flex items-center gap-2 text-sm text-muted-foreground">
              <House className="size-4 shrink-0 text-primary" aria-hidden="true" />
              <span>{t("location")}</span>
              <span aria-hidden="true">·</span>
              <span>{t("heroVisualDescription")}</span>
            </p>
          </div>
        </section>

        <section id="home-search" aria-labelledby="home-search-title" className="scroll-mt-24">
          <HomeSearchForm />
        </section>

        <section aria-labelledby="home-explore" className="space-y-7">
          <h2 id="home-explore" className="max-w-2xl text-3xl font-medium tracking-tight sm:text-4xl">
            {t("exploreTitle")}
          </h2>
          <div className="grid gap-x-8 md:grid-cols-3">
            {destinations.map(({ href, label, description, icon: Icon }) => (
              <Link
                key={href}
                href={href}
                className="group flex min-w-0 items-start gap-4 border-t border-border py-5 transition-colors hover:border-primary focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-ring"
              >
                <Icon className="mt-1 size-5 shrink-0 text-primary" aria-hidden="true" />
                <div className="min-w-0 flex-1 space-y-1">
                  <h3 className="text-lg font-medium">{t(label)}</h3>
                  <p className="text-sm leading-6 text-muted-foreground">{t(description)}</p>
                </div>
                <ArrowRight
                  className="mt-1 size-4 shrink-0 text-muted-foreground transition-transform group-hover:translate-x-1 group-hover:text-primary"
                  aria-hidden="true"
                />
              </Link>
            ))}
          </div>
        </section>

        <Suspense
          fallback={
            <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3" aria-hidden="true">
              <Skeleton className="h-96 w-full rounded-xl" />
              <Skeleton className="hidden h-96 w-full rounded-xl md:block" />
              <Skeleton className="hidden h-96 w-full rounded-xl xl:block" />
            </div>
          }
        >
          <HomeInventorySection />
        </Suspense>

        <section
          aria-labelledby="how-it-works"
          className="grid gap-10 border-y border-border py-12 sm:py-16 lg:grid-cols-[minmax(0,0.8fr)_minmax(0,1.2fr)] lg:gap-16"
        >
          <div className="space-y-5">
            <h2 id="how-it-works" className="max-w-sm text-3xl font-medium tracking-tight sm:text-4xl">
              {t("howTitle")}
            </h2>
            <p className="max-w-md text-base leading-7 text-muted-foreground">{t("howDescription")}</p>
            <Link
              href="/about"
              className={buttonVariants({ variant: "link", className: "h-auto whitespace-normal p-0 text-left" })}
            >
              {t("aboutLink")}
              <ArrowRight aria-hidden="true" />
            </Link>
          </div>
          <ol className="divide-y divide-border">
            {steps.map(({ key, icon: Icon }, index) => (
              <li key={key} className="flex gap-5 py-6 first:pt-0 last:pb-0 sm:gap-7">
                <div className="space-y-2">
                  <p className="text-xs font-medium text-muted-foreground">{t("step", { number: index + 1 })}</p>
                  <h3 className="text-xl font-medium tracking-tight">{t(`steps.${key}.title`)}</h3>
                  <p className="text-sm leading-7 text-muted-foreground">{t(`steps.${key}.description`)}</p>
                </div>
                <Icon className="ml-auto mt-1 size-5 shrink-0 text-muted-foreground" aria-hidden="true" />
              </li>
            ))}
          </ol>
        </section>

        <section aria-labelledby="home-testimonials" className="min-w-0 space-y-7">
          <div className="max-w-2xl space-y-3">
            <Badge variant="outline">{t("sampleLabel")}</Badge>
            <h2 id="home-testimonials" className="text-3xl font-medium tracking-tight sm:text-4xl">
              {t("testimonialsTitle")}
            </h2>
            <p className="text-sm leading-6 text-muted-foreground">{t("testimonialsNotice")}</p>
          </div>
          <ContentCarousel label={t("testimonialsTitle")}>
            {examples.map((example) => (
              <CarouselItem key={example} className="md:basis-1/2 lg:basis-1/3" aria-roledescription={t("slide")}>
                <Card className="h-full border-0 border-t border-border bg-transparent py-0 shadow-none ring-0">
                  <CardContent className="flex h-full flex-col items-start gap-5 px-0 py-6">
                    <Quote className="size-6 text-primary" aria-hidden="true" />
                    <blockquote className="text-lg leading-8">{t(`testimonials.${example}.quote`)}</blockquote>
                    <div className="mt-auto w-full space-y-3 border-t border-border pt-5">
                      <p className="text-sm font-medium">{t(`testimonials.${example}.name`)}</p>
                      <Badge variant="outline">{t("sampleLabel")}</Badge>
                    </div>
                  </CardContent>
                </Card>
              </CarouselItem>
            ))}
          </ContentCarousel>
        </section>

        <section
          aria-labelledby="home-cta"
          className="flex flex-col gap-7 border-y border-border py-10 sm:py-14 lg:flex-row lg:items-center lg:justify-between"
        >
          <div className="max-w-2xl space-y-3">
            <h2 id="home-cta" className="text-3xl font-medium tracking-tight sm:text-4xl">
              {t("ctaTitle")}
            </h2>
            <p className="text-base leading-7 text-muted-foreground">{t("ctaDescription")}</p>
          </div>
          <div className="flex shrink-0 flex-wrap gap-3">
            <Link
              href="/seller/onboarding"
              className={buttonVariants({ className: "h-auto min-h-11 whitespace-normal px-5" })}
            >
              {t("ctaAction")}
              <ArrowRight aria-hidden="true" />
            </Link>
            <Link
              href="/contact"
              className={buttonVariants({
                variant: "outline",
                className: "h-auto min-h-11 whitespace-normal px-5",
              })}
            >
              {t("contactLink")}
              <ArrowRight aria-hidden="true" />
            </Link>
          </div>
        </section>
      </div>
    </main>
  );
}
