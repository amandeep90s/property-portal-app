"use client";

import { ExternalLink, Phone, UserRound } from "lucide-react";
import { useTranslations } from "next-intl";

import { Button, buttonVariants } from "@/components/ui/button";
import { DialogClose, DialogFooter } from "@/components/ui/dialog";

type ContactRevealSuccessProps = {
  seller: { name: string; phone: string };
  whatsappUrl?: string;
};

export function ContactRevealSuccess({ seller, whatsappUrl }: ContactRevealSuccessProps) {
  const t = useTranslations("ListingEnquiry");

  return (
    <>
      <section aria-label={t("contactDetails")} className="space-y-5 rounded-xl border bg-muted/30 p-4 sm:p-5">
        <div className="flex items-start gap-3">
          <span className="flex size-10 shrink-0 items-center justify-center rounded-full bg-secondary text-secondary-foreground">
            <UserRound className="size-5" aria-hidden="true" />
          </span>
          <div className="min-w-0">
            <p className="text-sm text-muted-foreground">{t("sellerName")}</p>
            <p className="wrap-break-word text-base font-semibold">{seller.name}</p>
          </div>
        </div>
        <div className="space-y-1">
          <p className="text-sm text-muted-foreground">{t("sellerPhone")}</p>
          <p className="break-all text-lg font-semibold" dir="ltr">
            {seller.phone}
          </p>
        </div>
        <div className="flex flex-col gap-2 sm:flex-row">
          <a
            className={buttonVariants({ className: "h-auto min-h-10 flex-1 whitespace-normal py-2" })}
            href={`tel:${seller.phone}`}
          >
            <Phone aria-hidden="true" />
            {t("callSeller")}
          </a>
          {whatsappUrl && (
            <a
              className={buttonVariants({
                variant: "outline",
                className: "h-auto min-h-10 flex-1 whitespace-normal py-2",
              })}
              href={whatsappUrl}
              target="_blank"
              rel="noopener noreferrer"
            >
              {t("whatsapp")}
              <ExternalLink aria-hidden="true" />
            </a>
          )}
        </div>
      </section>
      <DialogFooter>
        <DialogClose render={<Button variant="outline" />}>{t("done")}</DialogClose>
      </DialogFooter>
    </>
  );
}
