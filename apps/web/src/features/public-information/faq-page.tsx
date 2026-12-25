import Link from "next/link";
import { getTranslations } from "next-intl/server";
import { PublicPageLayout } from "@/features/listings/components/public-page-layout";
import { buttonVariants } from "@/components/ui/button";

const questions = [
  {
    id: "search",
    question: "questions.search.question",
    answer: "questions.search.answer",
  },
  {
    id: "contact",
    question: "questions.contact.question",
    answer: "questions.contact.answer",
  },
  {
    id: "listing",
    question: "questions.listing.question",
    answer: "questions.listing.answer",
  },
  {
    id: "verification",
    question: "questions.verification.question",
    answer: "questions.verification.answer",
  },
  {
    id: "privacy",
    question: "questions.privacy.question",
    answer: "questions.privacy.answer",
  },
  {
    id: "privacyRequests",
    question: "questions.privacyRequests.question",
    answer: "questions.privacyRequests.answer",
  },
] as const;

export async function FaqPage() {
  const t = await getTranslations("Faq");

  return (
    <PublicPageLayout>
      <div className="w-full max-w-4xl space-y-10">
        <header className="space-y-4 border-b border-border pb-8">
          <h1 className="text-4xl font-medium tracking-tight sm:text-5xl">{t("title")}</h1>
          <p className="max-w-3xl text-lg leading-8 text-muted-foreground">{t("description")}</p>
        </header>

        <div className="divide-y divide-border border-y border-border">
          {questions.map(({ id, question, answer }) => (
            <section key={id} aria-labelledby={`faq-${id}`} className="space-y-3 py-6 sm:py-7">
              <h2 id={`faq-${id}`} className="text-xl font-medium">
                {t(question)}
              </h2>
              <p className="text-sm leading-7 text-muted-foreground sm:text-base">{t(answer)}</p>
            </section>
          ))}
        </div>

        <div className="flex w-full flex-col items-start gap-3 sm:flex-row sm:items-center">
          <p className="text-sm text-muted-foreground">{t("supportPrompt")}</p>
          <Link href="/contact" className={buttonVariants({ variant: "outline" })}>
            {t("contactLink")}
          </Link>
        </div>
      </div>
    </PublicPageLayout>
  );
}
