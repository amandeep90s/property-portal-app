import { getTranslations } from "next-intl/server";
import { contactStatusSchema } from "@repo/contracts";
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
      <header className="w-full space-y-3">
        <h1 className="text-3xl font-semibold tracking-tight sm:text-4xl">{t("title")}</h1>
        <p className="text-base leading-7 text-muted-foreground">{t("description")}</p>
      </header>

      <section className="w-full space-y-5">
        <ContactForm available={available} />
      </section>
    </PublicPageLayout>
  );
}
