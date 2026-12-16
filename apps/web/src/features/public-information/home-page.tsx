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
import { getTranslations } from "next-intl/server";
import Link from "next/link";
import { MarketplacePlaceholderImage } from "@/components/marketplace/placeholder-image";
import { Badge } from "@/components/ui/badge";
import { buttonVariants } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { CarouselItem } from "@/components/ui/carousel";
import { ContentCarousel } from "./content-carousel";
import { HomeInventory } from "./home-inventory";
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
    <main className="min-w-0 bg-background">
      <div className="mx-auto container space-y-16 px-4 pb-12 pt-5 sm:space-y-20 sm:px-6 sm:pt-8 lg:px-8">
        <section aria-labelledby="home-title">
          <div className="overflow-hidden rounded-xl border border-border bg-secondary/50">
            <div className="grid lg:grid-cols-2">
              <div className="relative z-10 space-y-6 p-6 py-10 sm:p-10 sm:py-14 lg:p-12 lg:py-16">
                <p className="inline-flex max-w-full items-center gap-2 rounded-full border border-primary/20 bg-card px-3 py-1.5 text-sm font-medium">
                  <MapPin className="size-4 shrink-0 text-primary" aria-hidden="true" />
                  <span>{t("eyebrow")}</span>
                </p>
                <h1
                  id="home-title"
                  className="text-4xl leading-[1.08] font-semibold tracking-tight sm:text-6xl xl:text-7xl"
                >
                  {t("heroTitle")}
                  <span className="mt-2 block text-primary">{t("heroHighlight")}</span>
                </h1>
                <p className="max-w-lg text-base leading-7 text-muted-foreground sm:text-lg sm:leading-8">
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
              <div className="relative min-w-0 lg:border-l lg:border-border">
                <MarketplacePlaceholderImage
                  kind="property"
                  className="aspect-[4/3] sm:aspect-[16/10] lg:aspect-auto lg:h-full lg:min-h-[30rem]"
                />
                <Link
                  href="/goods"
                  aria-label={t("heroGoods")}
                  className="absolute bottom-14 right-4 w-[42%] overflow-hidden rounded-xl border-4 border-card shadow-sm focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-ring sm:right-6 lg:bottom-16 lg:w-[38%]"
                >
                  <MarketplacePlaceholderImage kind="goods" className="aspect-[4/3]" />
                </Link>
                <div className="absolute right-4 top-4 max-w-[70%] rounded-lg border border-border bg-card/95 p-3 shadow-sm sm:right-6 sm:top-6 sm:p-4">
                  <p className="flex items-center gap-2 text-sm font-semibold">
                    <House className="size-4 shrink-0 text-primary" aria-hidden="true" />
                    {t("location")}
                  </p>
                  <p className="mt-1 text-xs leading-5 text-muted-foreground">{t("heroVisualDescription")}</p>
                </div>
              </div>
            </div>
          </div>
          <div id="home-search" className="relative z-20 mx-3 -mt-2 scroll-mt-24 sm:mx-8 sm:-mt-3 lg:mx-12">
            <HomeSearchForm />
          </div>
        </section>

        <section aria-labelledby="home-explore" className="space-y-5">
          <h2 id="home-explore" className="text-sm font-medium text-muted-foreground">
            {t("exploreTitle")}
          </h2>
          <div className="grid gap-3 md:grid-cols-3">
            {destinations.map(({ href, label, description, icon: Icon }) => (
              <Link
                key={href}
                href={href}
                className="group flex min-w-0 items-center gap-4 rounded-xl border border-border bg-card p-5 transition-colors hover:border-primary/40 hover:bg-secondary/50 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-ring"
              >
                <span className="flex size-12 shrink-0 items-center justify-center rounded-lg bg-primary/10 text-primary">
                  <Icon className="size-6" aria-hidden="true" />
                </span>
                <div className="min-w-0 flex-1 space-y-1">
                  <h3 className="font-semibold">{t(label)}</h3>
                  <p className="text-sm leading-6 text-muted-foreground">{t(description)}</p>
                </div>
                <ArrowRight
                  className="size-4 shrink-0 text-muted-foreground group-hover:text-primary"
                  aria-hidden="true"
                />
              </Link>
            ))}
          </div>
        </section>

        <HomeInventory />

        <section
          aria-labelledby="how-it-works"
          className="grid gap-10 border-y border-border py-12 lg:grid-cols-[minmax(0,0.8fr)_minmax(0,1.2fr)] lg:gap-16"
        >
          <div className="space-y-5">
            <span className="flex size-12 items-center justify-center rounded-full bg-primary/10 text-primary">
              <Handshake className="size-6" aria-hidden="true" />
            </span>
            <h2 id="how-it-works" className="max-w-sm text-3xl font-semibold tracking-tight sm:text-4xl">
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
                <span className="flex size-12 shrink-0 items-center justify-center rounded-lg border border-border bg-secondary text-primary">
                  <Icon className="size-5" aria-hidden="true" />
                </span>
                <div className="space-y-2">
                  <p className="text-xs font-medium text-muted-foreground">{t("step", { number: index + 1 })}</p>
                  <h3 className="text-xl font-semibold tracking-tight">{t(`steps.${key}.title`)}</h3>
                  <p className="text-sm leading-7 text-muted-foreground">{t(`steps.${key}.description`)}</p>
                </div>
              </li>
            ))}
          </ol>
        </section>

        <section aria-labelledby="home-testimonials" className="min-w-0 space-y-7">
          <div className="max-w-2xl space-y-3">
            <Badge variant="outline">{t("sampleLabel")}</Badge>
            <h2 id="home-testimonials" className="text-3xl font-semibold tracking-tight sm:text-4xl">
              {t("testimonialsTitle")}
            </h2>
            <p className="text-sm leading-6 text-muted-foreground">{t("testimonialsNotice")}</p>
          </div>
          <ContentCarousel label={t("testimonialsTitle")}>
            {examples.map((example) => (
              <CarouselItem key={example} className="md:basis-1/2 lg:basis-1/3" aria-roledescription={t("slide")}>
                <Card className="h-full border border-border bg-secondary/30 py-0 shadow-none">
                  <CardContent className="flex h-full flex-col items-start gap-5 p-6 sm:p-7">
                    <Quote className="size-7 text-primary/60" aria-hidden="true" />
                    <blockquote className="text-lg leading-8">{t(`testimonials.${example}.quote`)}</blockquote>
                    <div className="mt-auto w-full space-y-3 border-t border-border pt-5">
                      <p className="text-sm font-semibold">{t(`testimonials.${example}.name`)}</p>
                      <Badge variant="outline">{t("sampleLabel")}</Badge>
                    </div>
                  </CardContent>
                </Card>
              </CarouselItem>
            ))}
          </ContentCarousel>
        </section>

        <section aria-labelledby="home-cta" className="overflow-hidden rounded-xl bg-primary text-primary-foreground">
          <div className="grid lg:grid-cols-[minmax(0,1.4fr)_minmax(0,0.6fr)]">
            <div className="space-y-5 p-7 sm:p-10 lg:p-12">
              <h2 id="home-cta" className="max-w-xl text-3xl font-semibold tracking-tight sm:text-4xl">
                {t("ctaTitle")}
              </h2>
              <p className="max-w-xl text-base leading-7 text-primary-foreground/85">{t("ctaDescription")}</p>
              <div className="flex flex-wrap gap-3 pt-2">
                <Link
                  href="/seller/onboarding"
                  className={buttonVariants({
                    variant: "secondary",
                    className: "h-auto min-h-11 whitespace-normal px-5",
                  })}
                >
                  {t("ctaAction")}
                  <ArrowRight aria-hidden="true" />
                </Link>
                <Link
                  href="/contact"
                  className="inline-flex min-h-11 items-center gap-2 rounded-lg px-3 py-2 text-sm font-medium underline underline-offset-4 hover:bg-primary-foreground/10 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-primary-foreground"
                >
                  {t("contactLink")}
                  <ArrowRight className="size-4 shrink-0" aria-hidden="true" />
                </Link>
              </div>
            </div>
            <div
              className="hidden items-center justify-center border-l border-primary-foreground/15 bg-primary-foreground/5 p-10 lg:flex"
              aria-hidden="true"
            >
              <div className="flex size-40 items-center justify-center rounded-full border border-primary-foreground/25">
                <House className="size-20 text-primary-foreground/80" strokeWidth={1} />
              </div>
            </div>
          </div>
        </section>
      </div>
    </main>
  );
}
