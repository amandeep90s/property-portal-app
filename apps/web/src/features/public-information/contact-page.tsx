import { MessageSquare, Shield } from "lucide-react";
import Link from "next/link";
import { getTranslations } from "next-intl/server";

import { contactStatusSchema } from "@repo/contracts";
import { buttonVariants } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { PublicPageLayout } from "@/features/listings/components/public-page-layout";
import { apiClient } from "@/lib/server-api-client";

import { ContactForm } from "./contact-form";

export async function ContactPage() {
  const t = await getTranslations("Contact");
  let available = false;
  try {
    const status = await apiClient.request("contact/status", contactStatusSchema, { credentials: "omit" });
    available = status.available;
  } catch (error) {
    console.error("Could not check contact form availability", error instanceof Error ? error.name : "UnknownError");
  }

  return (
    <PublicPageLayout>
      <header className="space-y-4 border-b border-border pb-8">
        <h1 className="text-4xl font-medium tracking-tight sm:text-5xl">{t("title")}</h1>
        <p className="max-w-2xl text-lg leading-8 text-muted-foreground">{t("description")}</p>
      </header>

      <div className="grid items-start gap-10 lg:grid-cols-[minmax(16rem,0.7fr)_minmax(0,1.3fr)] lg:gap-16">
        <aside className="space-y-8 lg:sticky lg:top-28">
          <section className="space-y-3">
            <MessageSquare className="size-6 text-primary" aria-hidden="true" />
            <h2 className="text-xl font-medium">{t("helpTitle")}</h2>
            <p className="text-sm leading-7 text-muted-foreground">{t("helpDescription")}</p>
            <Link href="/faq" className={buttonVariants({ variant: "outline" })}>
              {t("faqLink")}
            </Link>
          </section>
          <section className="space-y-3 border-t border-border pt-7">
            <Shield className="size-6 text-primary" aria-hidden="true" />
            <h2 className="text-xl font-medium">{t("safeTitle")}</h2>
            <p className="text-sm leading-7 text-muted-foreground">{t("safeDescription")}</p>
          </section>
        </aside>
        <Card className="rounded-2xl border border-border/70 shadow-none ring-0">
          <CardHeader>
            <CardTitle>
              <h2>{t("formTitle")}</h2>
            </CardTitle>
          </CardHeader>
          <CardContent>
            <ContactForm available={available} />
          </CardContent>
        </Card>
      </div>
    </PublicPageLayout>
  );
}
